/**
 * @fileoverview rate-calculator-tab - Conversor multidivisa 2x2 con guía, copia rápida y Calculadora Flotante.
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
        placeholder: 'Ej. 100.00',
        hint: 'Ingresa cualquier valor para calcular equivalencias en vivo.',
        className: 'mb-0'
    });
    const currencyField = renderField({
        id: 'calc-currency-select',
        type: 'select',
        label: 'Moneda Origen',
        value: 'USD',
        options: [
            { value: 'USD', label: 'USD ($) — Dólar BCV' },
            { value: 'VES', label: 'VES (Bs.) — Bolívar' },
            { value: 'EUR', label: 'EUR (€) — Euro BCV' },
            { value: 'USDT', label: 'USDT (₮) — Binance P2P' }
        ],
        hint: 'Base de conversión activa.',
        className: 'mb-0'
    });

    const floatSizeSelect = renderField({
        id: 'floating-calc-size-select',
        type: 'select',
        label: 'Tamaño en Pantalla',
        value: floatingSize,
        options: [
            { value: 'compact', label: 'Pequeña (S)' },
            { value: 'medium', label: 'Mediana (M)' },
            { value: 'large', label: 'Grande (L)' }
        ],
        className: 'mb-0'
    });

    const floatActionBtn = renderButton({
        id: 'btn-toggle-floating-calc',
        variant: floatingOpen ? 'danger' : 'primary',
        size: 'sm',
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
        attrs: { 'data-val': String(v), 'data-tooltip': `Cargar ${v}` }
    })).join('');

    const cards = [
        { id: 'res-ves', icon: 'bi-currency-exchange', tone: 'text-primary', label: 'Bolívares (VES BCV)', val: `Bs. ${formatMoney(100 * usdVal)}` },
        { id: 'res-usd', icon: 'bi-currency-dollar', tone: 'text-success', label: 'Dólares (USD BCV)', val: '$ 100,00' },
        { id: 'res-eur', icon: 'bi-currency-euro', tone: 'text-info', label: 'Euros (EUR BCV)', val: `€ ${formatMoney(eurVal > 0 ? (100 * usdVal) / eurVal : 0)}` },
        { id: 'res-usdt', icon: 'bi-currency-bitcoin', tone: 'text-warning', label: 'USDT Binance P2P', val: `₮ ${formatMoney(usdtAvg > 0 ? (100 * usdVal) / usdtAvg : 0)}` }
    ];

    return `
        <div class="d-flex flex-column gap-3">
            <div class="alert alert-info d-flex align-items-start gap-2 mb-0 py-2 px-3 rounded-3" role="note">
                <i class="bi bi-lightbulb-fill mt-1 flex-shrink-0" aria-hidden="true"></i>
                <div class="x-small">
                    <strong>Uso rápido:</strong> Selecciona la moneda de origen, escribe un monto o usa los atajos. Puedes abrir la <strong>Calculadora Flotante (F)</strong> para seguir cobrando en POS o editando Inventario sin cerrar cuentas.
                </div>
            </div>

            <div class="rate-card-surface">
                <div class="row g-2 align-items-end mb-3 pb-3 border-bottom">
                    <div class="col-12 col-md-5">
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi bi-window-stack text-primary fs-5" aria-hidden="true"></i>
                            <div>
                                <div class="d-flex align-items-center gap-2">
                                    <h3 class="h6 mb-0 fw-bold text-main">Calculadora Flotante</h3>
                                    <span class="badge ${floatingOpen ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary'} border rounded-pill x-small">${floatingOpen ? 'ABIERTA' : 'CERRADA'}</span>
                                </div>
                                <span class="x-small text-muted">Widget arrastrable sobre toda la app</span>
                            </div>
                        </div>
                    </div>
                    <div class="col-7 col-md-4">${floatSizeSelect}</div>
                    <div class="col-5 col-md-3 d-flex justify-content-end">${floatActionBtn}</div>
                </div>

                <div class="row g-3 mb-3">
                    <div class="col-12 col-sm-7">${amountField}</div>
                    <div class="col-12 col-sm-5">${currencyField}</div>
                </div>

                <div class="d-flex align-items-center gap-2 flex-wrap mb-3">
                    <span class="x-small text-muted fw-semibold">Montos rápidos:</span>
                    ${presets}
                </div>

                <div class="rate-calc-grid-2" id="calc-results-container">
                    ${cards.map((c) => `
                        <div class="audit-log-card">
                            <div class="d-flex align-items-center gap-2 min-w-0">
                                <i class="bi ${c.icon} ${c.tone} fs-5 flex-shrink-0" aria-hidden="true"></i>
                                <span class="small text-muted fw-semibold text-truncate">${c.label}</span>
                            </div>
                            <div class="d-flex align-items-center gap-2 flex-shrink-0">
                                <strong class="fs-6 ${c.tone} font-monospace" id="${c.id}">${c.val}</strong>
                                ${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-clipboard', ariaLabel: `Copiar ${c.label}`, className: 'p-1', attrs: { 'data-copy-target': c.id, 'data-tooltip': 'Copiar monto' } })}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

export default renderRateCalculatorTab;
