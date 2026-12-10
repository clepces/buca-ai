/**
 * @fileoverview breadcrumb-panels - Selectores desplegables estilo Supabase para Workspace y Unidad Comercial
 * @module shared/ui/components/header/breadcrumb-panels
 */
import { sessionState } from '@/core/state/session.js';
import { eventBus } from '@/core/eventBus/index.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { $id, $$, $on, $mount } from '@/shared/utils/dom.js';

export function resolveBreadcrumbData(state = sessionState.get()) {
    const businesses = Array.isArray(state.businesses) ? state.businesses : [];
    const tenantId = state.tenantId;
    const hasBiz = Boolean(tenantId && tenantId !== 'default');
    const activeBiz = hasBiz ? businesses.find(b => String(b.id) === String(tenantId)) : null;
    const bizName = activeBiz
        ? (activeBiz.commercial_name || activeBiz.name)
        : (hasBiz ? String(tenantId).replace(/^biz_/, '') : '');
    const bizStatus = activeBiz?.status === 'paused' ? 'PAUSADA' : 'ACTIVA';
    const role = String(state.user?.platform_role || 'user').toLowerCase();
    const roleLabel = role === 'super_admin' ? 'SUPER ADMIN' : (businesses.length > 0 ? 'PROPIETARIO' : 'PERSONAL');
    return { businesses, tenantId, hasBiz, activeBiz, bizName, bizStatus, bizCount: businesses.length, roleLabel };
}

export function renderWsNavPanel(state = sessionState.get()) {
    const { bizCount } = resolveBreadcrumbData(state);
    return `
        <div id="panel-ws-nav" class="glass-panel solid-dropdown-panel p-1" data-align="left" style="min-width:240px">
            <div class="d-flex flex-column gap-0.5 p-1">
                <button type="button" class="dropdown-item rounded-2 px-2.5 py-2 d-flex align-items-center justify-content-between small" data-ws-crumb-action="overview">
                    <span><i class="bi bi-house-door me-2 text-primary"></i>Inicio del Workspace</span>
                </button>
                <button type="button" class="dropdown-item rounded-2 px-2.5 py-2 d-flex align-items-center justify-content-between small" data-ws-crumb-action="all">
                    <span><i class="bi bi-buildings me-2 text-primary"></i>Todas mis Unidades</span>
                    <span class="badge bg-primary-subtle text-primary rounded-pill x-small" id="ws-nav-biz-count">${bizCount}</span>
                </button>
                <div class="border-top my-1"></div>
                <button type="button" class="dropdown-item rounded-2 px-2.5 py-2 d-flex align-items-center justify-content-between small" data-action="business:open_command_center">
                    <span><i class="bi bi-sliders me-2 text-info"></i>Centro de Comando</span>
                </button>
            </div>
        </div>
    `;
}

export function renderBizSelectorList(businesses = [], tenantId = '') {
    if (!businesses.length) {
        return `<div class="text-center text-muted x-small py-3 px-2">Sin unidades registradas</div>`;
    }
    return businesses.map(b => {
        const isCurrent = String(b.id) === String(tenantId);
        const label = b.commercial_name || b.name || b.id;
        const isPaused = String(b.status || 'active').toLowerCase() === 'paused';
        const curr = `${b.currency_base || 'USD'} → ${b.currency_tx || 'VES'}`;
        return `
            <button type="button"
                class="dropdown-item rounded-2 px-2.5 py-2 d-flex align-items-center justify-content-between gap-2 small ${isCurrent ? 'bg-primary-subtle text-primary fw-semibold' : ''}"
                data-select-biz-id="${escapeHTML(b.id)}">
                <span class="text-truncate">${escapeHTML(label)}</span>
                <span class="d-inline-flex align-items-center gap-1.5 flex-shrink-0">
                    ${isPaused
                        ? '<span class="badge bg-warning-subtle text-warning rounded-pill x-small">PAUSADA</span>'
                        : `<span class="badge bg-secondary-subtle text-muted rounded-pill x-small">${escapeHTML(curr)}</span>`}
                    ${isCurrent ? '<i class="bi bi-check2 text-primary"></i>' : ''}
                </span>
            </button>
        `;
    }).join('');
}

