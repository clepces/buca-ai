/**
 * @fileoverview rate-controller-actions - Helpers de validación, persistencia y binding para RateController.
 * @module modules/finance/controllers/rate-controller-actions
 */
import { z } from 'zod';
import { eventBus } from '@/core/eventBus/index.js';
import { generateUUID } from '@/core/utils/uuid.js';
import { sessionState } from '@/core/state/session.js';
import { FinanceRepository } from '../services/FinanceRepository.js';
import { FloatingCalculator } from '../components/rate-modal/floating-calculator.js';
import { $id, $on, $mount, $text, $val, setButtonLoading } from '@/shared/utils/dom.js';
import { Logger } from '@/shared/utils/logger.js';

export const manualRateSchema = z.number().finite().positive().lt(1000000);

export async function applyManualErpRate({ controller, applyBtnEl, ctx }) {
    const val = Number($val('#manual-rate-input') || controller.currentRate);
    const parsedRate = manualRateSchema.safeParse(val);
    if (!parsedRate.success) {
        ctx.notifyHeader('danger', 'Ingresa una tasa válida (> 0 y < 1.000.000).', 2500);
        return;
    }
    const tenantId = sessionState.get().tenantId || 'default';
    const parallelRate = controller.financialData?.usdt?.current?.average || null;
    setButtonLoading(applyBtnEl, true, 'Aplicando...');
    try {
        await FinanceRepository.saveRateSnapshot(tenantId, {
            rate: parsedRate.data,
            rateParallel: parallelRate,
            currency: 'USD',
            source: 'Manual/ERP',
            idempotencyKey: generateUUID()
        });
        controller.currentRate = parsedRate.data;
        controller._syncDomDisplays(parsedRate.data);
        eventBus.emit('finance:rate_updated', { rate: parsedRate.data, isManual: true, timestamp: new Date().toISOString() });
        ctx.notifyHeader('success', `Tasa ERP anclada a Bs. ${parsedRate.data.toFixed(2)}.`, 2500);
    } catch (err) {
        Logger.error({ layer: 'MODULE', role: 'CLASS', target: 'RateController', message: 'Error guardando tasa manual ERP.', data: err?.message || err });
        ctx.notifyHeader('danger', 'No se pudo guardar la tasa ERP.', 2500);
    } finally {
        setButtonLoading(applyBtnEl, false);
    }
}

export function bindRateContentInputs({ controller, ctx, renderActiveView, fmtMoney, keys }) {
    $on(ctx.contentEl, 'input', (e) => {
        if (e.target.id === 'rate-protection-pct') {
            controller.protectionPct = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
            const usdVal = Number(controller.financialData?.bcv?.current?.usd || controller.currentRate || 0);
            const usdtAvg = Number(controller.financialData?.usdt?.current?.average || usdVal || 0);
            const prot = usdVal * (1 + controller.protectionPct / 100);
            $text('rate-formula-preview', `Fórmula: ${fmtMoney(usdVal)} × (1 + ${controller.protectionPct.toFixed(2)}%) = Bs. ${fmtMoney(prot)}`);
            $mount('rate-impact-preview', `BCV: <strong class="text-main">Bs. ${fmtMoney(100 * usdVal)}</strong> · Protegida: <strong class="text-primary">Bs. ${fmtMoney(100 * prot)}</strong> · P2P: <strong class="text-warning">Bs. ${fmtMoney(100 * usdtAvg)}</strong>`);
        }
    }, { signal: ctx.signal });

    $on(ctx.contentEl, 'change', (e) => {
        if (e.target.id === 'rate-intervention-date') {
            controller.interventionFilterDate = e.target.value || '';
            renderActiveView(ctx.contentEl, 'interventions');
        } else if (e.target.id === 'floating-calc-size-select' && FloatingCalculator.isOpen()) {
            const bcv = controller.financialData?.bcv?.current || {};
            const usdt = controller.financialData?.usdt?.current || {};
            FloatingCalculator.open({ usd: bcv.usd || controller.currentRate, eur: bcv.eur, usdt: usdt.average, size: e.target.value });
        } else if (e.target.id === 'cfg-default-buffer') {
            controller.protectionPct = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
            try { localStorage.setItem(keys.BUFFER_PREF_KEY, String(controller.protectionPct)); } catch { /* absorb */ }
            ctx.notifyHeader('info', `Margen base guardado: ${controller.protectionPct}%`, 1800);
        } else if (e.target.id === 'cfg-ws-currency') {
            try { localStorage.setItem(keys.WS_CURRENCY_KEY, e.target.value); } catch { /* absorb */ }
            ctx.notifyHeader('info', `Divisa Workspace: ${e.target.value}`, 1800);
        } else if (e.target.id === 'cfg-sync-interval') {
            try { localStorage.setItem(keys.SYNC_MIN_KEY, e.target.value); } catch { /* absorb */ }
            eventBus.emit('finance:settings_updated');
            ctx.notifyHeader('info', `Intervalo BCV: cada ${e.target.value} min`, 1800);
        }
    }, { signal: ctx.signal });

    return $id('rate-header-status');
}
