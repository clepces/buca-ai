/**
 * @fileoverview modal-nav-controller - Controla nav-left, nav-right, nav-top y vistas con preserveState.
 * @module shared/ui/services/modal/modal-nav-controller
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { $mount, $on } from '@/shared/utils/dom.js';

function renderCarouselCard(cards, idx) {
    const card = cards[idx] || cards[0];
    if (!card) return '';
    const tone = escapeHTML(card.badgeTone || 'primary');
    const prevBtn = cards.length > 1 ? renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-left', ariaLabel: 'Tarjeta anterior', className: 'p-1', attrs: { 'data-nav-carousel-dir': '-1', 'data-tooltip': 'Anterior' } }) : '';
    const nextBtn = cards.length > 1 ? renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-right', ariaLabel: 'Siguiente tarjeta', className: 'p-1', attrs: { 'data-nav-carousel-dir': '1', 'data-tooltip': 'Siguiente' } }) : '';
    const ctaBtn = renderButton({
        variant: 'outline',
        size: 'xs',
        label: card.actionLabel || 'Ver más',
        className: 'w-100 mt-1',
        attrs: card.targetView ? { 'data-modal-view-id': card.targetView } : { 'data-nav-card-action': card.id || '0' }
    });
    return `
        <div class="ui-modal__nav-carousel-top">
            <span class="badge bg-${tone}-subtle text-${tone} border border-${tone}-subtle rounded-pill x-small">${escapeHTML(card.badge || 'INFO')}</span>
            <div class="ui-modal__nav-carousel-arrows">${prevBtn}${nextBtn}</div>
        </div>
        <div class="fw-bold x-small text-main lh-sm">${escapeHTML(card.title || '')}</div>
        <p class="x-small text-muted mb-0 lh-sm">${escapeHTML(card.desc || '')}</p>
        ${ctaBtn}
    `;
}

export class ModalNavController {
    constructor(renderer) {
        this._renderer = renderer;
        this._views = [];
        this._activeViewId = null;
        this._onViewChange = null;
        this._preserveState = true;
        this._viewNodes = new Map();
    }

    /**
     * Monta la navegación y las vistas declarativas si layout !== 'plain'.
     * @param {Object} params
     * @param {string} params.layout
     * @param {Object} params.body
     * @param {AbortSignal} params.signal
     * @param {Function} [params.onViewChange]
     */
    setup({ layout, body = {}, signal, onViewChange = null }) {
        this.reset();
        const navEl = this._renderer.el('nav');
        const contentEl = this._renderer.el('content');
        if (!navEl || !contentEl) return;

        const views = Array.isArray(body.views) ? [...body.views] : [];
        const navItems = Array.isArray(body.nav) ? body.nav : views;

        if (views.length === 0 && (layout === 'plain' || navItems.length === 0)) {
            navEl.hidden = true;
            navEl.replaceChildren();
            return;
        }
        if (layout === 'plain' || navItems.length === 0) {
            navEl.hidden = true;
            navEl.replaceChildren();
            return;
        }

        if (body.whatsNew && !views.some((v) => v.id === 'whats-new')) {
            views.push({
                id: 'whats-new',
                label: body.whatsNew.label || 'Novedades',
                icon: 'bi-megaphone-fill',
                render: body.whatsNew.render,
                onEnter: body.whatsNew.onEnter
            });
        }
        if (body.docs && !views.some((v) => v.id === 'docs')) {
            views.push({
                id: 'docs',
                label: body.docs.label || 'Documentación',
                icon: 'bi-book',
                render: body.docs.render,
                onEnter: body.docs.onEnter
            });
        }

        this._views = views;
        this._onViewChange = onViewChange;
        this._preserveState = body.preserveState !== false;

        const isTop = layout === 'nav-top';
        const pos = isTop ? 'top' : (layout === 'nav-right' ? 'right' : 'left');
        navEl.dataset.navPosition = pos;
        navEl.dataset.navCollapsed = 'false';
        navEl.hidden = false;

        const navTitle = body.navTitle ? `<span class="ui-modal__nav-title">${escapeHTML(body.navTitle)}</span>` : '';
        const toggleBtn = !isTop ? `
            <div class="ui-modal__nav-top">
                ${navTitle}
                <button type="button" class="ui-modal__nav-toggle" data-modal-nav-toggle="true" data-tooltip="Colapsar menú" aria-label="Colapsar navegación">
                    <i class="bi bi-layout-sidebar" aria-hidden="true"></i>
                </button>
            </div>
        ` : '';

        const navCards = !isTop && Array.isArray(body.navCards) ? body.navCards : [];
        let cardIdx = 0;

        const collapsedQuickBtns = [];
        if (!isTop && body.whatsNew) {
            collapsedQuickBtns.push(renderButton({
                variant: 'ghost', size: 'sm', iconLeft: 'bi-megaphone-fill',
                className: 'ui-modal__nav-collapsed-promo text-primary',
                ariaLabel: body.whatsNew.label || 'Novedades',
                attrs: { 'data-modal-view-id': 'whats-new', 'data-tooltip': body.whatsNew.tooltip || 'Ver novedades' }
            }));
        } else if (!isTop && body.navHeaderHtml) {
            collapsedQuickBtns.push(renderButton({
                variant: 'ghost', size: 'sm', iconLeft: 'bi-megaphone-fill',
                className: 'ui-modal__nav-collapsed-promo text-primary',
                ariaLabel: 'Ver novedades',
                attrs: { 'data-modal-nav-promo': 'true', 'data-tooltip': 'Ver novedades' }
            }));
        }
        if (!isTop && body.docs) {
            collapsedQuickBtns.push(renderButton({
                variant: 'ghost', size: 'sm', iconLeft: 'bi-book',
                className: 'ui-modal__nav-collapsed-promo',
                ariaLabel: body.docs.label || 'Documentación',
                attrs: { 'data-modal-view-id': 'docs', 'data-tooltip': body.docs.tooltip || 'Documentación' }
            }));
        }

        const collapsedStrip = collapsedQuickBtns.length > 0
            ? `<div class="ui-modal__nav-collapsed-quick">${collapsedQuickBtns.join('')}</div>`
            : '';
        const navCarouselHtml = navCards.length > 0
            ? `<div class="ui-modal__nav-carousel" data-nav-carousel="true">${renderCarouselCard(navCards, 0)}</div>`
            : '';
        const navHeaderHtml = body.navHeaderHtml
            ? `<div class="ui-modal__nav-header">${body.navHeaderHtml}</div>`
            : '';
        const navSectionLabel = body.navSectionLabel ? `<div class="ui-modal__nav-section">${escapeHTML(body.navSectionLabel)}</div>` : '';

        const quickButtons = [];
        if (isTop && body.whatsNew) {
            quickButtons.push(renderButton({
                variant: 'ghost',
                size: 'xs',
                iconLeft: 'bi-megaphone-fill',
                className: 'ui-modal__nav-quick text-primary',
                ariaLabel: body.whatsNew.label || 'Novedades',
                attrs: {
                    'data-modal-view-id': 'whats-new',
                    'data-tooltip': body.whatsNew.tooltip || 'Novedades de este módulo',
                    role: 'tab',
                    'aria-selected': 'false'
                }
            }));
        }
        if (isTop && body.docs) {
            quickButtons.push(renderButton({
                variant: 'ghost',
                size: 'xs',
                iconLeft: 'bi-book',
                className: 'ui-modal__nav-quick',
                ariaLabel: body.docs.label || 'Documentación',
                attrs: {
                    'data-modal-view-id': 'docs',
                    'data-tooltip': body.docs.tooltip || 'Documentación del módulo',
                    role: 'tab',
                    'aria-selected': 'false'
                }
            }));
        }
        const quickStripHtml = quickButtons.length > 0
            ? `<div class="ui-modal__nav-quick-group">${quickButtons.join('')}</div><span class="ui-modal__nav-divider" aria-hidden="true"></span>`
            : '';

        const itemsHtml = navItems.map((item) => `
            <button
                type="button"
                class="ui-modal__nav-item"
                role="${isTop ? 'tab' : 'button'}"
                data-modal-view-id="${escapeHTML(item.id)}"
                aria-selected="false"
                ${item.disabled ? 'disabled' : ''}
            >
                ${item.icon ? `<i class="bi ${escapeHTML(item.icon)} ui-modal__nav-icon" aria-hidden="true"></i>` : ''}
                <span class="ui-modal__nav-label">${escapeHTML(item.label || item.id)}</span>
                ${item.badge ? `<span class="badge badge--primary">${escapeHTML(String(item.badge))}</span>` : ''}
            </button>
        `).join('');

        $mount(navEl, `${toggleBtn}${navCarouselHtml}${navHeaderHtml}${collapsedStrip}${navSectionLabel}${quickStripHtml}<div class="ui-modal__nav-list" role="${isTop ? 'tablist' : 'navigation'}">${itemsHtml}</div>`);

        if (navCards.length > 1) {
            const carouselTimer = setInterval(() => {
                cardIdx = (cardIdx + 1) % navCards.length;
                const box = navEl.querySelector('[data-nav-carousel]');
                if (box) $mount(box, renderCarouselCard(navCards, cardIdx));
            }, 6000);
            signal?.addEventListener('abort', () => clearInterval(carouselTimer), { once: true });
        }

        $on(navEl, 'click', (e) => {
            const dirBtn = e.target.closest('[data-nav-carousel-dir]');
            if (dirBtn && navCards.length > 1) {
                const step = Number(dirBtn.dataset.navCarouselDir) || 1;
                cardIdx = (cardIdx + step + navCards.length) % navCards.length;
                const box = navEl.querySelector('[data-nav-carousel]');
                if (box) $mount(box, renderCarouselCard(navCards, cardIdx));
                return;
            }
            const toggle = e.target.closest('[data-modal-nav-toggle]');
            if (toggle) {
                const collapsed = navEl.dataset.navCollapsed === 'true';
                navEl.dataset.navCollapsed = collapsed ? 'false' : 'true';
                return;
            }
            if (e.target.closest('[data-modal-nav-promo]')) {
                navEl.dataset.navCollapsed = 'false';
                return;
            }
            const btn = e.target.closest('[data-modal-view-id]');
            if (btn && !btn.disabled) {
                this.setView(btn.dataset.modalViewId, signal);
            }
        }, { signal });

        if (this._views.length > 0) {
            const initialId = body.activeView || this._views[0].id;
            this.setView(initialId, signal);
        }
    }

    setView(viewId, signal) {
        const view = this._views.find((v) => v.id === viewId);
        const navEl = this._renderer.el('nav');
        const contentEl = this._renderer.el('content');
        if (!view || !contentEl) return;

        this._activeViewId = viewId;

        if (navEl) {
            navEl.querySelectorAll('[data-modal-view-id]').forEach((btn) => {
                const active = btn.dataset.modalViewId === viewId;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-selected', active ? 'true' : 'false');
            });
        }

        if (this._preserveState) {
            this._viewNodes.forEach((panel, id) => {
                const isTarget = id === viewId;
                panel.hidden = !isTarget;
                if (isTarget) panel.removeAttribute('inert');
                else panel.setAttribute('inert', '');
            });

            if (!this._viewNodes.has(viewId)) {
                const panel = document.createElement('div');
                panel.className = 'ui-modal__view-panel';
                panel.dataset.viewId = viewId;
                const html = typeof view.render === 'function' ? view.render() : (view.html || '');
                $mount(panel, html);
                contentEl.appendChild(panel);
                this._viewNodes.set(viewId, panel);
                if (typeof view.onEnter === 'function') view.onEnter({ panel, signal });
            }
        } else {
            const html = typeof view.render === 'function' ? view.render() : (view.html || '');
            $mount(contentEl, html);
            if (typeof view.onEnter === 'function') view.onEnter({ panel: contentEl, signal });
        }

        if (view.footer) {
            this._renderer.renderFooter(view.footer);
        }
        if (typeof this._onViewChange === 'function') {
            this._onViewChange({ viewId, signal });
        }
    }

    reset() {
        this._views = [];
        this._activeViewId = null;
        this._onViewChange = null;
        this._viewNodes.clear();
    }
}

export default ModalNavController;
