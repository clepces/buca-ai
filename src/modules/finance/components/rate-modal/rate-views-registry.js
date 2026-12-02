/**
 * @fileoverview rate-views-registry - Registro y renderizador desacoplado de las 6 vistas de Gestión de Tasas.
 * @module modules/finance/components/rate-modal/rate-views-registry
 */
import { FinanceRepository } from '../../services/FinanceRepository.js';
import { renderRateOverviewTab } from './rate-overview-tab.js';
import { renderRateCalculatorTab } from './rate-calculator-tab.js';
import { renderRateInterventionsTab, renderRateHistoryTab } from './rate-tables-tab.js';
import { renderRateProvidersTab, renderRateSettingsTab } from './rate-config-tab.js';

export const RATE_VIEW_DEFS = [
    { id: 'overview', label: 'Telemetría & Mercado', icon: 'bi-graph-up-arrow' },
    { id: 'calculator', label: 'Conversor & Flotante', icon: 'bi-calculator' },
    { id: 'interventions', label: 'Intervenciones BCV', icon: 'bi-bank2' },
    { id: 'history', label: 'Historial 7 Días', icon: 'bi-clock-history' },
    { id: 'providers', label: 'Proveedores API', icon: 'bi-hdd-network', dividerBefore: true },
    { id: 'config', label: 'Configuración', icon: 'bi-sliders' }
];

export function renderRateViewHtml({
    viewId,
    financialData,
    currentRate,
    protectionPct,
    interventionFilterDate,
    role,
    apiConfig,
    floatingOpen,
    floatingSize,
    workspaceAnchored,
    bcvWatcher,
    wsCurrency,
    syncMinutes,
    formatMoney
}) {
    const bcv = financialData?.bcv?.current || {};
    const usdt = financialData?.usdt?.current || {};
    const usdVal = Number(bcv.usd || currentRate || 0);
    const eurVal = Number(bcv.eur || usdVal || 0);
    const usdtAvg = Number(usdt.average || usdVal || 0);

    if (viewId === 'overview') {
        return renderRateOverviewTab({
            usdVal, eurVal, usdtAvg,
            usdtBuy: Number(usdt.buy || usdtAvg),
            usdtSell: Number(usdt.sell || usdtAvg),
            gapPct: FinanceRepository.calculateGap(usdVal, usdtAvg),
            protectionPct,
            protectedRate: usdVal * (1 + (Number(protectionPct) || 0) / 100),
            currentRate: currentRate || usdVal,
            isFallback: financialData?.bcv?._provider === 'offline-fallback',
            providerName: financialData?.bcv?._provider,
            formatMoney
        });
    }
    if (viewId === 'calculator') {
        return renderRateCalculatorTab({ usdVal, eurVal, usdtAvg, floatingOpen, floatingSize, formatMoney });
    }
    if (viewId === 'interventions') {
        const list = financialData?.interventions?.list || [];
        return renderRateInterventionsTab({
            lastIntervention: financialData?.interventions?.current || list[0] || {},
            interventionsList: list,
            filterDate: interventionFilterDate,
            usdVal,
            formatMoney
        });
    }
    if (viewId === 'history') {
        return renderRateHistoryTab({ history: financialData?.history || [], formatMoney });
    }
    if (viewId === 'providers') {
        return renderRateProvidersTab({ role, apiConfig, activeProvider: financialData?.bcv?._provider || 'DolarApi' });
    }
    return renderRateSettingsTab({ workspaceAnchored, bcvWatcher, defaultBufferPct: protectionPct, wsCurrency, syncMinutes });
}
