/**
 * Módulo de Finanzas & Tesorería BUSA-I
 * =========================================================================
 * Responsable de la gestión de cotizaciones cambiarias, monedas (USD/VES/EUR/USDT),
 * regímenes de impuestos y persistencia financiera.
 */
import { eventBus } from '@/core/eventBus/index.js';
import RateController from './controllers/RateController.js';
import { FinanceRepository } from './services/FinanceRepository.js';
import { ForexManager } from '@/core/services/forex/forex-manager.js';
import { sessionState } from '@/core/state/session.js';
import { Logger } from '@/shared/utils/logger.js';

const LAST_LIVE_RATE_KEY = 'buca_last_live_rate_v1';
const BCV_WATCHER_KEY = 'buca_bcv_watcher_v1';
const SYNC_MIN_KEY = 'buca_bcv_sync_min_v1';

function readCachedLiveRate() {
    try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(LAST_LIVE_RATE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch { return null; }
}

function saveCachedLiveRate(entry) {
    try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(LAST_LIVE_RATE_KEY, JSON.stringify(entry));
    } catch { /* absorb */ }
}

export const FinanceModule = {
    isInitialized: false,
    _syncPromise: null,
    _bcvWindowTimer: null,
    _lastBcvAlertRate: null,
    _cleanups: [],

    async init() {
        if (this.isInitialized) return;
        this.isInitialized = true;
        Logger.info({ layer: 'MODULE', role: 'CLASS', target: 'Finance', message: 'Módulo de finanzas inicializado.' });

        this._cleanups.push(
            eventBus.on('finance:open_rate', () => RateController.show()),
            eventBus.on('finance:sync-rates', () => this.syncRates()),
            eventBus.on('finance:settings_updated', () => this._startBcvWindowWatcher(true))
        );

        this._startBcvWindowWatcher();
        this.syncRates();
    },

    destroy() {
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        if (this._bcvWindowTimer) {
            clearInterval(this._bcvWindowTimer);
            this._bcvWindowTimer = null;
        }
        this.isInitialized = false;
    },

    _getBcvWatcherConfig() {
        try {
            if (typeof localStorage === 'undefined') return { enabled: true, intervalMs: 10 * 60 * 1000 };
            const enabled = localStorage.getItem(BCV_WATCHER_KEY) !== 'false';
            const parsed = parseInt(localStorage.getItem(SYNC_MIN_KEY) || '10', 10);
            const mins = [5, 10, 15, 30].includes(parsed) ? parsed : 10;
            return { enabled, intervalMs: mins * 60 * 1000 };
        } catch {
            return { enabled: true, intervalMs: 10 * 60 * 1000 };
        }
    },

    _startBcvWindowWatcher(forceReset = false) {
        if (forceReset && this._bcvWindowTimer) {
            clearInterval(this._bcvWindowTimer);
            this._bcvWindowTimer = null;
        }
        if (this._bcvWindowTimer || typeof setInterval === 'undefined') return;
        const { enabled, intervalMs } = this._getBcvWatcherConfig();
        if (!enabled) return;

        this._bcvWindowTimer = setInterval(() => {
            if (!this._getBcvWatcherConfig().enabled) return;
            const h = new Date().getHours();
            if (h >= 17 && h <= 20) {
                ForexManager.clearCache();
                this.syncRates();
            }
        }, intervalMs);
    },

    async syncRates() {
        if (this._syncPromise) return this._syncPromise;
        this._syncPromise = this._performSync().finally(() => {
            this._syncPromise = null;
        });
        return this._syncPromise;
    },

    async _performSync() {
        try {
            const tenantId = sessionState.get().tenantId;
            if (tenantId && tenantId !== 'default') {
                const anchoredData = await FinanceRepository.getTenantRate(tenantId);
                if (anchoredData?.rate) {
                    Logger.info({ layer: 'MODULE', role: 'CLASS', target: 'Finance', message: `Usando tasa anclada de unidad comercial: Bs. ${anchoredData.rate}` });
                    eventBus.emit('finance:rate_updated', {
                        rate: anchoredData.rate,
                        isAnchored: true,
                        date: anchoredData.updated_at || anchoredData.created_at || new Date().toISOString()
                    });
                    return;
                }
            }

            const prevCached = readCachedLiveRate();
            const data = await ForexManager.getBCVCurrent();
            const isOfflineFallback = !data?.current?.usd || data?._provider === 'offline-fallback';

            if (!isOfflineFallback) {
                const liveRate = Number(data.current.usd);
                const rateChanged = prevCached?.rate && Number(prevCached.rate) !== liveRate;
                saveCachedLiveRate({ rate: liveRate, eur: data.current.eur, date: data.date || new Date().toISOString(), provider: data._provider });

                Logger.info({ layer: 'MODULE', role: 'CLASS', target: 'Finance', message: `Tasa oficial en vivo obtenida (${data._provider}): Bs. ${liveRate}` });
                eventBus.emit('finance:rate_updated', {
                    rate: liveRate,
                    eur: data.current.eur,
                    provider: data._provider,
                    isAnchored: false,
                    isStale: false,
                    date: data.date || new Date().toISOString()
                });

                if (rateChanged && this._lastBcvAlertRate !== liveRate) {
                    this._lastBcvAlertRate = liveRate;
                    eventBus.emit('advisors:push', {
                        title: 'Tasa BCV actualizada automáticamente',
                        message: `Nuevo valor oficial detectado: Bs. ${liveRate.toFixed(2)} / USD (antes Bs. ${Number(prevCached.rate).toFixed(2)}).`,
                        type: 'info'
                    });
                }
                return;
            }

            const dbSnapshot = await FinanceRepository.getTenantRate('default');
            const fallbackRate = dbSnapshot?.rate || prevCached?.rate || null;
            if (fallbackRate) {
                Logger.warn({ layer: 'MODULE', role: 'CLASS', target: 'Finance', message: `Modo contingencia: usando última tasa real registrada (Bs. ${fallbackRate}).` });
                eventBus.emit('finance:rate_updated', {
                    rate: fallbackRate,
                    isAnchored: Boolean(dbSnapshot?.rate),
                    isFallback: true,
                    isStale: true,
                    date: dbSnapshot?.updated_at || prevCached?.date || null
                });
                eventBus.emit('advisors:push', {
                    title: 'Tasa en modo contingencia (Anterior)',
                    message: `Sin conexión con proveedores BCV. Operando con última tasa registrada (Bs. ${fallbackRate}). Refresca o ingresa tasa manual.`,
                    type: 'warning'
                });
                return;
            }

            eventBus.emit('advisors:push', {
                title: 'Sin tasa cambiaria vigente',
                message: 'No hay conexión con proveedores BCV ni tasa previa. Ingresa la tasa manual en Gestión de Tasas.',
                type: 'error'
            });
        } catch (e) {
            Logger.warn({ layer: 'MODULE', role: 'CLASS', target: 'Finance', message: 'Fallo en sincronización de tasa cambiaria.', data: e?.message || e });
        }
    },

    openRateModal() {
        RateController.show();
    }
};

export default FinanceModule;
