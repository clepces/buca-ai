/**
 * @fileoverview rate-calculator-tab - Conversor multidivisa y lanzador de Calculadora Flotante (S/M/L).
 * @module modules/finance/components/rate-modal/rate-calculator-tab
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';

export function renderRateCalculatorTab({ usdVal, eurVal, usdtAvg, formatMoney }) {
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

    const presets = [10, 50, 100, 500, 1000].map((v) => renderButton({
        variant: 'outline',
        size: 'xs',
        label: v === 1000 ? '1.000' : `$${v}`,
        className: 'btn-calc-preset flex-grow-1',
        attrs: { 'data-val': String(v) }
    })).join('');

    const floatBtns = [
        { size: 'compact', label: 'Flotante S' },
        { size: 'medium', label: 'Flotante M' },
        { size: 'large', label: 'Flotante L' }
    ].map((b) => renderButton({
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-window-stack',
        label: b.label,
        attrs: { 'data-open-floating-calc': b.size, 'data-tooltip': 'Abrir calculadora flotante en pantalla' }
    })).join('');

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3 pb-2 border-bottom">
                    <div>
                        <h3 class="h6 mb-0 fw-bold text-main">Calculadora &amp; Conversor Multidivisa</h3>
                        <span class="x-small text-muted">Útil para Finanzas, POS e Inventario · También disponible en modo flotante</span>
                    </div>
                    <div class="d-flex align-items-center gap-1 flex-wrap">${floatBtns}</div>
                </div>

                <div class="row g-2 mb-3">
                    <div class="col-12 col-sm-7">${amountField}</div>
                    <div class="col-12 col-sm-5">${currencyField}</div>
                </div>

                <div class="d-flex align-items-center gap-2 flex-wrap mb-3">${presets}</div>

                <div class="d-flex flex-column gap-2" id="calc-results-container">
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-exchange me-1 text-primary" aria-hidden="true"></i>Bolívares (VES BCV)</span>
                        <strong class="fs-6 text-primary font-monospace" id="res-ves">Bs. ${formatMoney(100 * usdVal)}</strong>
                    </div>
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-dollar me-1 text-success" aria-hidden="true"></i>Dólares (USD BCV)</span>
                        <strong class="fs-6 text-success font-monospace" id="res-usd">$ 100,00</strong>
                    </div>
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-euro me-1 text-info" aria-hidden="true"></i>Euros (EUR BCV)</span>
                        <strong class="fs-6 text-main font-monospace" id="res-eur">€ ${formatMoney((100 * usdVal) / (eurVal || 1))}</strong>
                    </div>
                    <div class="audit-log-card">
                        <span class="small text-muted fw-semibold"><i class="bi bi-currency-bitcoin me-1 text-warning" aria-hidden="true"></i>USDT Binance P2P</span>
                        <strong class="fs-6 text-warning font-monospace" id="res-usdt">₮ ${formatMoney((100 * usdVal) / (usdtAvg || 1))}</strong>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export default renderRateCalculatorTab;
