/**
 * @fileoverview forex-cache - Caché persistente TTL en IndexedDB con respaldo en memoria.
 * @module core/services/forex/forex-cache
 */
import { IndexedDBDriver } from '@/core/storage/drivers/IndexedDBDriver.js';

const CACHE_PREFIX = 'forex_ttl_';
export const FOREX_TTL = Object.freeze({
    bcv: 5 * 60 * 1000,            // 5 min
    parallel: 5 * 60 * 1000,       // 5 min
    interventions: 30 * 60 * 1000, // 30 min
    history: 6 * 60 * 60 * 1000    // 6 horas
});

let idbDriver = null;

function getDriver() {
    if (typeof indexedDB === 'undefined') return null;
    if (!idbDriver) idbDriver = new IndexedDBDriver('buca_db', 'keyvalue');
    return idbDriver;
}

/**
 * Lee una entrada vigente de IndexedDB (devuelve null si expiró o no existe).
 * @param {string} key
 * @returns {Promise<any|null>}
 */
export async function readForexCache(key) {
    const driver = getDriver();
    if (!driver) return null;
    try {
        const entry = await driver.get(`${CACHE_PREFIX}${key}`);
        if (!entry || typeof entry !== 'object') return null;
        if (typeof entry.expiresAt !== 'number' || Date.now() >= entry.expiresAt) {
            return null;
        }
        return entry.data ?? null;
    } catch {
        return null;
    }
}

/**
 * Guarda una entrada en IndexedDB con TTL explícito (no bloqueante ante fallos).
 * @param {string} key
 * @param {any} data
 * @param {number} [ttlMs]
 * @returns {Promise<void>}
 */
export async function writeForexCache(key, data, ttlMs = FOREX_TTL[key] || 300000) {
    if (!data) return;
    const driver = getDriver();
    if (!driver) return;
    try {
        await driver.set(`${CACHE_PREFIX}${key}`, {
            data,
            expiresAt: Date.now() + ttlMs
        });
    } catch {
        // Fallback silencioso a memoria si IndexedDB está bloqueado o lleno
    }
}

/**
 * Limpia todas las entradas TTL de Forex en IndexedDB.
 * @returns {Promise<void>}
 */
export async function clearForexPersistentCache() {
    const driver = getDriver();
    if (!driver) return;
    try {
        await Promise.allSettled(
            Object.keys(FOREX_TTL).map((k) => driver.remove(`${CACHE_PREFIX}${k}`))
        );
    } catch {
        // Ignorar errores de limpieza en entornos restringidos
    }
}
