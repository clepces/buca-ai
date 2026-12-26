/**
 * @fileoverview modal-nav-carousel - Carrusel de tarjetas y acceso rápido rotativo para ModalNavController.
 * @module shared/ui/services/modal/modal-nav-carousel
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { $mount, $on } from '@/shared/utils/dom.js';

export function renderCarouselCard(cards, idx) {
    const card = cards[idx] || cards[0];
    if (!card) return '';
    const tone = escapeHTML(card.badgeTone || 'primary');
    const iconHtml = card.icon ? `<i class="bi ${escapeHTML(card.icon)} text-${tone}" aria-hidden="true"></i>` : '';
    const arrowsHtml = cards.length > 1
        ? `<div class="ui-modal__nav-carousel-arrows">${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-left', ariaLabel: 'Tarjeta anterior', className: 'p-1', attrs: { 'data-nav-carousel-dir': '-1', 'data-tooltip': 'Anterior' } })}${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-right', ariaLabel: 'Siguiente tarjeta', className: 'p-1', attrs: { 'data-nav-carousel-dir': '1', 'data-tooltip': 'Siguiente' } })}</div>`
        : '';
    const ctaBtn = renderButton({
        variant: 'outline',
        size: 'xs',
        label: card.actionLabel || 'Ver más',
        className: 'w-100 mt-1',
        attrs: card.targetView ? { 'data-modal-view-id': card.targetView } : { 'data-nav-card-action': card.id || '0' }
    });
    return `
        <div class="ui-modal__nav-carousel-top">
            <span class="d-inline-flex align-items-center gap-1 min-w-0">${iconHtml}<span class="badge bg-${tone}-subtle text-${tone} border border-${tone}-subtle rounded-pill x-small">${escapeHTML(card.badge || 'INFO')}</span></span>
            ${arrowsHtml}
        </div>
        <div class="fw-bold x-small text-main lh-sm">${escapeHTML(card.title || '')}</div>
        ${card.desc ? `<p class="x-small text-muted mb-0 lh-sm">${escapeHTML(card.desc)}</p>` : ''}
        ${ctaBtn}
    `;
}

export function renderCollapsedQuickIcon(quickItems, idx) {
    const item = quickItems[idx] || quickItems[0];
    if (!item) return '';
    const attrs = item.targetView
        ? { 'data-modal-view-id': item.targetView, 'data-tooltip': item.tooltip || item.label || '' }
        : { 'data-nav-card-action': item.id || '0', 'data-tooltip': item.tooltip || item.label || '' };
    const upBtn = quickItems.length > 1
        ? renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-up', ariaLabel: 'Slide anterior', className: 'p-0 ui-modal__nav-collapsed-step', attrs: { 'data-nav-carousel-dir': '-1', 'data-tooltip': 'Anterior' } })
        : '';
    const downBtn = quickItems.length > 1
        ? renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-down', ariaLabel: 'Siguiente slide', className: 'p-0 ui-modal__nav-collapsed-step', attrs: { 'data-nav-carousel-dir': '1', 'data-tooltip': 'Siguiente' } })
        : '';
    const mainBtn = renderButton({
        variant: 'ghost',
        size: 'sm',
        iconLeft: item.icon || 'bi-stars',
        className: `ui-modal__nav-collapsed-promo ${item.toneClass || ''}`.trim(),
        ariaLabel: item.label || item.tooltip || 'Acceso rápido',
        attrs
    });
    return `${upBtn}${mainBtn}${downBtn}`;
}

export function bindCarouselInteractions({ navEl, cards, quickItems, signal, autoplay = 'auto' }) {
    let cardIdx = 0;
    let quickIdx = 0;
    let startX = null;

    const stepCard = (delta) => {
        if (cards.length > 1) {
            cardIdx = (cardIdx + delta + cards.length) % cards.length;
            const box = navEl.querySelector('[data-nav-carousel]');
            if (box) $mount(box, renderCarouselCard(cards, cardIdx));
        }
        if (quickItems.length > 1) {
            quickIdx = (quickIdx + delta + quickItems.length) % quickItems.length;
            const qBox = navEl.querySelector('[data-nav-collapsed-quick]');
            if (qBox) $mount(qBox, renderCollapsedQuickIcon(quickItems, quickIdx));
        }
    };

    if (autoplay !== 'manual' && autoplay !== false && (cards.length > 1 || quickItems.length > 1)) {
        const timer = setInterval(() => stepCard(1), 6000);
        signal?.addEventListener('abort', () => clearInterval(timer), { once: true });
    }

    $on(navEl, 'click', (e) => {
        const dirBtn = e.target.closest('[data-nav-carousel-dir]');
        if (dirBtn) stepCard(Number(dirBtn.dataset.navCarouselDir) || 1);
    }, { signal });

    $on(navEl, 'keydown', (e) => {
        if (!e.target.closest('[data-nav-carousel]')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepCard(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); stepCard(1); }
    }, { signal });

    $on(navEl, 'pointerdown', (e) => {
        if (e.target.closest('[data-nav-carousel]') && !e.target.closest('button')) {
            startX = e.clientX;
        }
    }, { signal });

    $on(navEl, 'pointerup', (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) >= 28) stepCard(dx < 0 ? 1 : -1);
    }, { signal });
}
