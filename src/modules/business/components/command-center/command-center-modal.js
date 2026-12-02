/**
 * @fileoverview command-center-modal - Modal Full-Screen ModalServiceV2 para Centro de Comando de Negocios.
 * @module modules/business/components/command-center/command-center-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { DrilldownMenu } from '@/shared/ui/components/drilldown-menu/drilldown-menu.js';
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { $id, $mount, $on, downloadBlob } from '@/shared/utils/dom.js';
import { BusinessRepository } from '../../services/BusinessRepository.js';
import { renderUnitsView, renderDetailView, renderFiscalView } from './command-center-views.js';
import { renderTeamView, renderSyncView, renderCommandCenterInfoView } from './command-center-extra-views.js';

export const BusinessCommandCenterModal = {
    async show(initialView = 'units') {
        const state = {
            view: ['units', 'detail', 'fiscal', 'team', 'sync'].includes(initialView) ? initialView : 'units',
            items: [],
            query: '',
            filter: 'all',
            sortBy: 'recent',
            flippedIds: new Set(),
            selectedId: sessionState.get()?.tenantId || null
        };

        let modalCtx = null;
        let unsubCreated = null;
        let unsubRegistered = null;

        const renderPanel = (panel, viewId) => {
            if (!panel) return;
            state.view = viewId;
            const session = sessionState.get();
            const activeTenantId = session?.tenantId || 'default';
            if (viewId === 'detail') { $mount(panel, renderDetailView({ items: state.items, selectedId: state.selectedId, activeTenantId })); return; }
            if (viewId === 'fiscal') { $mount(panel, renderFiscalView({ items: state.items })); return; }
            if (viewId === 'team') { $mount(panel, renderTeamView({ items: state.items, role: session?.currentRole || 'user' })); return; }
            if (viewId === 'sync') { $mount(panel, renderSyncView({ items: state.items, activeTenantId })); return; }
            if (viewId === 'whats-new') { $mount(panel, renderCommandCenterInfoView(true)); return; }
            if (viewId === 'docs') { $mount(panel, renderCommandCenterInfoView(false)); return; }
            $mount(panel, renderUnitsView({ items: state.items, query: state.query, filter: state.filter, sortBy: state.sortBy, activeTenantId, flippedIds: state.flippedIds }));
        };

        const loadItems = async () => {
            const uid = sessionState.get()?.user?.uid;
            state.items = uid ? await BusinessRepository.getBusinessesForUser(uid) : [];
            if (!state.selectedId && state.items[0]) state.selectedId = state.items[0].id;
            if (modalCtx?.contentEl) renderPanel(modalCtx.contentEl, state.view);
        };

        const exportCsv = () => {
            const cols = ['id', 'name', 'commercial_name', 'rif', 'category', 'city', 'state', 'currency_base', 'currency_tx', 'status'];
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const csv = [cols.join(','), ...state.items.map((b) => cols.map((c) => esc(b[c])).join(','))].join('\n');
            downloadBlob(`buca-unidades-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
        };

        const exportJson = () => {
            downloadBlob(`buca-unidades-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state.items, null, 2), 'application/json;charset=utf-8;');
        };

        const searchHtml = renderField({ id: 'cc-search-input', type: 'search', placeholder: 'Buscar por nombre, RIF, rubro o ciudad...', icon: 'bi-search', kbd: '/', className: 'mb-0' });
        const refreshBtn = renderButton({ id: 'cc-btn-refresh', variant: 'ghost', size: 'xs', iconLeft: 'bi-arrow-repeat', ariaLabel: 'Actualizar unidades', attrs: { 'data-tooltip': 'Actualizar listado (R)' } });
        const newBtn = renderButton({ id: 'cc-footer-new', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-plus-lg', label: 'Nueva Unidad', attrs: { 'data-action': 'business:open_create', 'data-tooltip': 'Registrar unidad comercial (N)' } });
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
                center: { html: searchHtml },
                right: { html: refreshBtn, showGlobalControls: { ai: true, help: true, resize: false, more: false } }
            },
            body: {
                activeView: state.view,
                preserveState: false,
                navTitle: 'Centro de Comando',
                navSectionLabel: 'Operación',
                whatsNew: { label: 'Novedades', tooltip: 'Novedades del Centro de Comando', render: () => renderCommandCenterInfoView(true) },
                docs: { label: 'Documentación', tooltip: 'Guía Multi-Tenant y atajos', render: () => renderCommandCenterInfoView(false) },
                navCards: [
                    { id: 'cc-promo', badge: 'NUEVO', badgeTone: 'success', title: 'Control Multi-Tenant', desc: 'Telemetría, exportación CSV y matriz fiscal en vivo.', actionLabel: 'Ver novedades', targetView: 'whats-new' },
                    { id: 'cc-docs', badge: 'GUÍA', badgeTone: 'primary', title: 'Atajos & RLS', desc: 'Aislamiento por owner_id y teclado rápido.', actionLabel: 'Ver guía', targetView: 'docs' }
                ],
                views: [
                    { id: 'units', label: 'Unidades Comerciales', icon: 'bi-grid-1x2-fill', badge: '1', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'detail', label: 'Ficha & Fiscal', icon: 'bi-building-gear', badge: '2', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'fiscal', label: 'Matriz Fiscal', icon: 'bi-table', badge: '3', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'team', label: 'Equipo & Staff', icon: 'bi-people-fill', badge: '4', dividerBefore: true, render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'sync', label: 'Salud & Sync', icon: 'bi-hdd-network', badge: '5', render: () => '<div class="cc-view-mount"></div>' }
                ],
                navFooterHtml: '<div class="x-small text-muted"><i class="bi bi-shield-lock me-1"></i>RLS Multi-Tenant activo</div>'
            },
            footer: {
                left: '<span class="x-small text-muted font-monospace">public.businesses · Supabase</span>',
                right: `${closeBtn}${newBtn}`
            },
            onViewChange: ({ viewId }) => renderPanel(modalCtx?.contentEl, viewId),
            onHelp: () => modalCtx?.setView('docs'),
            onOpen: async (ctx) => {
                modalCtx = ctx;
                await loadItems();
                ctx.setLoading(false);

                unsubCreated = eventBus.on('workspace:business_created', () => loadItems());
                unsubRegistered = eventBus.on('business:registered', () => loadItems());

                $on(ctx.modalEl, 'input', (e) => {
                    if (e.target.id === 'cc-search-input') {
                        state.query = e.target.value || '';
                        if (state.view !== 'units') ctx.setView('units');
                        else renderPanel(ctx.contentEl, 'units');
                    }
                }, { signal: ctx.signal });

                $on(ctx.modalEl, 'click', async (e) => {
                    if (e.target.closest('#cc-btn-refresh') || e.target.closest('[data-cc-action="refresh"]')) {
                        ctx.setLoading(true);
                        await loadItems();
                        ctx.setLoading(false);
                        ctx.notifyHeader('info', 'Unidades actualizadas.', 1500);
                        return;
                    }
                    if (e.target.closest('#cc-btn-sort')) {
                        DrilldownMenu.open({
                            triggerEl: e.target.closest('#cc-btn-sort'),
                            title: 'Ordenar Unidades',
                            items: [
                                { id: 'recent', label: 'Más recientes', icon: 'bi-clock-history' },
                                { id: 'name', label: 'Nombre A–Z', icon: 'bi-sort-alpha-down' },
                                { id: 'status', label: 'Estado (Activa/Pausada)', icon: 'bi-toggle-on' }
                            ],
                            onSelect: (it) => { state.sortBy = it.id; renderPanel(ctx.contentEl, 'units'); }
                        });
                        return;
                    }
                    if (e.target.closest('#cc-btn-switch-detail') && state.items.length) {
                        DrilldownMenu.open({
                            triggerEl: e.target.closest('#cc-btn-switch-detail'),
                            title: 'Inspeccionar Unidad',
                            items: state.items.map((b) => ({ id: b.id, label: b.commercial_name || b.name, icon: 'bi-building' })),
                            onSelect: (it) => { state.selectedId = it.id; renderPanel(ctx.contentEl, 'detail'); }
                        });
                        return;
                    }
                    if (e.target.closest('#cc-btn-export')) {
                        if (!state.items.length) {
                            ctx.notifyHeader('warning', 'No hay unidades comerciales para exportar.', 2000);
                            return;
                        }
                        DrilldownMenu.open({
                            triggerEl: e.target.closest('#cc-btn-export'),
                            title: 'Exportar Unidades',
                            items: [
                                { id: 'csv', label: 'Exportar CSV (.csv)', icon: 'bi-filetype-csv' },
                                { id: 'json', label: 'Exportar JSON (.json)', icon: 'bi-filetype-json' },
                                { id: 'copy', label: 'Copiar Resumen', icon: 'bi-clipboard-check' }
                            ],
                            onSelect: async (it) => {
                                if (it.id === 'csv') { exportCsv(); ctx.notifyHeader('success', 'CSV de unidades exportado.', 1800); }
                                else if (it.id === 'json') { exportJson(); ctx.notifyHeader('success', 'JSON de unidades exportado.', 1800); }
                                else if (it.id === 'copy' && navigator.clipboard?.writeText) {
                                    const txt = state.items.map((b) => `${b.commercial_name || b.name} (${b.rif || 'Sin RIF'}) [${b.status || 'active'}]`).join('\n');
                                    await navigator.clipboard.writeText(txt || 'Sin unidades');
                                    ctx.notifyHeader('success', 'Resumen copiado al portapapeles.', 1800);
                                }
                            }
                        });
                        return;
                    }
                    const flipEl = e.target.closest('[data-cc-flip]');
                    if (flipEl) {
                        const fid = flipEl.dataset.ccFlip;
                        if (state.flippedIds.has(fid)) state.flippedIds.delete(fid);
                        else state.flippedIds.add(fid);
                        renderPanel(ctx.contentEl, 'units');
                        return;
                    }
                    const copyEl = e.target.closest('[data-cc-copy]');
                    if (copyEl && navigator.clipboard?.writeText) {
                        await navigator.clipboard.writeText(copyEl.dataset.ccCopy);
                        ctx.notifyHeader('success', `Copiado: ${copyEl.dataset.ccCopy}`, 1600);
                        return;
                    }
                    const filterBtn = e.target.closest('[data-cc-filter]');
                    if (filterBtn) {
                        state.filter = filterBtn.dataset.ccFilter;
                        renderPanel(ctx.contentEl, 'units');
                        return;
                    }
                    const actionEl = e.target.closest('[data-cc-action]');
                    if (!actionEl) return;
                    const { ccAction: act, bizId, nextStatus } = actionEl.dataset;
                    if (act === 'enter' && bizId) { eventBus.emit('business:enter', { id: bizId }); return; }
                    if (act === 'detail' && bizId) { state.selectedId = bizId; ctx.setView('detail'); return; }
                    if (act === 'toggle-status' && bizId) {
                        const uid = sessionState.get()?.user?.uid;
                        if (!uid) return;
                        try {
                            await BusinessRepository.updateBusinessStatus(uid, bizId, nextStatus);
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
                    4: () => ctx.setView('team'),
                    5: () => ctx.setView('sync'),
                    '/': () => { $id('cc-search-input')?.focus(); },
                    n: () => eventBus.emit('business:open_create'),
                    r: () => $id('cc-btn-refresh')?.click(),
                    e: () => $id('cc-btn-export')?.click()
                }, { signal: ctx.signal });
            },
            onClose: () => {
                DrilldownMenu.close(false);
                if (typeof unsubCreated === 'function') unsubCreated();
                if (typeof unsubRegistered === 'function') unsubRegistered();
                modalCtx = null;
            }
        });
    }
};

export default BusinessCommandCenterModal;
