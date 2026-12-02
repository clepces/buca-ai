/**
 * @fileoverview floating-calculator - Calculadora multidivisa flotante en 3 tamaños (compact, medium, large).
 * @module modules/finance/components/rate-modal/floating-calculator
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';

const FMT = (n) => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const FloatingCalculator = {
    _el: null,
    _abort: null,
    _size: 'medium',
    _rates: { usd: 1, eur: 1, usdt: 1 },

    open({ usd = 1, eur = 1, usdt = 1, size = 'medium' } = {}) {
        this._rates = {
            usd: Number(usd) || 1,
            eur: Number(eur) || Number(usd) || 1,
            usdt: Number(usdt) || Number(usd) || 1
        };
        this._size = ['compact', 'medium', 'large'].includes(size) ? size : 'medium';
        this.close();

        const el = document.createElement('aside');
        el.id = 'buca-floating-calc';
        el.className = 'buca-floating-calc';
        el.dataset.calcSize = this._size;
        el.setAttribute('aria-label', 'Calculadora Flotante Multidivisa');
        document.body.appendChild(el);
        this._el = el;
        this._abort = new AbortController();
        this._render();
        this._bind(this._abort.signal);
    },

    close() {
        this._abort?.abort();
        this._abort = null;
        this._el?.remove();
        this._el = null;
    },

    _render() {
        if (!this._el) return;
        const sizeBtns = [
            { id: 'compact', label: 'S' },
            { id: 'medium', label: 'M' },
            { id: 'large', label: 'L' }
        ].map((s) => renderButton({
            variant: this._size === s.id ? 'primary' : 'ghost',
            size: 'xs',
            label: s.label,
            attrs: { 'data-fcalc-size': s.id, 'data-tooltip': `Tamaño ${s.id}` }
        })).join('');

        const closeBtn = renderButton({
            id: 'fcalc-close',
            variant: 'ghost',
            size: 'xs',
            iconLeft: 'bi-x-lg',
            ariaLabel: 'Cerrar calculadora'
        });

        const amountField = renderField({
            id: 'fcalc-amount',
            type: 'number',
            value: '100',
            placeholder: 'Monto',
            className: 'mb-0'
        });
        const currField = renderField({
            id: 'fcalc-curr',
            type: 'select',
            value: 'USD',
            options: [
                { value: 'USD', label: 'USD ($)' },
                { value: 'VES', label: 'VES (Bs.)' },
                { value: 'EUR', label: 'EUR (€)' },
                { value: 'USDT', label: 'USDT (₮)' }
            ],
            className: 'mb-0'
        });

        $mount(this._el, `
            <div class="buca-floating-calc__header" data-fcalc-drag="true">
                <div class="d-flex align-items-center gap-1">
                    <i class="bi bi-calculator text-primary" aria-hidden="true"></i>
                    <strong class="x-small text-main">Calc. Rápida</strong>
                </div>
                <div class="d-flex align-items-center gap-1">${sizeBtns}${closeBtn}</div>
            </div>
            <div class="d-grid gap-2">${amountField}${currField}</div>
            <div class="d-flex flex-column gap-1" id="fcalc-rows"></div>
        `);
        this._recalc();
    },

    _recalc() {
        const rowsEl = $id('fcalc-rows');
        if (!rowsEl) return;
        const val = parseFloat($id('fcalc-amount')?.value) || 0;
        const curr = $id('fcalc-curr')?.value || 'USD';
        const { usd, eur, usdt } = this._rates;
        const ves = curr === 'VES' ? val : (curr === 'EUR' ? val * eur : (curr === 'USDT' ? val * usdt : val * usd));

        const rows = [
            { label: 'VES (BCV)', val: `Bs. ${FMT(ves)}` },
            { label: 'USD ($)', val: `$ ${FMT(ves / usd)}` },
            ...(this._size !== 'compact' ? [
                { label: 'EUR (€)', val: `€ ${FMT(ves / eur)}` },
                { label: 'USDT (₮)', val: `₮ ${FMT(ves / usdt)}` }
            ] : [])
        ];
        $mount(rowsEl, rows.map((r) => `<div class="buca-floating-calc__row x-small"><span class="text-muted">${r.label}</span><strong class="font-monospace text-main">${r.val}</strong></div>`).join(''));
    },

    _bind(signal) {
        $on(this._el, 'input', () => this._recalc(), { signal });
        $on(this._el, 'change', () => this._recalc(), { signal });
        $on(this._el, 'click', (e) => {
            if (e.target.closest('#fcalc-close')) { this.close(); return; }
            const sz = e.target.closest('[data-fcalc-size]');
            if (sz && this._el) {
                this._size = sz.dataset.fcalcSize;
                this._el.dataset.calcSize = this._size;
                this._render();
            }
        }, { signal });
    }
};

export default FloatingCalculator;
