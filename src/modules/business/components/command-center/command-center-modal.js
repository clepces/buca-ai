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
import { $id, $mount, $on } from '@/shared/utils/dom.js';
import { BusinessRepository } from '../../services/BusinessRepository.js';
import { BusinessOperationsRepository } from '../../services/business-operations-repository.js';
import { renderUnitsView, getFilteredAndSorted } from './command-center-views.js';
import { renderDetailView, renderFiscalView, validateRifFormat } from './command-center-detail-view.js';
import { renderTeamView, renderSyncView, renderCommandCenterInfoView } from './command-center-extra-views.js';
import { renderAuditView, renderPosTerminalsView } from './command-center-erp-views.js';
import { handleSaveBusinessDetail, handleInviteStaff, handleCreatePosTerminal, refreshFiscalSimulator, openExportDrilldown } from './command-center-actions.js';

export const BusinessCommandCenterModal = {
    async show(initialView = 'units') {
        const state = {
            view: ['units', 'detail', 'fiscal', 'team', 'pos', 'audit', 'sync'].includes(initialView) ? initialView : 'units',
            items: [], staffRows: [], auditRows: [], posTerminals: [], latencyMs: null,
            query: '', filter: 'all', sortBy: 'recent', viewMode: 'grid', page: 1, auditPage: 0, assignRole: 'worker',
            flippedIds: new Set(), selectedId: sessionState.get()?.tenantId || null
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
            if (viewId === 'team') { $mount(panel, renderTeamView({ items: state.items, staffRows: state.staffRows, currentUser: session?.user, role: session?.currentRole || 'user', assignRole: state.assignRole })); return; }
            if (viewId === 'pos') { $mount(panel, renderPosTerminalsView({ items: state.items, selectedId: state.selectedId, activeTenantId, terminals: state.posTerminals })); return; }
            if (viewId === 'audit') { $mount(panel, renderAuditView({ items: state.items, selectedId: state.selectedId, activeTenantId, auditRows: state.auditRows, auditPage: state.auditPage })); return; }
            if (viewId === 'sync') { $mount(panel, renderSyncView({ items: state.items, activeTenantId, latencyMs: state.latencyMs })); return; }
            if (viewId === 'whats-new') { $mount(panel, renderCommandCenterInfoView(true)); return; }
            if (viewId === 'docs') { $mount(panel, renderCommandCenterInfoView(false)); return; }
            $mount(panel, renderUnitsView({ items: state.items, staffRows: state.staffRows, query: state.query, filter: state.filter, sortBy: state.sortBy, viewMode: state.viewMode, page: state.page, activeTenantId, flippedIds: state.flippedIds }));
        };

        const loadAudit = async (bizId) => {
            const validIds = new Set(state.items.map((b) => b.id));
            const candidate = bizId || state.selectedId || sessionState.get()?.tenantId;
            const targetId = validIds.has(candidate) ? candidate : (state.items[0]?.id || null);
            state.auditRows = targetId ? await BusinessOperationsRepository.getActivityLog(targetId, state.auditPage, 20) : [];
            if (modalCtx?.contentEl && state.view === 'audit') renderPanel(modalCtx.contentEl, 'audit');
        };

        const loadPos = async () => {
            const ids = state.items.map((b) => b.id);
            state.posTerminals = await BusinessOperationsRepository.getPosTerminals(ids);
            if (modalCtx?.contentEl && state.view === 'pos') renderPanel(modalCtx.contentEl, 'pos');
        };

        const loadItems = async () => {
            const uid = sessionState.get()?.user?.uid;
            const [items, latency] = await Promise.all([
                uid ? BusinessRepository.getBusinessesForUser(uid) : Promise.resolve([]),
                BusinessRepository.measureLatencyMs()
            ]);
            state.items = items;
            state.latencyMs = latency;
            const ids = items.map((b) => b.id);
            const [staffRows, posTerminals] = await Promise.all([
                BusinessRepository.getStaffForBusinesses(ids),
                BusinessOperationsRepository.getPosTerminals(ids)
            ]);
            state.staffRows = staffRows;
            state.posTerminals = posTerminals;
            if (!state.selectedId || !state.items.some((b) => b.id === state.selectedId)) state.selectedId = state.items[0]?.id || null;
            if (state.view === 'audit') await loadAudit(state.selectedId);
            if (modalCtx?.contentEl) renderPanel(modalCtx.contentEl, state.view);
        };

        const getExportItems = () => (state.query || state.filter !== 'all')
            ? getFilteredAndSorted(state.items, state.query, state.filter, state.sortBy)
            : state.items;

        const searchHtml = renderField({ id: 'cc-search-input', type: 'search', placeholder: 'Buscar por nombre, RIF, rubro o ciudad...', icon: 'bi-search', kbd: '/', className: 'mb-0' });
        const refreshBtn = renderButton({ id: 'cc-btn-refresh', variant: 'ghost', size: 'xs', iconLeft: 'bi-arrow-repeat', ariaLabel: 'Actualizar unidades', attrs: { 'data-tooltip': 'Actualizar listado (R)' } });
        const footerLeft = [
            renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Auditoría IA', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Auditoría inteligente multi-unidad en desarrollo' } }),
            renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-currency-exchange', label: 'Tasas BCV', attrs: { 'data-action': 'finance:open_rate', 'data-tooltip': 'Abrir Gestión de Tasas' } }),
            renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-arrow-repeat', label: 'Sincronizar', attrs: { 'data-cc-action': 'refresh', 'data-tooltip': 'Recargar unidades (R)' } })
        ].join('');
        const newBtn = renderButton({ id: 'cc-footer-new', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-plus-lg', label: 'Nueva Unidad', attrs: { 'data-action': 'business:open_create', 'data-tooltip': 'Registrar unidad comercial (N)' } });
        const closeBtn = renderButton({ variant: 'ghost', size: 'sm', pill: true, label: 'Cerrar', attrs: { 'data-action': 'ui:close_modal' } });

        modalServiceV2.showModal({
            id: 'business-command-center', scope: 'module', size: 'full', layout: 'nav-left', mobileMode: 'fullscreen', loading: true,
            header: {
                left: { icon: 'bi-buildings-fill', title: 'Centro de Comando', subtitle: 'Gestión Multi-Tenant de Unidades Comerciales', badge: { text: 'NEGOCIOS', tone: 'primary' } },
                center: { html: searchHtml },
                right: { html: refreshBtn, showGlobalControls: { ai: true, help: true, resize: false, more: false } }
            },
            body: {
                activeView: state.view, preserveState: false, navTitle: 'Centro de Comando', navSectionLabel: 'Operación',
                whatsNew: { label: 'Novedades', tooltip: 'Novedades del Centro de Comando', render: () => renderCommandCenterInfoView(true) },
                docs: { label: 'Documentación', tooltip: 'Guía Multi-Tenant y atajos', render: () => renderCommandCenterInfoView(false) },
                navCards: [
                    { id: 'cc-promo', badge: 'NUEVO', badgeTone: 'success', title: 'Control Multi-Tenant', desc: 'Simulador fiscal, matriz en línea y telemetría en vivo.', actionLabel: 'Ver novedades', targetView: 'whats-new' },
                    { id: 'cc-docs', badge: 'GUÍA', badgeTone: 'primary', title: 'Atajos & Seguridad', desc: 'Bóveda aislada por empresa y teclado rápido.', actionLabel: 'Ver guía', targetView: 'docs' }
                ],
                views: [
                    { id: 'units', label: 'Unidades', icon: 'bi-grid-1x2-fill', badge: '1', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'detail', label: 'Ficha & Fiscal', icon: 'bi-building-gear', badge: '2', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'fiscal', label: 'Matriz Fiscal', icon: 'bi-table', badge: '3', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'team', label: 'Equipo & Staff', icon: 'bi-people-fill', badge: '4', dividerBefore: true, render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'pos', label: 'Cajas POS', icon: 'bi-pc-display-horizontal', badge: '5', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'audit', label: 'Bitácora', icon: 'bi-journal-text', badge: '6', render: () => '<div class="cc-view-mount"></div>' },
                    { id: 'sync', label: 'Salud & Sync', icon: 'bi-hdd-network', badge: '7', render: () => '<div class="cc-view-mount"></div>' }
                ],
                navFooterHtml: '<div class="x-small text-muted"><i class="bi bi-shield-lock me-1"></i>Bóveda Multi-Tenant</div>'
            },
            footer: { left: `<div class="d-flex flex-wrap align-items-center gap-2">${footerLeft}</div>`, right: `${closeBtn}${newBtn}` },
            onViewChange: ({ viewId }) => {
                renderPanel(modalCtx?.contentEl, viewId);
                if (viewId === 'audit') loadAudit(state.selectedId);
                if (viewId === 'pos') loadPos();
            },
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
                        state.page = 1;
                        if (state.view !== 'units') ctx.setView('units');
                        else renderPanel(ctx.contentEl, 'units');
                        return;
                    }
                    if (e.target.id === 'cc-d-rif') {
                        const chk = validateRifFormat(e.target.value);
                        const el = $id('cc-d-rif-status');
                        if (el) { el.textContent = chk.message; el.className = `x-small fw-semibold ${chk.valid ? 'text-success' : 'text-warning'}`; }
                    }
                    if (['cc-d-iva-pct', 'cc-d-igtf-pct'].includes(e.target.id)) refreshFiscalSimulator();
                }, { signal: ctx.signal });

                $on(ctx.modalEl, 'change', async (e) => {
                    if (['cc-d-iva-apply', 'cc-d-igtf-apply', 'cc-d-igtf-absorb'].includes(e.target.id)) {
                        refreshFiscalSimulator();
                        return;
                    }
                    if (e.target.id === 'cc-audit-biz-select') {
                        state.selectedId = e.target.value;
                        state.auditPage = 0;
                        await loadAudit(state.selectedId);
                        return;
                    }
                    const staffToggle = e.target.closest('[data-cc-toggle-staff]');
                    if (staffToggle) {
                        const staffId = staffToggle.dataset.ccToggleStaff;
                        if (!staffId || staffId === 'self-owner') return;
                        try {
                            await BusinessOperationsRepository.updateStaffStatus(staffId, staffToggle.checked ? 'active' : 'suspended');
                            await loadItems();
                            ctx.notifyHeader('success', `Colaborador ${staffToggle.checked ? 'activado' : 'suspendido'}.`, 1800);
                        } catch {
                            staffToggle.checked = !staffToggle.checked;
                            ctx.notifyHeader('danger', 'No se pudo actualizar el estado del colaborador.', 2200);
                        }
                        return;
                    }
                    const igtfToggle = e.target.closest('[data-cc-toggle-igtf]');
                    if (igtfToggle) {
                        const uid = sessionState.get()?.user?.uid;
                        const bizId = igtfToggle.dataset.ccToggleIgtf;
                        if (!uid || !bizId) return;
                        try {
                            await BusinessRepository.updateIgtfAbsorption(uid, bizId, igtfToggle.checked);
                            await loadItems();
                            ctx.notifyHeader('success', `Absorción IGTF actualizada (${igtfToggle.checked ? 'Comercio' : 'Cliente'}).`, 1800);
                        } catch { ctx.notifyHeader('danger', 'No se pudo actualizar absorción IGTF.', 2200); }
                    }
                }, { signal: ctx.signal });

                $on(ctx.modalEl, 'click', async (e) => {
                    if (e.target.closest('#cc-btn-refresh') || e.target.closest('[data-cc-action="refresh"]')) {
                        ctx.setLoading(true);
                        await loadItems();
                        ctx.setLoading(false);
                        ctx.notifyHeader('info', 'Telemetría y unidades actualizadas.', 1500);
                        return;
                    }
                    if (e.target.closest('#cc-btn-sort')) {
                        DrilldownMenu.open({
                            triggerEl: e.target.closest('#cc-btn-sort'), title: 'Ordenar Unidades',
                            items: [{ id: 'recent', label: 'Más recientes', icon: 'bi-clock-history' }, { id: 'name', label: 'Nombre A–Z', icon: 'bi-sort-alpha-down' }, { id: 'status', label: 'Estado (Activa/Pausada)', icon: 'bi-toggle-on' }],
                            onSelect: (it) => { state.sortBy = it.id; state.page = 1; renderPanel(ctx.contentEl, 'units'); }
                        });
                        return;
                    }
                    if (e.target.closest('#cc-btn-switch-detail') && state.items.length) {
                        DrilldownMenu.open({
                            triggerEl: e.target.closest('#cc-btn-switch-detail'), title: 'Inspeccionar Unidad',
                            items: state.items.map((b) => ({ id: b.id, label: b.commercial_name || b.name, icon: 'bi-building' })),
                            onSelect: (it) => { state.selectedId = it.id; renderPanel(ctx.contentEl, 'detail'); }
                        });
                        return;
                    }
                    if (e.target.closest('#cc-btn-export')) {
                        openExportDrilldown(e.target.closest('#cc-btn-export'), getExportItems(), ctx);
                        return;
                    }
                    if (e.target.closest('#cc-btn-save-detail')) {
                        const saveBtn = e.target.closest('#cc-btn-save-detail');
                        const currentBiz = state.items.find((b) => b.id === saveBtn.dataset.bizId) || null;
                        await handleSaveBusinessDetail({ btn: saveBtn, ctx, loadItems, currentBiz });
                        return;
                    }
                    if (e.target.closest('#cc-btn-invite-staff')) {
                        await handleInviteStaff({ btn: e.target.closest('#cc-btn-invite-staff'), ctx, loadItems });
                        return;
                    }
                    if (e.target.closest('#cc-btn-create-pos')) {
                        await handleCreatePosTerminal({ btn: e.target.closest('#cc-btn-create-pos'), ctx, loadPos });
                        return;
                    }
                    const posToggle = e.target.closest('[data-cc-pos-toggle]');
                    if (posToggle) {
                        try {
                            await BusinessOperationsRepository.updatePosTerminalStatus(posToggle.dataset.ccPosToggle, posToggle.dataset.ccPosNext);
                            await loadPos();
                            ctx.notifyHeader('success', 'Estado de caja POS actualizado.', 1800);
                        } catch { ctx.notifyHeader('danger', 'No se pudo actualizar la caja POS.', 2200); }
                        return;
                    }
                    const auditPageBtn = e.target.closest('[data-cc-audit-page]');
                    if (auditPageBtn) {
                        state.auditPage = Math.max(0, Number(auditPageBtn.dataset.ccAuditPage) || 0);
                        await loadAudit(state.selectedId);
                        return;
                    }
                    const assignRole = e.target.closest('[data-cc-assign-role]');
                    if (assignRole) {
                        state.assignRole = assignRole.dataset.ccAssignRole === 'manager' ? 'manager' : 'worker';
                        renderPanel(ctx.contentEl, 'team');
                        $id('cc-staff-email')?.focus();
                        return;
                    }
                    const vmBtn = e.target.closest('[data-cc-viewmode]');
                    if (vmBtn) { state.viewMode = vmBtn.dataset.ccViewmode; state.page = 1; renderPanel(ctx.contentEl, 'units'); return; }
                    const pageBtn = e.target.closest('[data-cc-page]');
                    if (pageBtn) { state.page = Number(pageBtn.dataset.ccPage) || 1; renderPanel(ctx.contentEl, 'units'); return; }
                    const flipEl = e.target.closest('[data-cc-flip]');
                    if (flipEl) { const fid = flipEl.dataset.ccFlip; if (state.flippedIds.has(fid)) state.flippedIds.delete(fid); else state.flippedIds.add(fid); renderPanel(ctx.contentEl, 'units'); return; }
                    const copyEl = e.target.closest('[data-cc-copy]');
                    if (copyEl && navigator.clipboard?.writeText) { await navigator.clipboard.writeText(copyEl.dataset.ccCopy); ctx.notifyHeader('success', `Copiado: ${copyEl.dataset.ccCopy}`, 1600); return; }
                    const filterBtn = e.target.closest('[data-cc-filter]');
                    if (filterBtn) { state.filter = filterBtn.dataset.ccFilter; state.page = 1; renderPanel(ctx.contentEl, 'units'); return; }
                    const actionEl = e.target.closest('[data-cc-action]');
                    if (!actionEl) return;
                    const { ccAction: act, bizId, nextStatus } = actionEl.dataset;
                    if (act === 'reload-audit') { await loadAudit(state.selectedId); ctx.notifyHeader('info', 'Bitácora actualizada.', 1400); return; }
                    if (act === 'reload-pos') { await loadPos(); ctx.notifyHeader('info', 'Cajas POS actualizadas.', 1400); return; }
                    if (act === 'clear-filters') { state.query = ''; state.filter = 'all'; state.page = 1; const inp = $id('cc-search-input'); if (inp) inp.value = ''; renderPanel(ctx.contentEl, 'units'); return; }
                    if (act === 'enter' && bizId) { eventBus.emit('business:enter', { id: bizId }); return; }
                    if (act === 'detail' && bizId) { state.selectedId = bizId; ctx.setView('detail'); return; }
                    if (act === 'toggle-status' && bizId) {
                        const uid = sessionState.get()?.user?.uid;
                        if (!uid) return;
                        try { await BusinessRepository.updateBusinessStatus(uid, bizId, nextStatus); await loadItems(); eventBus.emit('workspace:refresh_data'); ctx.notifyHeader('success', 'Estado comercial actualizado.', 1800); }
                        catch { ctx.notifyHeader('danger', 'No se pudo actualizar el estado.', 2400); }
                    }
                }, { signal: ctx.signal });

                KeyboardShortcuts.bindScope(ctx.modalEl, {
                    1: () => ctx.setView('units'), 2: () => ctx.setView('detail'), 3: () => ctx.setView('fiscal'), 4: () => ctx.setView('team'), 5: () => ctx.setView('pos'), 6: () => ctx.setView('audit'), 7: () => ctx.setView('sync'),
                    '/': () => { $id('cc-search-input')?.focus(); }, n: () => eventBus.emit('business:open_create'), r: () => $id('cc-btn-refresh')?.click(), e: () => $id('cc-btn-export')?.click()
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
