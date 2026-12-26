/**
 * @fileoverview counter-animator - Animación numérica global ligera y escalable (respeta L0 y reduced-motion).
 * @module shared/utils/counter-animator
 */

function shouldSkipAnimation() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    const root = document.documentElement;
    const perf = root?.getAttribute('bne-perf') || root?.getAttribute('data-buca-perf');
    return perf === 'L0';
}

function parseNumericDisplay(text) {
    const str = String(text || '').trim();
    const match = str.match(/^([^\d-]*)(-?[\d.,]+)(.*)$/);
    if (!match) return null;
    const rawNum = match[2];
    const hasCommaDecimal = /,\d{1,4}$/.test(rawNum);
    const normalized = hasCommaDecimal
        ? rawNum.replace(/\./g, '').replace(',', '.')
        : rawNum.replace(/,/g, '');
    const value = parseFloat(normalized);
    if (!Number.isFinite(value)) return null;
    const decMatch = normalized.split('.')[1];
    return {
        prefix: match[1],
        suffix: match[3],
        value,
        decimals: decMatch ? decMatch.length : 0,
        locale: hasCommaDecimal ? 'es-VE' : 'en-US'
    };
}

/**
 * Anima suavemente el texto numérico de un elemento desde su valor previo al nuevo.
 * @param {HTMLElement} el
 * @param {string} nextText
 * @param {Object} [opts]
 * @param {number} [opts.fromValue]
 * @param {number} [opts.duration=360]
 */
export function animateCounterText(el, nextText, { fromValue = null, duration = 360 } = {}) {
    if (!el) return;
    const target = parseNumericDisplay(nextText);
    if (!target || shouldSkipAnimation()) {
        el.textContent = nextText;
        return;
    }
    const prevParsed = fromValue !== null ? { value: Number(fromValue) } : parseNumericDisplay(el.dataset.prevCounter || el.textContent);
    const startVal = prevParsed && Number.isFinite(prevParsed.value) ? prevParsed.value : target.value * 0.96;
    el.dataset.prevCounter = String(target.value);
    if (Math.abs(target.value - startVal) < 0.0001) {
        el.textContent = nextText;
        return;
    }

    const t0 = performance.now();
    const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const current = startVal + (target.value - startVal) * eased;
        const formatted = current.toLocaleString(target.locale, {
            minimumFractionDigits: target.decimals,
            maximumFractionDigits: target.decimals
        });
        el.textContent = `${target.prefix}${formatted}${target.suffix}`;
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = nextText;
    };
    requestAnimationFrame(tick);
}

export default { animateCounterText };