export function renderBizSelectorPanel(state = sessionState.get()) {
    const { businesses, tenantId } = resolveBreadcrumbData(state);
    return `
        <div id="panel-biz-selector" class="glass-panel solid-dropdown-panel p-0 overflow-hidden" data-align="left" style="min-width:290px">
            <div class="d-flex align-items-center gap-2 px-2.5 py-2 border-bottom">
                <i class="bi bi-search text-muted x-small"></i>
                <input type="text" id="biz-selector-search" class="form-control form-control-sm border-0 shadow-none p-0 bg-transparent small" placeholder="Buscar unidad..." autocomplete="off">
            </div>
            <div class="p-1 buca-scroll-area" id="biz-selector-list" style="max-height:220px;overflow-y:auto">
                ${renderBizSelectorList(businesses, tenantId)}
            </div>
            <div id="biz-selector-empty" class="text-center text-muted x-small py-2 d-none">Sin coincidencias</div>
            <div class="border-top p-1 bg-body-tertiary">
                <button type="button" class="dropdown-item rounded-2 px-2.5 py-2 d-flex align-items-center gap-2 small fw-semibold text-primary" data-action="business:open_create">
                    <i class="bi bi-plus-lg"></i>
                    <span>Nueva Unidad</span>
                </button>
            </div>
        </div>
    `;
}

export function bindBreadcrumbPanels() {
    const wsPanel = $id('panel-ws-nav');
    if (wsPanel && !wsPanel._bound) {
        wsPanel._bound = true;
        $on(wsPanel, 'click', (e) => {
            const btn = e.target.closest('[data-ws-crumb-action]');
            if (!btn) return;
            const ctx = btn.getAttribute('data-ws-crumb-action');
            eventBus.emit('header:close_all_panels');
            if (ctx === 'overview') {
                eventBus.emit('workspace:filter_context', { context: 'all' });
            } else if (ctx === 'all') {
                eventBus.emit('router:navigate', { path: '/workspaces' });
            } else {
                eventBus.emit('workspace:filter_context', { context: ctx });
            }
        });
    }

    const bizPanel = $id('panel-biz-selector');
    if (bizPanel && !bizPanel._bound) {
        bizPanel._bound = true;
        const searchInput = $id('biz-selector-search');
        if (searchInput) {
            $on(searchInput, 'input', () => {
                const term = searchInput.value.trim().toLowerCase();
                let visibleCount = 0;
                $$('[data-select-biz-id]', bizPanel).forEach(item => {
                    const match = !term || item.textContent.toLowerCase().includes(term);
                    item.classList.toggle('d-none', !match);
                    if (match) visibleCount++;
                });
                const emptyHint = $id('biz-selector-empty');
                if (emptyHint) emptyHint.classList.toggle('d-none', visibleCount > 0);
            });
            $on(searchInput, 'keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const firstVisible = $$('[data-select-biz-id]', bizPanel).find(el => !el.classList.contains('d-none'));
                    firstVisible?.click();
                } else if (e.key === 'Escape') {
                    eventBus.emit('header:close_all_panels');
                }
            });
        }
        $on(bizPanel, 'click', (e) => {
            const btn = e.target.closest('[data-select-biz-id]');
            if (!btn) return;
            const bizId = btn.getAttribute('data-select-biz-id');
            eventBus.emit('header:close_all_panels');
            if (bizId && String(sessionState.get().tenantId) !== String(bizId)) {
                eventBus.emit('business:enter', { id: bizId });
            }
        });
    }
}

export function refreshBizSelectorList() {
    const { businesses, tenantId, bizCount } = resolveBreadcrumbData(sessionState.get());
    const countEl = $id('ws-nav-biz-count');
    if (countEl) countEl.textContent = String(bizCount);
    const listEl = $id('biz-selector-list');
    if (!listEl) return;
    $mount(listEl, renderBizSelectorList(businesses, tenantId));
}
