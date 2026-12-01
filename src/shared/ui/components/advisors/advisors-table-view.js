/**
 * @fileoverview advisors-table-view - Vista tabular de Advisors estilo Supabase con sub-tabs y detalle lateral
 * @module shared/ui/components/advisors/advisors-table-view
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

const SEVERITY_TABS = [
    { id: 'errors', label: 'Errores', unit: 'errores', icon: 'bi-flag-fill', tone: 'danger', tip: 'Cambiar a Errores (1)', info: 'Fallos críticos o de seguridad que requieren atención inmediata.' },
    { id: 'warnings', label: 'Advertencias', unit: 'advertencias', icon: 'bi-flag-fill', tone: 'warning', tip: 'Cambiar a Advertencias (2)', info: 'Recomendaciones preventivas y hallazgos de auditoría.' },
    { id: 'info', label: 'Información', unit: 'sugerencias', icon: 'bi-flag-fill', tone: 'success', tip: 'Cambiar a Información (3)', info: 'Estado óptimo, sugerencias y avisos informativos.' }
];

export function mapSeverityBucket(severity) {
    if (severity === 'error') return 'errors';
    if (severity === 'warning') return 'warnings';
    return 'info';
}

export function renderAdvisorsView({
    items = [],
    counts = { errors: 0, warnings: 0, info: 0 },
    activeSeverityTab = 'errors',
    statusFilter = 'all',
    selectedItem = null,
    hasMore = false
} = {}) {
    const tabsHtml = SEVERITY_TABS.map((t) => {
        const active = t.id === activeSeverityTab;
        const count = counts[t.id] || 0;
        return `
            <button
                type="button"
                class="advisors-sev-tab ${active ? 'is-active' : ''}"
                data-sev-tab="${t.id}"
                data-tone="${t.tone}"
                data-tooltip="${escapeHTML(t.tip)}"
                aria-selected="${active}"
            >
                <div class="d-flex align-items-center gap-1.5">
                    <i class="bi ${t.icon} text-${t.tone}" aria-hidden="true"></i>
                    <span class="fw-semibold">${escapeHTML(t.label)}</span>
                    <i class="bi bi-info-circle text-muted advisors-sev-tab__info" data-tooltip="${escapeHTML(t.info)}" aria-hidden="true"></i>
                </div>
                <span class="advisors-sev-tab__count">${count} ${count === 1 ? t.unit.replace(/e?s$/, '') : t.unit}</span>
            </button>
        `;
    }).join('');

    const filterBtn = renderButton({
        id: 'btn-advisors-filter',
        variant: statusFilter !== 'all' ? 'primary' : 'outline',
        size: 'sm',
        iconLeft: 'bi-funnel',
        iconRight: 'bi-chevron-down',
        label: statusFilter === 'unread' ? 'Estado: No leído' : (statusFilter === 'archived' ? 'Estado: Archivado' : 'Filtro')
    });

    const refreshBtn = renderButton({
        id: 'btn-advisors-refresh',
        variant: 'outline',
        size: 'sm',
        iconLeft: 'bi-arrow-clockwise',
        label: 'Actualizar',
        attrs: { 'data-tooltip': 'Recargar diagnósticos y notificaciones [R]' }
    });

    const exportBtn = renderButton({
        id: 'btn-advisors-export',
        variant: 'outline',
        size: 'sm',
        iconLeft: 'bi-download',
        iconRight: 'bi-chevron-down',
        label: 'Exportar'
    });

    const rowsHtml = items.map((adv) => {
        const isSelected = selectedItem && selectedItem.id === adv.id;
        const iconCls = adv.severity === 'error'
            ? 'bi-x-octagon-fill text-danger'
            : (adv.severity === 'warning' ? 'bi-shield-exclamation text-warning' : (adv.severity === 'success' ? 'bi-shield-check text-success' : 'bi-info-circle text-primary'));
        const statusBadge = adv.status === 'unread'
            ? '<span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill">No leído</span>'
            : '<span class="badge bg-secondary-subtle text-secondary border rounded-pill">Archivado</span>';

        return `
            <tr class="advisors-row ${isSelected ? 'is-selected' : ''}" data-advisor-id="${escapeHTML(adv.id)}" tabindex="0">
                <td>
                    <div class="d-flex align-items-center gap-2 min-w-0">
                        <i class="bi ${iconCls} flex-shrink-0" aria-hidden="true"></i>
                        <span class="fw-semibold text-main text-truncate">${escapeHTML(adv.title)}</span>
                    </div>
                </td>
                <td>
                    <span class="badge bg-body-tertiary text-main border font-monospace">
                        <i class="bi ${escapeHTML(adv.entityIcon || 'bi-shield')} me-1"></i>${escapeHTML(adv.entity)}
                    </span>
                </td>
                <td class="text-muted small">${escapeHTML(adv.desc)}</td>
                <td class="text-end">${statusBadge}</td>
            </tr>
        `;
    }).join('');

    const emptyHtml = `
        <div class="ui-modal__state py-5">
            <i class="bi bi-check2-circle ui-modal__state-icon text-success" aria-hidden="true"></i>
            <h3 class="ui-modal__state-title">Sin hallazgos en esta vista</h3>
            <p class="ui-modal__state-sub">No se detectaron avisos para la categoría y filtros seleccionados.</p>
        </div>
    `;

    const detailHtml = selectedItem ? renderAdvisorDetailPane(selectedItem) : '';

    return `
        <div class="advisors-workspace ${selectedItem ? 'has-detail' : ''}">
            <div class="advisors-main">
                <div class="advisors-sev-tabs" role="tablist">${tabsHtml}</div>
                <div class="advisors-toolbar">
                    <div class="d-flex align-items-center gap-2 flex-wrap">${filterBtn}</div>
                    <div class="d-flex align-items-center gap-2">${refreshBtn}${exportBtn}</div>
                </div>
                <div class="advisors-table-wrap">
                    ${items.length > 0 ? `
                        <table class="table table-hover align-middle mb-0 advisors-table">
                            <thead>
                                <tr>
                                    <th>Tipo de hallazgo</th>
                                    <th>Entidad / elemento</th>
                                    <th>Descripción</th>
                                    <th class="text-end">Estado</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    ` : emptyHtml}
                    ${hasMore ? `
                        <div class="p-3 text-center border-top">
                            ${renderButton({ id: 'btn-advisors-load-more', variant: 'ghost', size: 'sm', pill: true, iconLeft: 'bi-plus-circle', label: 'Cargar más notificaciones' })}
                        </div>
                    ` : ''}
                </div>
            </div>
            ${detailHtml}
        </div>
    `;
}

function renderAdvisorDetailPane(adv) {
    const resolveTabAttr = adv.resolveTab ? `data-tab="${escapeHTML(adv.resolveTab)}"` : '';
    const canArchive = adv.isRemote && adv.status === 'unread';

    return `
        <aside class="advisors-detail-pane" aria-label="Detalle del hallazgo">
            <div class="d-flex align-items-start justify-content-between gap-2 pb-3 mb-3 border-bottom">
                <div class="min-w-0">
                    <div class="fw-bold text-main lh-sm mb-1">${escapeHTML(adv.title)}</div>
                    <div class="x-small text-muted">${escapeHTML(adv.category)} &middot; ${escapeHTML(adv.entity)}</div>
                </div>
                <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
                    <span class="badge advisor-severity-badge severity-${escapeHTML(adv.severity)} rounded-pill font-monospace">${escapeHTML(adv.severityLabel)}</span>
                    <button type="button" class="ui-modal__icon-btn" id="btn-advisors-close-detail" aria-label="Cerrar detalle"><i class="bi bi-x-lg"></i></button>
                </div>
            </div>

            <div class="mb-3">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Entidad</span>
                <span class="badge bg-body-tertiary text-main border rounded-2 px-2.5 py-1.5 font-monospace">
                    <i class="bi ${escapeHTML(adv.entityIcon || 'bi-shield')} me-1.5"></i>${escapeHTML(adv.entity)}
                </span>
            </div>

            ${adv.issue ? `
                <div class="mb-3">
                    <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Problema / Hallazgo</span>
                    <p class="small text-main mb-0 lh-base">${escapeHTML(adv.issue)}</p>
                </div>
            ` : ''}

            <div class="mb-3">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Descripción</span>
                <p class="small text-muted mb-0 lh-base">${escapeHTML(adv.desc)}</p>
            </div>

            <div class="pt-3 border-top">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-2">Resolución</span>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-2.5">
                    <div class="btn-group btn-group-sm" role="group">
                        <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-1.5 fw-semibold" data-action="ui:open_ai_assistant">
                            <i class="bi bi-stars"></i> Consultar Asistente
                        </button>
                        <button type="button" class="btn btn-primary px-2 border-start border-white border-opacity-25" id="btn-advisors-prompt-menu" aria-label="Opciones de prompt">
                            <i class="bi bi-chevron-down"></i>
                        </button>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-secondary fw-semibold" data-action="${escapeHTML(adv.resolveAction || 'ui:open_activity_log')}" ${resolveTabAttr}>
                        ${escapeHTML(adv.resolveLabel || 'Configuración')}
                    </button>
                    ${canArchive ? `
                        <button type="button" class="btn btn-sm btn-outline-success fw-semibold" id="btn-advisors-archive-one" data-id="${escapeHTML(adv.id)}">
                            <i class="bi bi-check2 me-1"></i>Archivar
                        </button>
                    ` : ''}
                </div>
                <button type="button" class="btn btn-link btn-sm p-0 x-small text-primary text-decoration-none d-inline-flex align-items-center gap-1 btn-advisors-docs-link">
                    Más información <i class="bi bi-box-arrow-up-right"></i>
                </button>
            </div>
        </aside>
    `;
}
