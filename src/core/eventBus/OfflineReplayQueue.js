/**
 * OfflineReplayQueue - Resiliencia y Encolamiento Transaccional Offline para EventBus
 * =========================================================================
 * Almacenamiento seguro en IndexedDB con retransmisión automática al restablecer
 * la conectividad (evento 'online').
 * =========================================================================
 */

import { $onWindow, generateUUID } from '../utils/index.js';
import { sessionState } from '../state/session.js';
import { Logger } from '../../shared/utils/logger.js';

const DB_NAME = 'buca_eventbus_offline';
const STORE_NAME = 'events_queue';
const DB_VERSION = 1;

// Prefijos de eventos transaccionales críticos que deben persistirse offline
const TRANSACTIONAL_PREFIXES = ['tx:', 'finance:', 'audit:', 'sync:', 'activity:', 'notifications:'];

class OfflineReplayQueue {
    constructor() {
        this._db = null;
        this._isReplaying = false;
        this._inMemoryQueue = [];
        this._initListener();
    }

    _isTransactional(event) {
        if (!event || typeof event !== 'string') return false;
        return TRANSACTIONAL_PREFIXES.some(prefix => event.startsWith(prefix));
    }

    _openDB() {
        if (typeof indexedDB === 'undefined') return Promise.resolve(null);
        if (this._db) return Promise.resolve(this._db);

        return new Promise((resolve) => {
            try {
                const request = indexedDB.open(DB_NAME, DB_VERSION);
                request.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(STORE_NAME)) {
                        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
                    }
                };
                request.onsuccess = (e) => {
                    this._db = e.target.result;
                    resolve(this._db);
                };
                request.onerror = () => resolve(null);
            } catch {
                resolve(null);
            }
        });
    }

    /**
     * Encola un evento transaccional si el cliente está offline con clave idempotente.
     */
    async enqueue(event, ...args) {
        if (!this._isTransactional(event)) return false;

        const idempotencyKey = generateUUID();
        const session = sessionState?.get?.() || {};

        const record = {
            idempotency_key: idempotencyKey,
            event,
            args,
            user_id: session.user?.uid || null,
            tenant_id: session.tenantId || null,
            timestamp: Date.now()
        };

        // Registro inmediato en cola volátil
        this._inMemoryQueue.push(record);

        const db = await this._openDB();
        if (db) {
            await new Promise((resolve) => {
                try {
                    const tx = db.transaction(STORE_NAME, 'readwrite');
                    const store = tx.objectStore(STORE_NAME);
                    store.add(record);
                    tx.oncomplete = () => {
                        // Persistido en IndexedDB; remover de memoria para evitar duplicación
                        const idx = this._inMemoryQueue.indexOf(record);
                        if (idx >= 0) this._inMemoryQueue.splice(idx, 1);
                        resolve(true);
                    };
                    tx.onerror = () => resolve(false);
                } catch {
                    resolve(false);
                }
            });
        }

        return true;
    }

    /**
     * Reejecuta los eventos pendientes a través del emisor suministrado.
     * Semántica at-least-once estricta con confirmación asíncrona y orden garantizado.
     */
    async drain(emitterFn) {
        if (this._isReplaying) return 0;
        const targetEmitter = emitterFn || this._onOnlineEmitter;

        // No descartar ni drenar si no existe emisor registrado
        if (typeof targetEmitter !== 'function') {
            Logger.warn({ layer: 'KERNEL', role: 'CLASS', target: 'OfflineReplayQueue', message: 'Sin emisor registrado; drenaje de cola offline suspendido.' });
            return 0;
        }

        this._isReplaying = true;
        let count = 0;
        const currentUserId = sessionState?.get?.()?.user?.uid || null;

        try {
            // 1. Drenar cola en memoria de manera resiliente e idempotente (aislada por user_id)
            let inMemoryHalted = false;
            const retainedMemory = [];
            for (let i = 0; i < this._inMemoryQueue.length; i++) {
                const item = this._inMemoryQueue[i];
                if (item.user_id && item.user_id !== currentUserId) {
                    retainedMemory.push(item);
                    continue;
                }
                if (inMemoryHalted) {
                    retainedMemory.push(item);
                    continue;
                }
                try {
                    const idempKey = item.idempotency_key || `mem_${generateUUID()}`;
                    item.idempotency_key = idempKey;
                    await targetEmitter(item.event, ...item.args, { idempotency_key: idempKey, timestamp: item.timestamp });
                    count++;
                } catch (emitErr) {
                    Logger.warn({ layer: 'KERNEL', role: 'CLASS', target: 'OfflineReplayQueue', message: 'Fallo retransmitiendo evento en memoria; drenaje detenido para preservar orden.', data: emitErr });
                    retainedMemory.push(item);
                    inMemoryHalted = true;
                }
            }
            this._inMemoryQueue = retainedMemory;

            if (inMemoryHalted) {
                return count; // Preservar orden secuencial estricto
            }

            // 2. Drenar IndexedDB confirmando transacción por transacción con clave idempotente
            const db = await this._openDB();
            if (!db) return count;

            const records = await new Promise((resolve) => {
                try {
                    const tx = db.transaction(STORE_NAME, 'readonly');
                    const store = tx.objectStore(STORE_NAME);
                    const req = store.getAll();
                    req.onsuccess = () => resolve(req.result || []);
                    req.onerror = () => resolve([]);
                } catch {
                    resolve([]);
                }
            });

            if (records.length > 0) {
                for (const item of records) {
                    if (item.user_id && item.user_id !== currentUserId) {
                        continue;
                    }
                    try {
                        const idempKey = item.idempotency_key || `legacy_${generateUUID()}`;
                        item.idempotency_key = idempKey;

                        // Esperar la resolución asíncrona real del handler
                        await targetEmitter(item.event, ...item.args, { idempotency_key: idempKey, timestamp: item.timestamp });

                        // Descartar de IndexedDB solo tras confirmación asíncrona completa (tx.oncomplete)
                        await new Promise((resolve, reject) => {
                            try {
                                const tx = db.transaction(STORE_NAME, 'readwrite');
                                const store = tx.objectStore(STORE_NAME);
                                store.delete(item.id);
                                tx.oncomplete = () => resolve();
                                tx.onerror = (e) => reject(e.target?.error || new Error('Delete transaction error'));
                                tx.onabort = (e) => reject(e.target?.error || new Error('Delete transaction aborted'));
                            } catch (delErr) {
                                reject(delErr);
                            }
                        });
                        count++;
                    } catch (err) {
                        Logger.warn({ layer: 'KERNEL', role: 'CLASS', target: 'OfflineReplayQueue', message: 'Fallo confirmando comando persistido; drenaje detenido.', data: { key: item.idempotency_key, error: err?.message || err } });
                        break;
                    }
                }
            }

            return count;
        } finally {
            this._isReplaying = false;
        }
    }

    /**
     * Vacía la cola en memoria y el almacén events_queue en IndexedDB.
     * Usado al cerrar sesión para evitar fuga de eventos entre cuentas.
     */
    async clear() {
        this._inMemoryQueue = [];
        const db = await this._openDB();
        if (!db) return true;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(STORE_NAME, 'readwrite');
                const store = tx.objectStore(STORE_NAME);
                store.clear();
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
                tx.onabort = () => resolve(false);
            } catch {
                resolve(false);
            }
        });
    }

    _initListener() {
        $onWindow('online', () => {
            Logger.info({ layer: 'KERNEL', role: 'CLASS', target: 'OfflineReplayQueue', message: 'Conectividad recuperada; reenviando eventos encolados.' });
            if (this._onOnlineEmitter) {
                this.drain(this._onOnlineEmitter);
            }
        });
    }

    registerEmitter(emitterFn) {
        this._onOnlineEmitter = emitterFn;
    }

    isOnline() {
        if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
            return navigator.onLine;
        }
        return true;
    }
}

export const offlineReplayQueue = new OfflineReplayQueue();
export default offlineReplayQueue;
