/**
 * @fileoverview engine - Punto de entrada del motor gráfico (BENE v5 desactivado; modo Base Sólido L0).
 * @module core/engine/engine
 */
import { isBrowser } from '@/core/utils/index.js';
import { uiState } from '@/core/state/ui.js';
import { Logger } from '@/shared/utils/logger.js';

export const BENE_V5_DISABLED = true;

const STATIC_STATS = Object.freeze({
    fps: 60,
    latency: 0,
    memory: { usedPercent: 0 },
    profile: 'eco',
    tier: 'L0',
    version: 'disabled'
});

const disabledEngine = {
    VERSION: 'disabled',
    profile: 'eco',
    isManualMode: false,
    isPanicMode: false,

    async init() {
        if (isBrowser() && document.documentElement) {
            document.documentElement.dataset.bnePerf = 'L0';
            document.documentElement.setAttribute('data-buca-perf', 'L0');
        }
        uiState.updateGraphics({
            tier: 'eco',
            id: 'L0',
            isManualMode: false,
            timestamp: Date.now()
        });
        Logger.info({
            layer: 'ENGINE',
            role: 'CLASS',
            target: 'BENE',
            message: 'BENE v5 desactivado: operando en CSS Base Sólido (L0).'
        });
        return { tier: 'L0', profile: 'eco', stats: { ...STATIC_STATS } };
    },

    scan() {},
    async calibrate() { return this.init(); },
    applyTier() {},
    setControlMode() {},
    togglePanicMode() { return false; },
    getCurrentStats() { return { ...STATIC_STATS }; },
    destroy() {}
};

export default disabledEngine;
