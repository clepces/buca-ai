/**
 * @fileoverview modal-nav-scroll - Desplazamiento horizontal con flechas dinámicas, drag y Tab para ModalNavController.
 * @module shared/ui/services/modal/modal-nav-scroll
 */
import { $mount, $on } from '@/shared/utils/dom.js';

/**
 * Habilita flechas contextuales (solo si hay overflow), arrastre con cursor y auto-scroll con Tab.
 * @param {HTMLElement} navEl
 * @param {AbortSignal} signal
 */
export function bindHorizontalNavScroll(navEl, signal) {
    if (!navEl) return;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'ui-modal__nav-scroll-btn ui-modal__nav-scroll-btn--prev';
    prevBtn.setAttribute('aria-label', 'Desplazar navegación a la izquierda');
    $mount(prevBtn, '<i class="bi bi-chevron-left" aria-hidden="true"></i>');
    prevBtn.hidden = true;

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'ui-modal__nav-scroll-btn ui-modal__nav-scroll-btn--next';
    nextBtn.setAttribute('aria-label', 'Desplazar navegación a la derecha');
    $mount(nextBtn, '<i class="bi bi-chevron-right" aria-hidden="true"></i>');
    nextBtn.hidden = true;

    navEl.prepend(prevBtn);
    navEl.append(nextBtn);

    const updateArrows = () => {
        const isHorizontal = navEl.dataset.navPosition === 'top' || getComputedStyle(navEl).flexDirection === 'row';
        if (!isHorizontal) {
            prevBtn.hidden = true;
            nextBtn.hidden = true;
            return;
        }
        const maxScroll = navEl.scrollWidth - navEl.clientWidth;
        if (maxScroll <= 4) {
            prevBtn.hidden = true;
            nextBtn.hidden = true;
            return;
        }
        prevBtn.hidden = navEl.scrollLeft <= 4;
        nextBtn.hidden = navEl.scrollLeft >= maxScroll - 4;
    };

    $on(prevBtn, 'click', (e) => {
        e.stopPropagation();
        navEl.scrollBy({ left: -160, behavior: 'smooth' });
    }, { signal });

    $on(nextBtn, 'click', (e) => {
        e.stopPropagation();
        navEl.scrollBy({ left: 160, behavior: 'smooth' });
    }, { signal });

    $on(navEl, 'scroll', updateArrows, { signal, passive: true });
    $on(navEl, 'focusin', (e) => {
        const item = e.target.closest('[data-modal-view-id]');
        if (item) item.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, { signal });

    let dragging = false;
    let startX = 0;
    let startScroll = 0;

    $on(navEl, 'pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.ui-modal__nav-scroll-btn')) return;
        const isHorizontal = navEl.dataset.navPosition === 'top' || getComputedStyle(navEl).flexDirection === 'row';
        if (!isHorizontal || navEl.scrollWidth <= navEl.clientWidth) return;
        dragging = true;
        startX = e.clientX;
        startScroll = navEl.scrollLeft;
    }, { signal });

    $on(window, 'pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 4) {
            navEl.dataset.dragging = 'true';
            navEl.scrollLeft = startScroll - dx;
        }
    }, { signal });

    $on(window, 'pointerup', () => {
        if (!dragging) return;
        dragging = false;
        setTimeout(() => { delete navEl.dataset.dragging; }, 40);
    }, { signal });

    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => requestAnimationFrame(updateArrows));
        ro.observe(navEl);
        signal?.addEventListener('abort', () => ro.disconnect(), { once: true });
    }
    requestAnimationFrame(updateArrows);
}

export default { bindHorizontalNavScroll };
