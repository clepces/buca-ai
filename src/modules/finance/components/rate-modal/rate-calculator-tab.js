/**
 * @fileoverview rate-calculator-tab - Conversor multidivisa y control de Calculadora Flotante (S/M/L).
 * @module modules/finance/components/rate-modal/rate-calculator-tab
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';

export function renderRateCalculatorTab({
    usdVal,
    eurVal,
    usdtAvg,
    floatingOpen = false,
    floatingSize = 'medium',
    formatMoney
}) {
    const amountField = renderField({
        id: 'calc-amount-input',
        type: 'number',
        label: 'Monto a Convertir',
        value: '100',
        placeholder: 'Ingrese monto',
        className: 'mb-0'
    });
    const currencyField = renderField({
        id: 'calc-currency-select',
        type: 'select',
        label: 'Moneda Origen',
        value: 'USD',
        options: [
            { value: 'USD', label: 'USD ($)' },
            { value: 'VES', label: 'VES (Bs.)' },
            { value: 'EUR', label: 'EUR (€)' },
            { value: 'USDT', label: 'USDT (₮)' }
        ],
        className: 'mb-0'
    });

    const floatSizeSelect = renderField({
        id: 'floating-calc-size-select',
        type: 'select',
        value: floatingSize,
        options: [
            { value: 'compact', label: 'Tamaño Pequeño (S)' },
            { value: 'medium', label: 'Tamaño Mediano (M)' },
            { value: 'large', label: 'Tamaño Grande (L)' }
        ],
        className: 'mb-0'
    });

    const floatActionBtn = renderButton({
        id: 'btn-toggle-floating-calc',
        variant: floatingOpen ? 'danger' : 'primary',
        size: 'xs',
        pill: true,
        iconLeft: floatingOpen ? 'bi-x-circle' : 'bi-window-stack',
        label: floatingOpen ? 'Cerrar Flotante' : 'Abrir Flotante',
        attrs: { 'data-tooltip': floatingOpen ? 'Ocultar calculadora flotante' : 'Abrir calculadora flotante (F)' }
    });

    const presets = [10, 50, 100, 500, 1000].map((v) => renderButton({
        variant: 'outline',
        size: 'xs',
        label: v === 1000 ? '1.000' : `$${v}`,
        className: 'btn-calc-preset flex-grow-1',
        attrs: { 'data-val': String(v) }
    })).join('');

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom">
                    <div class="d-flex align-items-center gap-2">
                        <h3 class="h6 mb-0 fw-bold text-main">Calculadora Flotante en Pantalla</h3>
                        <span class="badge ${floatingOpen ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary'} border rounded-pill x-small">
                            ${floatingOpen ? 'ABIERTA' : 'CERRADA'}
                        </span>
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                        ${floatSizeSelect}
                        ${floatActionBtn}
                    </div>
                </div>

                <div class="row g-2 mb-3">
                    <div class="col-12 col-sm-7">${amountField}</div>
                    <div class="col-12 col-sm-5">${currencyField}</div>
                </div>

                <div class="d-flex align-items-center gap-2 flex-wrap mb-3">${presets}</div>

                <div class="rate-card-grid" id="calc-results-container">
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-exchange me-1 text-primary" aria-hidden="true"></i>Bolívares (VES)</span>
                        <strong class="fs-6 text-primary font-monospace" id="res-ves">Bs. ${formatMoney(100 * usdVal)}</strong>
                    </div>
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-dollar me-1 text-success" aria-hidden="true"></i>Dólares (USD)</span>
                        <strong class="fs-6 text-success font-monospace" id="res-usd">$ 100,00</strong>
                    </div>
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-euro me-1 text-info" aria-hidden="true"></i>Euros (EUR)</span>
                        <strong class="fs-6 text-main font-monospace" id="res-eur">€ ${formatMoney(eurVal > 0 ? (100 * usdVal) / eurVal : 0)}</strong>
                    </div>
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-bitcoin me-1 text-warning" aria-hidden="true"></i>USDT P2P</span>
                        <strong class="fs-6 text-warning font-monospace" id="res-usdt">₮ ${formatMoney(usdtAvg > 0 ? (100 * usdVal) / usdtAvg : 0)}</strong>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export default renderRateCalculatorTab;
