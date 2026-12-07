/**
 * @fileoverview command-center-payments - UI de Métodos de Pago (payment_methods jsonb) para Ficha & Fiscal.
 * @module modules/business/components/command-center/command-center-payments
 */
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { $checked, $val } from '@/shared/utils/dom.js';

export function renderPaymentMethodsPanel(paymentMethods = {}) {
    const pm = paymentMethods && typeof paymentMethods === 'object' ? paymentMethods : {};
    const pagoMovil = pm.pago_movil || {};
    const transfer = pm.transfer || {};
    const zelle = pm.zelle || {};
    const cashUsd = pm.cash_usd || {};
    const cashVes = pm.cash_ves || {};
    const posCard = pm.pos_card || {};

    return `
        <div class="cc-detail-panel">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <h4 class="small fw-bold text-uppercase text-primary mb-0"><i class="bi bi-credit-card-2-front-fill me-1"></i>Canales y Métodos de Pago (POS &amp; Cobros)</h4>
                <span class="x-small text-muted">Configuración almacenada en <code>payment_methods</code></span>
            </div>
            <div class="row g-2">
                <div class="col-12 col-md-4">
                    <div class="p-2 rounded-3 border h-100 d-flex flex-column gap-2">
                        <label class="form-check form-switch mb-0 small fw-semibold"><input id="cc-pm-pagomovil" type="checkbox" class="form-check-input" ${pagoMovil.enabled ? 'checked' : ''}> Pago Móvil (VES)</label>
                        ${renderField({ id: 'cc-pm-pagomovil-bank', label: 'Banco', value: pagoMovil.bank || '', placeholder: 'Ej: 0102 - Banco de Venezuela', className: 'mb-0' })}
                        <div class="row g-2">
                            <div class="col-6">${renderField({ id: 'cc-pm-pagomovil-phone', label: 'Teléfono', value: pagoMovil.phone || '', placeholder: '0412-0000000', className: 'mb-0' })}</div>
                            <div class="col-6">${renderField({ id: 'cc-pm-pagomovil-id', label: 'RIF / C.I.', value: pagoMovil.tax_id || '', placeholder: 'J-12345678-9', className: 'mb-0' })}</div>
                        </div>
                    </div>
                </div>
                <div class="col-12 col-md-4">
                    <div class="p-2 rounded-3 border h-100 d-flex flex-column gap-2">
                        <label class="form-check form-switch mb-0 small fw-semibold"><input id="cc-pm-transfer" type="checkbox" class="form-check-input" ${transfer.enabled ? 'checked' : ''}> Transferencia Bancaria</label>
                        ${renderField({ id: 'cc-pm-transfer-bank', label: 'Banco', value: transfer.bank || '', placeholder: 'Ej: Banesco / Mercantil', className: 'mb-0' })}
                        ${renderField({ id: 'cc-pm-transfer-account', label: 'Nro. Cuenta (20 dígitos)', value: transfer.account || '', placeholder: '0134-0000-00-0000000000', className: 'mb-0' })}
                    </div>
                </div>
                <div class="col-12 col-md-4">
                    <div class="p-2 rounded-3 border h-100 d-flex flex-column gap-2">
                        <label class="form-check form-switch mb-0 small fw-semibold"><input id="cc-pm-zelle" type="checkbox" class="form-check-input" ${zelle.enabled ? 'checked' : ''}> Zelle / Divisas Digitales</label>
                        ${renderField({ id: 'cc-pm-zelle-email', type: 'email', label: 'Correo / Teléfono Zelle', value: zelle.email || '', placeholder: 'cobros@empresa.com', className: 'mb-0' })}
                        <div class="d-flex flex-wrap gap-3 pt-1 border-top mt-auto">
                            <label class="form-check form-switch mb-0 x-small"><input id="cc-pm-cash-usd" type="checkbox" class="form-check-input" ${cashUsd.enabled ?? true ? 'checked' : ''}> Efectivo USD</label>
                            <label class="form-check form-switch mb-0 x-small"><input id="cc-pm-cash-ves" type="checkbox" class="form-check-input" ${cashVes.enabled ?? true ? 'checked' : ''}> Efectivo Bs.</label>
                            <label class="form-check form-switch mb-0 x-small"><input id="cc-pm-pos-card" type="checkbox" class="form-check-input" ${posCard.enabled ?? true ? 'checked' : ''}> Punto de Venta</label>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function readPaymentMethodsFromDom() {
    return {
        pago_movil: {
            enabled: $checked('cc-pm-pagomovil', false),
            bank: $val('cc-pm-pagomovil-bank').trim(),
            phone: $val('cc-pm-pagomovil-phone').trim(),
            tax_id: $val('cc-pm-pagomovil-id').trim().toUpperCase()
        },
        transfer: {
            enabled: $checked('cc-pm-transfer', false),
            bank: $val('cc-pm-transfer-bank').trim(),
            account: $val('cc-pm-transfer-account').trim()
        },
        zelle: {
            enabled: $checked('cc-pm-zelle', false),
            email: $val('cc-pm-zelle-email').trim()
        },
        cash_usd: { enabled: $checked('cc-pm-cash-usd', true) },
        cash_ves: { enabled: $checked('cc-pm-cash-ves', true) },
        pos_card: { enabled: $checked('cc-pm-pos-card', true) }
    };
}
