/**
 * @fileoverview RateCalculatorHelper - Conversión multidivisa segura sin división por cero ni fugas.
 * @module modules/finance/controllers/RateCalculatorHelper
 */
import { $id, $$, $on, $text, $attr } from '@/shared/utils/dom.js';

export const RateCalculatorHelper = {
    bind(financialData, currentRate, { signal } = {}) {
        const amountInput = $id('calc-amount-input');
        const currencySelect = $id('calc-currency-select');
        const presets = $$('.btn-calc-preset');

        const calculate = () => {
            if (!amountInput || !currencySelect) return;
            const amount = parseFloat(amountInput.value) || 0;
            const currency = currencySelect.value;

            const bcvUsd = Number(financialData?.bcv?.current?.usd || currentRate || 0);
            const bcvEur = Number(financialData?.bcv?.current?.eur || 0);
            const usdtAvg = Number(financialData?.usdt?.current?.average || 0);

            let inVes = 0;
            if (currency === 'VES') inVes = amount;
            else if (currency === 'USD') inVes = amount * bcvUsd;
            else if (currency === 'EUR') inVes = amount * (bcvEur || bcvUsd);
            else if (currency === 'USDT') inVes = amount * (usdtAvg || bcvUsd);

            const equivUsd = bcvUsd > 0 ? inVes / bcvUsd : 0;
            const equivEur = bcvEur > 0 ? inVes / bcvEur : 0;
            const equivUsdt = usdtAvg > 0 ? inVes / usdtAvg : 0;

            const format = (v) => Number(v || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

            $text('res-ves', `Bs. ${format(inVes)}`);
            $text('res-usd', `$ ${format(equivUsd)}`);
            $text('res-eur', `€ ${format(equivEur)}`);
            $text('res-usdt', `₮ ${format(equivUsdt)}`);
        };

        if (amountInput) $on(amountInput, 'input', calculate, { signal });
        if (currencySelect) $on(currencySelect, 'change', calculate, { signal });

        presets.forEach((btn) => {
            $on(btn, 'click', () => {
                const val = $attr(btn, 'data-val');
                if (amountInput) {
                    amountInput.value = val;
                    calculate();
                }
            }, { signal });
        });
    }
};

export default RateCalculatorHelper;
