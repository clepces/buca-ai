/**
 * @fileoverview advisors-modal - Centro de Asesores pantalla completa sobre ModalServiceV2
 * @module shared/ui/components/advisors/advisors-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { DrilldownMenu } from '@/shared/ui/components/drilldown-menu/drilldown-menu.js';
import { AdvisorService } from '@/core/services/AdvisorService.js';
import { sessionState } from '@/core/state/session.js';
import { eventBus } from '@/core/eventBus/index.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';
import { buildLiveAdvisors } from '@/shared/ui/components/header/advisor-data.js';
import { renderAdvisorsView, mapSeverityBucket } from './advisors-table-view.js';

const NAV_VIEWS = [
    { id: 'all', label: 'Todos los Asesores', icon: 'bi-grid-1x2', filterFn: () => true },
    { id: 'health', label: 'Asesor de Salud', icon: 'bi-heart-pulse', filterFn: (a) => a.categoryKey === 'Health' },
    { id: 'security', label: 'Asesor de Seguridad', icon: 'bi-shield-lock', filterFn: (a) => a.categoryKey === 'Security' },
    { id: 'performance', label: 'Asesor de Rendimiento', icon: 'bi-speedometer2', filterFn: (a) => a.categoryKey === 'Performance' }
];

function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const AdvisorsModal = {
    show(initialView = 'all') {
        const state = {
            viewId: NAV_VIEWS.some(v => v.id === initialView) ? initialView : 'all',
            sevTab: 'errors',
            autoSelectDone: false,
            statusFilter: 'all',
            search: '',
            selectedId: null
        };
        let modalCtx = null;

        const getViewItems = (viewId = state.viewId) => {
            const nav = NAV_VIEWS.find(v => v.id === viewId) || NAV_VIEWS[0];
            const q = state.search.trim().toLowerCase();
            return buildLiveAdvisors(AdvisorService.getNotifications(), sessionState.get())
                .filter(nav.filterFn)
                .filter(a => state.statusFilter === 'all' || a.status === state.statusFilter)
                .filter(a => !q || `${a.title} ${a.entity} ${a.desc} ${a.issue}`.toLowerCase().includes(q));
        };

        const syncFooter = (filteredCount) => {
            if (!modalCtx) return;
            const unreadRemote = getViewItems().filter(a => a.isRemote && a.status === 'unread').length;
            const left = `<span class="text-muted x-small"><i class="bi bi-broadcast me-1 text-success"></i>${filteredCount} hallazgo(s) &middot; Sincronizado</span>`;
            const archiveBtn = unreadRemote > 0
                ? renderButton({ id: 'btn-advisors-mark-all', variant: 'outline', size: 'sm', pill: true, iconLeft: 'bi-check2-all', label: `Archivar leídos (${unreadRemote})` })
                : '';
            const auditBtn = renderButton({ variant: 'ghost', size: 'sm', pill: true, iconLeft: 'bi-terminal', label: 'Bitácora (Ctrl+L)', action: 'ui:open_activity_log' });
            const closeBtn = renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' });
            modalCtx.setFooter({ scope: 'view', left, right: `${auditBtn}${archiveBtn}${closeBtn}` });
        };

        const renderPanel = (panel, viewId) => {
            const allForView = getViewItems(viewId);
            const counts = { errors: 0, warnings: 0, info: 0 };
            allForView.forEach((a) => { counts[mapSeverityBucket(a.severity)]++; });

            if (!state.autoSelectDone) {
                state.autoSelectDone = true;
                if (counts[state.sevTab] === 0) {
                    const fallback = ['errors', 'warnings', 'info'].find(k => counts[k] > 0);
                    if (fallback) state.sevTab = fallback;
                }
            }

            const items = allForView.filter(a => mapSeverityBucket(a.severity) === state.sevTab);
            const selectedItem = items.find(a => a.id === state.selectedId) || null;
            if (!selectedItem) state.selectedId = null;

            $mount(panel, renderAdvisorsView({
                items,
                counts,
                activeSeverityTab: state.sevTab,
                statusFilter: state.statusFilter,
                selectedItem,
                hasMore: AdvisorService.hasMore()
            }));
            syncFooter(items.length);
        };

        const bindPanelEvents = (panel, signal) => {
            $on(panel, 'click', async (e) => {
                const tabBtn = e.target.closest('[data-sev-tab]');
                if (tabBtn) {
                    state.sevTab = tabBtn.dataset.sevTab;
                    state.selectedId = null;
                    renderPanel(panel, state.viewId);
                    return;
                }
                const row = e.target.closest('[data-advisor-id]');
                if (row) {
                    state.selectedId = state.selectedId === row.dataset.advisorId ? null : row.dataset.advisorId;
                    renderPanel(panel, state.viewId);
                    return;
                }
                if (e.target.closest('#btn-advisors-close-detail')) {
                    state.selectedId = null;
                    renderPanel(panel, state.viewId);
                    return;
                }
                if (e.target.closest('#btn-advisors-filter')) {
                    DrilldownMenu.open({
                        triggerEl: e.target.closest('#btn-advisors-filter'),
                        title: 'Filtrar por estado',
                        items: [
                            { id: 'all', label: 'Todos los estados', active: state.statusFilter === 'all' },
                            { id: 'unread', label: 'No leídos', active: state.statusFilter === 'unread' },
                            { id: 'archived', label: 'Archivados', active: state.statusFilter === 'archived' }
                        ],
                        onSelect: (it) => { state.statusFilter = it.id; renderPanel(panel, state.viewId); }
                    });
                    return;
                }
                if (e.target.closest('#btn-advisors-refresh')) {
                    modalCtx?.setLoading(true);
                    await AdvisorService.loadRemoteNotifications();
                    modalCtx?.setLoading(false);
                    renderPanel(panel, state.viewId);
                    modalCtx?.notifyHeader('success', 'Diagnósticos y notificaciones actualizados.', 2500);
                    return;
                }
                if (e.target.closest('#btn-advisors-export')) {
                    const list = getViewItems();
                    DrilldownMenu.open({
                        triggerEl: e.target.closest('#btn-advisors-export'),
                        title: 'Exportar hallazgos',
                        items: [
                            { id: 'csv', label: 'Exportar CSV', icon: 'bi-filetype-csv' },
                            { id: 'json', label: 'Exportar JSON', icon: 'bi-filetype-json' },
                            { id: 'md', label: 'Copiar resumen Markdown', icon: 'bi-markdown' }
                        ],
                        onSelect: async (it) => {
                            if (it.id === 'json') downloadBlob('buca-advisors.json', JSON.stringify(list, null, 2), 'application/json');
                            else if (it.id === 'csv') {
                                const csv = ['title,category,severity,entity,status,description', ...list.map(x => [x.title, x.category, x.severity, x.entity, x.status, x.desc].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','))].join('\n');
                                downloadBlob('buca-advisors.csv', csv, 'text/csv;charset=utf-8;');
                            } else if (navigator.clipboard?.writeText) {
                                const md = list.map(x => `- **[${x.severityLabel}]** ${x.title} (${x.entity}): ${x.desc}`).join('\n');
                                await navigator.clipboard.writeText(md);
                            }
                            modalCtx?.notifyHeader('success', 'Exportación completada.', 2500);
                        }
                    });
                    return;
                }
                if (e.target.closest('#btn-advisors-prompt-menu')) {
                    const sel = getViewItems().find(a => a.id === state.selectedId);
                    if (!sel) return;
                    DrilldownMenu.open({
                        triggerEl: e.target.closest('#btn-advisors-prompt-menu'),
                        title: 'Asistente IA',
                        items: [
                            { id: 'copy', label: 'Copiar prompt', icon: 'bi-clipboard' },
                            { id: 'copilot', label: 'Abrir BUCA AI Copilot', icon: 'bi-stars' }
                        ],
                        onSelect: async (it) => {
                            if (it.id === 'copy' && navigator.clipboard?.writeText) {
                                await navigator.clipboard.writeText(sel.prompt);
                                modalCtx?.notifyHeader('success', 'Prompt copiado al portapapeles.', 2500);
                            } else if (it.id === 'copilot') eventBus.emit('ui:open_ai_assistant');
                        }
                    });
                    return;
                }
                if (e.target.closest('#btn-advisors-archive-one')) {
                    await AdvisorService.markAsRead(e.target.closest('#btn-advisors-archive-one').dataset.id);
                    renderPanel(panel, state.viewId);
                    return;
                }
                if (e.target.closest('#btn-advisors-load-more')) {
                    await AdvisorService.loadMoreRemoteNotifications();
                    renderPanel(panel, state.viewId);
                }
                if (e.target.closest('.btn-advisors-docs-link')) {
                    modalCtx?.notifyHeader('info', 'Documentación disponible en docs.buca.ai → Centro de Asesores', 4000);
                }
            }, { signal });
        };

        const searchHtml = renderField({
            id: 'advisors-header-search',
            type: 'search',
            placeholder: 'Buscar hallazgo, entidad o tabla...',
            icon: 'bi-search',
            kbd: '/',
            className: 'mb-0'
        });

        const docsBtn = renderButton({
            variant: 'outline',
            size: 'sm',
            iconLeft: 'bi-book',
            label: 'Docs',
            id: 'btn-advisors-docs'
        });

        modalServiceV2.showModal({
            id: 'advisors-modal', scope: 'global', size: 'full', layout: 'nav-left', mobileMode: 'fullscreen',
            header: {
                left: { icon: 'bi-lightbulb-fill', title: 'Centro de Asesores', subtitle: 'Salud, Seguridad, Rendimiento y Notificaciones en vivo' },
                center: { html: searchHtml },
                right: { html: docsBtn, showGlobalControls: { ai: true, help: true, resize: true, more: false } }
            },
            body: {
                activeView: state.viewId,
                preserveState: false,
                navHeaderHtml: `
                    <div class="advisors-nav-promo">
                        <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill mb-1.5">NUEVO</span>
                        <div class="fw-bold x-small text-main mb-1">Centro de Asesores BENE</div>
                        <p class="x-small text-muted mb-2 lh-sm">Diagnósticos en tiempo real de salud, seguridad RLS y rendimiento BENE.</p>
                        ${renderButton({ id: 'btn-advisors-nav-promo', variant: 'outline', size: 'sm', label: 'Ver novedades', className: 'w-100' })}
                    </div>
                `,
                navSectionLabel: 'Asesores',
                views: NAV_VIEWS.map(v => ({
                    id: v.id,
                    label: v.label,
                    icon: v.icon,
                    render: () => '<div class="advisors-view-mount"></div>',
                    onEnter: ({ panel, signal }) => {
                        state.viewId = v.id;
                        renderPanel(panel, v.id);
                        bindPanelEvents(panel, signal);
                        const unsub = eventBus.on('notifications:updated', () => renderPanel(panel, state.viewId));
                        signal.addEventListener('abort', () => unsub?.(), { once: true });
                    }
                }))
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Atajos: 1 Errores · 2 Advertencias · 3 Info · / Buscar · R Actualizar', 4500),
            onOpen: (ctx) => {
                modalCtx = ctx;
                const searchInput = $id('advisors-header-search');
                if (searchInput) {
                    $on(searchInput, 'input', () => {
                        state.search = searchInput.value;
                        const activePanel = ctx.contentEl;
                        if (activePanel) renderPanel(activePanel, state.viewId);
                    }, { signal: ctx.signal });
                }
                $on(ctx.modalEl, 'click', async (e) => {
                    if (e.target.closest('#btn-advisors-mark-all')) {
                        await AdvisorService.clearNotifications();
                        ctx.notifyHeader('success', 'Notificaciones archivadas.', 2500);
                    }
                    if (e.target.closest('#btn-advisors-docs, #btn-advisors-nav-promo')) {
                        const isPromo = Boolean(e.target.closest('#btn-advisors-nav-promo'));
                        $mount(ctx.contentEl, `
                            <div class="p-3 rounded-3 border bg-surface">
                                <div class="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom">
                                    <h6 class="fw-bold mb-0 text-main"><i class="bi bi-book text-primary me-2"></i>${isPromo ? 'Novedades del Centro de Asesores' : 'Documentación & Arquitectura BENE'}</h6>
                                    ${renderButton({ id: 'btn-advisors-back-from-docs', variant: 'outline', size: 'sm', iconLeft: 'bi-arrow-left', label: 'Volver a la tabla' })}
                                </div>
                                <div class="small text-muted lh-base">
                                    <p class="mb-2"><strong>Aislamiento Multi-Tenant (RLS):</strong> Políticas evaluadas en O(1) mediante <code>(SELECT auth.uid())</code> en todas las tablas operativas.</p>
                                    <p class="mb-2"><strong>Seguridad AAL2 &amp; PIN:</strong> Autenticación TOTP RFC 6238 en Supabase Auth y PIN operativo derivado con PBKDF2-SHA256.</p>
                                    <p class="mb-0"><strong>Motor Gráfico BENE (Balanced Effect Neural Engine):</strong> Calibración dinámica L0–L3 con respaldo sólido automático.</p>
                                </div>
                            </div>
                        `);
                    }
                    if (e.target.closest('#btn-advisors-back-from-docs')) {
                        renderPanel(ctx.contentEl, state.viewId);
                    }
                }, { signal: ctx.signal });
                $on(ctx.modalEl, 'keydown', (e) => {
                    const tag = document.activeElement?.tagName;
                    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
                    if (e.key === '/') { e.preventDefault(); searchInput?.focus(); }
                    else if (e.key === '1') { state.sevTab = 'errors'; renderPanel(ctx.contentEl, state.viewId); }
                    else if (e.key === '2') { state.sevTab = 'warnings'; renderPanel(ctx.contentEl, state.viewId); }
                    else if (e.key === '3') { state.sevTab = 'info'; renderPanel(ctx.contentEl, state.viewId); }
                    else if (e.key.toLowerCase() === 'r') { $id('btn-advisors-refresh')?.click(); }
                    else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.closest('[data-advisor-id]')) {
                        e.preventDefault();
                        document.activeElement.closest('[data-advisor-id]').click();
                    }
                }, { signal: ctx.signal });
            }
        });
    }
};

export default AdvisorsModal;
