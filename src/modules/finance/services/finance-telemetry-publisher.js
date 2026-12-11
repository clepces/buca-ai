/**
 * @fileoverview finance-telemetry-publisher - Publica tasas reales de ForexManager hacia TelemetryService.
 * @module modules/finance/services/finance-telemetry-publisher
 */
import { TelemetryService } from '@/core/services/telemetry-service.js';

function fmt(val) {
    return Number(val || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function publishFinanceTelemetry(financialData, fallbackRate = 0) {
    const bcv = financialData?.bcv?.current || {};
    const usdt = financialData?.usdt?.current || {};
    const provider = financialData?.bcv?._provider || 'BCV';
    const isFallback = provider === 'offline-fallback';

    const usdVal = Number(bcv.usd || fallbackRate || 0);
    const eurVal = Number(bcv.eur || 0);
    const usdtAvg = Number(usdt.average || 0);
    const usdtBuy = Number(usdt.buy || usdtAvg);
    const usdtSell = Number(usdt.sell || usdtAvg);
    const gapPct = usdVal > 0 && usdtAvg > 0 ? (((usdtAvg - usdVal) / usdVal) * 100).toFixed(1) : '0.0';
    const eurUsdParity = usdVal > 0 && eurVal > 0 ? (eurVal / usdVal).toFixed(4) : '—';

    TelemetryService.publish([
        {
            id: 'forex.usd_bcv',
            domain: 'finance',
            title: 'USD BCV Oficial',
            icon: 'bi-currency-dollar',
            badgeText: isFallback ? 'CONTINGENCIA' : String(provider).toUpperCase(),
            badgeTone: isFallback ? 'warning' : 'success',
            scope: { surfaces: ['workspace-strip', 'rate-modal'] },
            variants: [
                {
                    label: 'Tasa Oficial BCV',
                    value: `Bs. ${fmt(usdVal)}`,
                    trend: 'stable',
                    sub: isFallback ? 'Modo Contingencia Local' : 'Banco Central de Venezuela'
                }
            ],
            actionsBySurface: {
                'rate-modal': { label: 'Usar USD BCV', event: 'finance:anchor_usd', icon: 'bi-pin-angle' },
                'workspace-strip': { label: 'Ajustar Tasa', event: 'finance:open_rate', icon: 'bi-arrow-up-right' }
            }
        },
        {
            id: 'forex.eur_bcv',
            domain: 'finance',
            title: 'EUR BCV Oficial',
            icon: 'bi-currency-euro',
            badgeText: 'EUR',
            badgeTone: 'primary',
            scope: { surfaces: ['workspace-strip', 'rate-modal'] },
            variants: [
                { label: 'Tasa Euro BCV', value: `Bs. ${fmt(eurVal)}`, trend: 'stable', sub: 'Fijación Oficial SENIAT' },
                { label: 'Paridad EUR / USD', value: eurUsdParity, trend: 'stable', sub: 'Relación Cruzada BCV' }
            ],
            actionsBySurface: {
                'rate-modal': { label: 'Usar EUR BCV', event: 'finance:anchor_eur', icon: 'bi-pin-angle' },
                'workspace-strip': { label: 'Ajustar Tasa', event: 'finance:open_rate', icon: 'bi-arrow-up-right' }
            }
        },
        {
            id: 'forex.usdt_p2p',
            domain: 'finance',
            title: 'USDT Binance P2P',
            icon: 'bi-coin',
            badgeText: `Brecha ${Number(gapPct) > 0 ? '+' : ''}${gapPct}%`,
            badgeTone: 'warning',
            scope: { surfaces: ['workspace-strip', 'rate-modal'] },
            variants: [
                { label: 'USDT / Bolívares', value: `Bs. ${fmt(usdtAvg)}`, trend: Number(gapPct) > 10 ? 'up' : 'stable', sub: `Compra: ${fmt(usdtBuy)} · Venta: ${fmt(usdtSell)}` }
            ],
            actionsBySurface: {
                'workspace-strip': { label: 'Ver Tasas', event: 'finance:open_rate', icon: 'bi-arrow-up-right' }
            }
        }
    ]);
}

export default publishFinanceTelemetry;
