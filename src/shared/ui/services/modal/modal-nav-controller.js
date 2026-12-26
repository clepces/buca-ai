/**
 * @fileoverview modal-nav-controller - Controla nav-left, nav-right, nav-top y vistas con preserveState.
 * @module shared/ui/services/modal/modal-nav-controller
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { $mount, $on } from '@/shared/utils/dom.js';
import { renderCarouselCard, renderCollapsedQuickIcon, bindCarouselInteractions } from './modal-nav-carousel.js';
import { renderNavAvatar, bindNavAvatarFallback } from './modal-nav-avatar.js';
import { bindHorizontalNavScroll } from './modal-nav-scroll.js';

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
        const navItems = Array.isArray(body.nav) ? [...body.nav] : [...views];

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
        const autoCollapse = !isTop && typeof window !== 'undefined' && window.innerWidth <= 768;
        navEl.dataset.navPosition = pos;
        navEl.dataset.navCollapsed = autoCollapse ? 'true' : 'false';
        if (body.navWidth) navEl.style.setProperty('--ui-modal-nav-width', String(body.navWidth));
        else navEl.style.removeProperty('--ui-modal-nav-width');
        navEl.hidden = false;

        const navTitle = body.navTitle ? `<span class="ui-modal__nav-title">${escapeHTML(body.navTitle)}</span>` : '';
        const toggleBtn = !isTop ? `
            <div class="ui-modal__nav-top">
                ${navTitle}
                <button type="button" class="ui-modal__nav-toggle" data-modal-nav-toggle="true" data-tooltip="Colapsar menú (Ctrl+B)" aria-label="Colapsar navegación">
                    <i class="bi bi-layout-sidebar" aria-hidden="true"></i>
                </button>
            </div>
        ` : '';

        const navCards = Array.isArray(body.navCards) ? body.navCards : [];
        const quickItems = navCards.map((c, idx) => ({
            id: c.id || String(idx),
            icon: c.icon || 'bi-stars',
            label: c.title || c.badge || 'Destacado',
            tooltip: c.title || c.badge || 'Destacado',
            targetView: c.targetView || null
        }));
        const navCarouselHtml = !isTop && navCards.length > 0
            ? `<div class="ui-modal__nav-carousel" data-nav-carousel="true" tabindex="0" aria-label="Novedades y documentación">${renderCarouselCard(navCards, 0)}</div><div class="ui-modal__nav-collapsed-quick" data-nav-collapsed-quick="true">${renderCollapsedQuickIcon(quickItems, 0)}</div><span class="ui-modal__nav-hdivider" role="separator"></span>`
            : (isTop && navCards.length > 0
                ? `<button type="button" class="ui-modal__nav-item ui-modal__nav-item--promo" ${navCards[0].targetView ? `data-modal-view-id="${escapeHTML(navCards[0].targetView)}"` : `data-nav-card-action="${escapeHTML(navCards[0].id || '0')}"`}><i class="bi ${escapeHTML(navCards[0].icon || 'bi-stars')} ui-modal__nav-icon" aria-hidden="true"></i><span class="ui-modal__nav-label">${escapeHTML(navCards[0].title || '')}</span>${navCards[0].badge ? `<span class="badge badge--primary">${escapeHTML(String(navCards[0].badge))}</span>` : ''}</button><span class="ui-modal__nav-divider" aria-hidden="true"></span>`
                : '');
        const navHeaderHtml = body.navHeaderHtml
            ? `<div class="ui-modal__nav-header">${body.navHeaderHtml}</div>`
            : '';
        const navAvatarHtml = body.navAvatar
            ? `${renderNavAvatar(body.navAvatar)}${isTop ? '<span class="ui-modal__nav-divider" aria-hidden="true"></span>' : '<span class="ui-modal__nav-hdivider" role="separator"></span>'}`
            : '';
        const navSectionLabel = !isTop && body.navSectionLabel ? `<div class="ui-modal__nav-section">${escapeHTML(body.navSectionLabel)}</div>` : '';

        const quickButtons = [];
        if (body.whatsNew) {
            quickButtons.push(renderButton({
                variant: 'ghost',
                size: 'xs',
                iconLeft: 'bi-megaphone-fill',
                label: isTop ? '' : (body.whatsNew.label || 'Novedades'),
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
        if (body.docs) {
            quickButtons.push(renderButton({
                variant: 'ghost',
                size: 'xs',
                iconLeft: 'bi-book',
                label: isTop ? '' : (body.docs.shortLabel || body.docs.label || 'Ayuda'),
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
            ? `<div class="ui-modal__nav-quick-group ${isTop ? '' : 'ui-modal__nav-quick-group--side'}">${quickButtons.join('')}</div>${isTop ? '<span class="ui-modal__nav-divider" aria-hidden="true"></span>' : '<span class="ui-modal__nav-hdivider" role="separator"></span>'}`
            : '';

        const itemsHtml = navItems.map((item) => `
            ${!isTop && item.dividerBefore ? '<span class="ui-modal__nav-hdivider" role="separator"></span>' : ''}
            <button
                type="button"
                class="ui-modal__nav-item"
                role="${isTop ? 'tab' : 'button'}"
                data-modal-view-id="${escapeHTML(item.id)}"
                data-tooltip="${escapeHTML(item.label || item.id)}"
                aria-selected="false"
                ${item.disabled ? 'disabled' : ''}
            >
                ${item.icon ? `<i class="bi ${escapeHTML(item.icon)} ui-modal__nav-icon" aria-hidden="true"></i>` : ''}
                <span class="ui-modal__nav-label">${escapeHTML(item.label || item.id)}</span>
                ${item.badge ? `<span class="badge badge--primary">${escapeHTML(String(item.badge))}</span>` : ''}
            </button>
        `).join('');

        $mount(navEl, `${!isTop ? `${toggleBtn}<span class="ui-modal__nav-hdivider" role="separator"></span>` : ''}${navAvatarHtml}${navCarouselHtml}${navHeaderHtml}${quickStripHtml}${navSectionLabel}<div class="ui-modal__nav-list" role="${isTop ? 'tablist' : 'navigation'}">${itemsHtml}</div>`);

        if (body.navAvatar) bindNavAvatarFallback(navEl, signal);

        if (!isTop && (navCards.length > 0 || quickItems.length > 0)) {
            bindCarouselInteractions({ navEl, cards: navCards, quickItems, signal, autoplay: body.navCarouselMode || 'auto' });
        }

        bindHorizontalNavScroll(navEl, signal);

        $on(document, 'keydown', (e) => {
            if (e.defaultPrevented || !navEl.isConnected || navEl.hidden) return;
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
            if (!isTop && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                e.preventDefault();
                navEl.dataset.navCollapsed = navEl.dataset.navCollapsed === 'true' ? 'false' : 'true';
                return;
            }
            if (body.enableNumericShortcuts !== false && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) {
                const targetItem = navItems[Number(e.key) - 1];
                if (targetItem && !targetItem.disabled) {
                    e.preventDefault();
                    this.setView(targetItem.id, signal);
                }
            }
        }, { signal });

        $on(navEl, 'click', (e) => {
            if (navEl.dataset.dragging === 'true') return;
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

        const buildViewHtml = (v) => {
            const rawHtml = typeof v.render === 'function' ? v.render() : (v.html || '');
            const h = v.header;
            if (!h || (!h.title && !h.description && !h.actionsHtml)) return rawHtml;
            const titleHtml = h.title ? `<h4 class="ui-modal__view-title">${escapeHTML(h.title)}</h4>` : '';
            const descHtml = h.description ? `<p class="ui-modal__view-desc">${escapeHTML(h.description)}</p>` : '';
            const actionsHtml = h.actionsHtml ? `<div class="ui-modal__view-actions">${h.actionsHtml}</div>` : '';
            return `
                <div class="ui-modal__view-header">
                    <div class="ui-modal__view-header-meta">${titleHtml}${descHtml}</div>
                    ${actionsHtml}
                </div>
                ${rawHtml}
            `;
        };

        if (this._preserveState) {
            this._viewNodes.forEach((panel, id) => {
                if (!panel.isConnected) {
                    this._viewNodes.delete(id);
                    return;
                }
                const isTarget = id === viewId;
                panel.hidden = !isTarget;
                if (isTarget) panel.removeAttribute('inert');
                else panel.setAttribute('inert', '');
            });

            if (!this._viewNodes.has(viewId)) {
                const panel = document.createElement('div');
                panel.className = 'ui-modal__view-panel';
                panel.dataset.viewId = viewId;
                $mount(panel, buildViewHtml(view));
                contentEl.appendChild(panel);
                this._viewNodes.set(viewId, panel);
                if (typeof view.onEnter === 'function') view.onEnter({ panel, signal });
            }
        } else {
            $mount(contentEl, buildViewHtml(view));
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
