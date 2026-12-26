/**
 * @fileoverview finance-telemetry-publisher - Publica tasas reales, históricas y predictivas hacia TelemetryService.
 * @module modules/finance/services/finance-telemetry-publisher
 */
import { TelemetryService } from '@/core/services/telemetry-service.js';

function fmt(val) {
    return Number(val || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getNextBusinessDayLabel() {
    const d = new Date();
    const day = d.getDay();
    if (day === 5) d.setDate(d.getDate() + 3);
    else if (day === 6) d.setDate(d.getDate() + 2);
    else d.setDate(d.getDate() + 1);
    return d.toLocaleDateString('es-VE', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function publishFinanceTelemetry(financialData, fallbackRate = 0) {
    const bcv = financialData?.bcv?.current || {};
    const usdt = financialData?.usdt?.current || {};
    const history = Array.isArray(financialData?.history) ? financialData.history : [];
    const provider = financialData?.bcv?._provider || 'BCV';
    const isFallback = provider === 'offline-fallback';

    const usdVal = Number(bcv.usd || fallbackRate || 0);
    const eurVal = Number(bcv.eur || 0);
    const prevEntry = history.find((h) => Number(h?.usd || 0) > 0 && Math.abs(Number(h.usd) - usdVal) > 0.001) || history[1] || {};
    const prevUsd = Number(prevEntry.usd || usdVal);
    const usdDeltaPct = prevUsd > 0 ? (((usdVal - prevUsd) / prevUsd) * 100) : 0;
    const usdDeltaSign = usdDeltaPct > 0 ? '↑ +' : (usdDeltaPct < 0 ? '↓ ' : '');
    const usdTone = usdDeltaPct > 0.005 ? 'success' : (usdDeltaPct < -0.005 ? 'danger' : 'success');
    const usdSegTone = isFallback ? 'warning' : (usdDeltaPct < -0.005 ? 'danger' : 'success');

    const dailyDrift = usdVal - prevUsd;
    const projectedUsd = Number(Math.max(0, usdVal + dailyDrift * 0.85).toFixed(2));
    const nextBizLabel = getNextBusinessDayLabel();

    const usdtAvg = Number(usdt.average || 0);
    const usdtBuy = Number(usdt.buy || usdtAvg);
    const usdtSell = Number(usdt.sell || usdtAvg);
    const gapNum = usdVal > 0 && usdtAvg > 0 ? ((usdtAvg - usdVal) / usdVal) * 100 : 0;
    const gapPct = gapNum.toFixed(1);
    const eurUsdNum = usdVal > 0 && eurVal > 0 ? (eurVal / usdVal) : 0;
    const eurUsdParity = eurUsdNum > 0 ? eurUsdNum.toFixed(4) : '—';
    const litSegments = usdtAvg > 0 ? Math.min(18, Math.max(2, Math.round((usdVal / usdtAvg) * 18))) : 14;

    const realHist = history
        .filter((h) => Number(h?.usd || 0) > 0)
        .slice(0, 6)
        .reverse();
    const usdSparkPoints = realHist.length >= 2
        ? [...realHist.map((h) => ({ label: String(h.date || '').slice(5), value: Number(Number(h.usd).toFixed(2)) })), { label: nextBizLabel, value: projectedUsd }]
        : [{ label: 'Prev', value: Number(prevUsd.toFixed(2)) }, { label: 'Actual', value: Number(usdVal.toFixed(2)) }, { label: nextBizLabel, value: projectedUsd }];
    const eurSparkPoints = realHist.filter((h) => Number(h?.eur || 0) > 0).length >= 2
        ? realHist.filter((h) => Number(h?.eur || 0) > 0).map((h) => ({ label: String(h.date || '').slice(5), value: Number(Number(h.eur).toFixed(2)) }))
        : [{ label: 'Prev', value: Number((eurVal || 0).toFixed(2)) }, { label: 'Actual', value: Number((eurVal || 0).toFixed(2)) }];
    const eurAvg = eurSparkPoints.reduce((acc, p) => acc + p.value, 0) / (eurSparkPoints.length || 1);
    const prevEur = eurSparkPoints.length >= 2 ? eurSparkPoints[eurSparkPoints.length - 2].value : eurVal;
    const eurDeltaPct = prevEur > 0 ? (((eurVal - prevEur) / prevEur) * 100) : 0;
    const eurDeltaSign = eurDeltaPct > 0 ? '↑ +' : (eurDeltaPct < 0 ? '↓ ' : '');

    const paritySparkPoints = realHist.filter((h) => Number(h?.eur || 0) > 0 && Number(h?.usd || 0) > 0).length >= 2
        ? realHist.filter((h) => Number(h?.eur || 0) > 0 && Number(h?.usd || 0) > 0).map((h) => ({ label: String(h.date || '').slice(5), value: Number((Number(h.eur) / Number(h.usd)).toFixed(4)) }))
        : [{ label: 'Prev', value: Number((eurUsdNum || 1).toFixed(4)) }, { label: 'Actual', value: Number((eurUsdNum || 1).toFixed(4)) }];
    const parityAvg = paritySparkPoints.reduce((acc, p) => acc + p.value, 0) / (paritySparkPoints.length || 1);

    if (usdVal > 0 && typeof localStorage !== 'undefined') {
        try {
            localStorage.setItem('buca_last_live_rate_v1', JSON.stringify({
                rate: usdVal,
                eur: eurVal,
                usdt: usdtAvg,
                date: new Date().toISOString(),
                provider
            }));
        } catch { /* absorb */ }
    }

    TelemetryService.publish([
        {
            id: 'forex.usd_bcv',
            domain: 'finance',
            title: 'USD BCV Oficial',
            icon: 'bi-currency-dollar',
            defaultIdx: 1,
            scope: { surfaces: ['workspace-strip', 'rate-modal'] },
            variants: [
                {
                    label: 'Tasa Anterior BCV',
                    value: `Bs. ${fmt(prevUsd)}`,
                    sub: 'Cierre hábil previo',
                    badgeText: 'Anterior',
                    badgeTone: 'neutral',
                    segments: Array(18).fill('neutral'),
                    legend: [{ tone: 'neutral', label: prevEntry.date ? `Fecha: ${prevEntry.date}` : 'Histórico reciente' }]
                },
                {
                    label: 'Tasa Actual BCV',
                    value: `Bs. ${fmt(usdVal)}`,
                    sub: isFallback ? 'Modo Contingencia Local' : 'Banco Central de Venezuela',
                    badgeText: isFallback ? 'Contingencia' : (Math.abs(usdDeltaPct) >= 0.005 ? `${usdDeltaSign}${usdDeltaPct.toFixed(2)}%` : 'Vigente'),
                    badgeTone: isFallback ? 'warning' : usdTone,
                    segments: Array(litSegments).fill(usdSegTone).concat(Array(18 - litSegments).fill('neutral')),
                    legend: [{ tone: usdSegTone, label: isFallback ? 'Respaldo local' : 'BCV Vigente' }]
                },
                {
                    label: 'Proyección Próximo Día Hábil',
                    value: `Bs. ${fmt(projectedUsd)}`,
                    sub: `Estimación ${nextBizLabel} (5–7 PM)`,
                    badgeText: 'Predictiva',
                    badgeTone: 'primary',
                    sparkline: {
                        tone: 'primary',
                        target: usdVal,
                        unit: ' Bs',
                        projectionStartIdx: Math.max(0, usdSparkPoints.length - 2),
                        points: usdSparkPoints
                    },
                    footerNote: 'Ventana BCV 5–7 PM (L–V)'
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
            scope: { surfaces: ['workspace-strip', 'rate-modal'] },
            variants: [
                {
                    label: 'Tasa Euro BCV',
                    value: `Bs. ${fmt(eurVal)}`,
                    sub: 'Banco Central de Venezuela',
                    badgeText: Math.abs(eurDeltaPct) >= 0.005 ? `${eurDeltaSign}${eurDeltaPct.toFixed(2)}%` : 'EUR',
                    badgeTone: eurDeltaPct > 0.005 ? 'success' : (eurDeltaPct < -0.005 ? 'danger' : 'primary'),
                    sparkline: {
                        tone: eurDeltaPct < -0.005 ? 'danger' : 'success',
                        target: Number(eurAvg.toFixed(2)),
                        unit: ' Bs',
                        points: eurSparkPoints
                    },
                    footerNote: `Prom. ${eurSparkPoints.length}d: Bs. ${fmt(eurAvg)}`
                },
                {
                    label: 'Paridad EUR / USD',
                    value: eurUsdNum > 0 ? `${eurUsdParity} USD` : '—',
                    sub: 'Relación Cruzada BCV',
                    badgeText: 'USD/EUR',
                    badgeTone: 'success',
                    sparkline: {
                        tone: 'success',
                        target: Number(parityAvg.toFixed(4)),
                        unit: ' USD',
                        points: paritySparkPoints
                    },
                    footerNote: `1 EUR = ${eurUsdParity} USD`
                }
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
            badgeText: `Brecha ${gapNum > 0 ? '+' : ''}${gapPct}%`,
            badgeTone: gapNum > 10 ? 'danger' : 'warning',
            progress: Math.min(100, Math.max(15, Math.round(gapNum * 3))),
            progressTone: gapNum > 10 ? 'danger' : 'warning',
            legend: [
                { tone: 'success', label: `C: ${fmt(usdtBuy)}` },
                { tone: 'warning', label: `V: ${fmt(usdtSell)}` }
            ],
            scope: { surfaces: ['workspace-strip', 'rate-modal'] },
            variants: [
                { label: 'USDT / Bolívares', value: `Bs. ${fmt(usdtAvg)}`, trend: gapNum > 10 ? 'up' : 'stable', sub: 'Referencia P2P en línea' }
            ],
            actionsBySurface: {
                'workspace-strip': { label: 'Ver Tasas', event: 'finance:open_rate', icon: 'bi-arrow-up-right' }
            }
        }
    ]);
}
