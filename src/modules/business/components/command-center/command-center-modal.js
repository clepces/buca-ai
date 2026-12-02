/**
 * @fileoverview command-center-modal - Modal Full-Screen ModalServiceV2 para Centro de Comando de Negocios.
 * @module modules/business/components/command-center/command-center-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';
import { BusinessRepository } from '../../services/BusinessRepository.js';
import { renderUnitsView, renderDetailView, renderFiscalView, renderHelpView } from './command-center-views.js';

export const BusinessCommandCenterModal = {
    async show(initialView = 'units') {
        const state = {
            view: ['units', 'detail', 'fiscal', 'help'].includes(initialView) ? initialView : 'units',
            items: [],
            query: '',
            filter: 'all',
            selectedId: sessionState.get()?.tenantId || null
        };

        let modalCtx = null;
        let unsubCreated = null;
        let unsubRegistered = null;

        const renderView = (panel, viewId) => {
            state.view = viewId;
            const activeTenantId = sessionState.get()?.tenantId || 'default';
            if (viewId === 'detail') {
                $mount(panel, renderDetailView({ items: state.items, selectedId: state.selectedId, activeTenantId }));
                return;
            }
            if (viewId === 'fiscal') {
                $mount(panel, renderFiscalView({ items: state.items }));
                return;
            }
            if (viewId === 'help') {
                $mount(panel, renderHelpView());
                return;
            }
            $mount(panel, renderUnitsView({ items: state.items, query: state.query, filter: state.filter, activeTenantId }));
        };

        const loadItems = async () => {
            const uid = sessionState.get()?.user?.uid;
            state.items = uid ? await BusinessRepository.getBusinessesForUser(uid) : [];
            if (!state.selectedId && state.items[0]) state.selectedId = state.items[0].id;
            if (modalCtx?.contentEl) renderView(modalCtx.contentEl, state.view);
        };

        const refreshBtn = renderButton({ id: 'cc-btn-refresh', variant: 'ghost', size: 'xs', iconLeft: 'bi-arrow-repeat', ariaLabel: 'Actualizar unidades', attrs: { 'data-tooltip': 'Actualizar (R)' } });
        const newBtn = renderButton({ id: 'cc-footer-new', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-plus-lg', label: 'Nueva Unidad', attrs: { 'data-action': 'business:open_create' } });
        const closeBtn = renderButton({ variant: 'ghost', size: 'sm', pill: true, label: 'Cerrar', attrs: { 'data-action': 'ui:close_modal' } });

        modalServiceV2.showModal({
            id: 'business-command-center',
            scope: 'module',
            size: 'full',
            layout: 'nav-left',
            mobileMode: 'fullscreen',
            loading: true,
            header: {
                left: { icon: 'bi-buildings-fill', title: 'Centro de Comando', subtitle: 'Gestión Multi-Tenant de Unidades Comerciales', badge: { text: 'NEGOCIOS', tone: 'primary' } },
                center: {
                    search: { id: 'cc-search-input', placeholder: 'Buscar por nombre, RIF, rubro o ciudad...', shortcutHint: '/' }
                },
                right: { html: refreshBtn, showGlobalControls: { ai: true, help: true, resize: false, more: false } }
            },
            body: {
                activeView: state.view,
                preserveState: false,
                navTitle: 'Centro de Comando',
                navSectionLabel: 'Operación',
                navCards: [
                    { id: 'units', title: 'Unidades Comerciales', icon: 'bi-grid-1x2-fill', badge: '1' },
                    { id: 'detail', title: 'Ficha & Fiscal', icon: 'bi-building-gear', badge: '2' },
                    { id: 'fiscal', title: 'Matriz Fiscal', icon: 'bi-table', badge: '3' },
                    { id: 'help', title: 'Guía & Atajos', icon: 'bi-info-circle', badge: '4' }
                ],
                navFooterHtml: '<div class="x-small text-muted"><i class="bi bi-shield-lock me-1"></i>RLS Multi-Tenant activo</div>'
            },
            footer: {
                left: '<span class="x-small text-muted font-monospace">public.businesses · Supabase</span>',
                right: `${closeBtn}${newBtn}`
            },
            onViewChange: (viewId, panel) => renderView(panel, viewId),
            onSearch: (q) => {
                state.query = q || '';
                if (state.view !== 'units' && modalCtx?.setView) modalCtx.setView('units');
                else if (modalCtx?.contentEl) renderView(modalCtx.contentEl, 'units');
            },
            onHelp: () => modalCtx?.setView('help'),
            onOpen: async (ctx) => {
                modalCtx = ctx;
                await loadItems();
                ctx.setLoading(false);

                unsubCreated = eventBus.on('workspace:business_created', () => loadItems());
                unsubRegistered = eventBus.on('business:registered', () => loadItems());

                $on(ctx.modalEl, 'click', async (e) => {
                    if (e.target.closest('#cc-btn-refresh')) {
                        ctx.setLoading(true);
                        await loadItems();
                        ctx.setLoading(false);
                        ctx.notifyHeader('info', 'Unidades actualizadas.', 1500);
                        return;
                    }
                    const filterBtn = e.target.closest('[data-cc-filter]');
                    if (filterBtn) {
                        state.filter = filterBtn.dataset.ccFilter;
                        renderView(ctx.contentEl, 'units');
                        return;
                    }
                    const actionEl = e.target.closest('[data-cc-action]');
                    if (!actionEl) return;
                    const act = actionEl.dataset.ccAction;
                    const bizId = actionEl.dataset.bizId;
                    if (act === 'enter' && bizId) {
                        eventBus.emit('business:enter', { id: bizId });
                        return;
                    }
                    if (act === 'detail' && bizId) {
                        state.selectedId = bizId;
                        ctx.setView('detail');
                        return;
                    }
                    if (act === 'toggle-status' && bizId) {
                        const uid = sessionState.get()?.user?.uid;
                        if (!uid) return;
                        try {
                            await BusinessRepository.updateBusinessStatus(uid, bizId, actionEl.dataset.nextStatus);
                            await loadItems();
                            eventBus.emit('workspace:refresh_data');
                            ctx.notifyHeader('success', 'Estado comercial actualizado.', 1800);
                        } catch {
                            ctx.notifyHeader('danger', 'No se pudo actualizar el estado.', 2400);
                        }
                    }
                }, { signal: ctx.signal });

                KeyboardShortcuts.bindScope(ctx.modalEl, {
                    1: () => ctx.setView('units'),
                    2: () => ctx.setView('detail'),
                    3: () => ctx.setView('fiscal'),
                    4: () => ctx.setView('help'),
                    '/': () => { $id('cc-search-input')?.focus(); },
                    n: () => eventBus.emit('business:open_create'),
                    r: () => $id('cc-btn-refresh')?.click()
                }, { signal: ctx.signal });
            },
            onClose: () => {
                if (typeof unsubCreated === 'function') unsubCreated();
                if (typeof unsubRegistered === 'function') unsubRegistered();
                modalCtx = null;
            }
        });
    }
};

export default BusinessCommandCenterModal;
