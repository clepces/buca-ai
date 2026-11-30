/**
 * @fileoverview advisor-panel-view - Plantillas de lista, filtros multi-selección y detalle para AdvisorPanel
 * @module shared/ui/components/header/advisor-panel-view
 */
import { escapeHTML } from '@/shared/utils/security.js';

const FILTER_DEFS = {
    category: {
        title: 'Categoría',
        align: 'start',
        items: [
            { id: 'Security', label: 'Seguridad' },
            { id: 'Performance', label: 'Rendimiento' },
            { id: 'Health', label: 'Salud / Sistema' }
        ]
    },
    status: {
        title: 'Estado',
        align: 'center',
        items: [
            { id: 'unread', label: 'No leído' },
            { id: 'archived', label: 'Archivado' }
        ]
    },
    severity: {
        title: 'Gravedad',
        align: 'end',
        items: [
            { id: 'error', label: 'Error / Crítico' },
            { id: 'warning', label: 'Auditoría / Warning' },
            { id: 'info', label: 'Información' },
            { id: 'success', label: 'Óptimo' }
        ]
    }
};

function renderFilterPopover(type, activeSet) {
    const cfg = FILTER_DEFS[type] || FILTER_DEFS.category;
    return `
        <div class="advisor-filter-popover shadow-lg" data-align="${cfg.align}" role="listbox" aria-multiselectable="true" aria-label="${cfg.title}">
            <span class="x-small fw-bold text-muted text-uppercase d-block mb-2">${cfg.title}</span>
            <div class="d-flex flex-column gap-1 mb-2">
                ${cfg.items.map(opt => {
                    const checked = activeSet.has(opt.id);
                    return `
                        <button type="button" role="option" aria-selected="${checked}" class="btn btn-sm w-100 justify-content-start text-start py-1.5 px-2.5 rounded-2 border-0 x-small d-flex align-items-center gap-2 ${checked ? 'bg-primary-subtle text-primary fw-semibold' : 'text-main bg-subtle'}" data-action="advisor:toggle_filter_option" data-type="${type}" data-value="${opt.id}">
                            <i class="bi ${checked ? 'bi-check-square-fill text-primary' : 'bi-square text-muted'}"></i>
                            <span>${opt.label}</span>
                        </button>
                    `;
                }).join('')}
            </div>
            <div class="d-flex justify-content-between align-items-center pt-2 border-top">
                <button type="button" class="btn btn-link text-muted p-0 x-small text-decoration-none" data-action="advisor:clear_filter_group" data-type="${type}">Limpiar</button>
                <button type="button" class="btn btn-sm btn-primary py-0.5 px-2.5 x-small rounded-pill" data-action="advisor:toggle_filter" data-filter="${type}">Listo</button>
            </div>
        </div>
    `;
}

function renderFilterChip(type, label, count, isOpen) {
    return `
        <button type="button" class="advisor-filter-chip ${count > 0 ? 'is-active' : ''}" data-action="advisor:toggle_filter" data-filter="${type}" aria-expanded="${isOpen}">
            <span>${label}${count > 0 ? `: ${count}` : ''}</span>
            <i class="bi bi-chevron-down advisor-filter-chevron"></i>
        </button>
    `;
}

export function renderAdvisorListView({ advisors = [], filters, openFilter }) {
    const hasFilters = filters.category.size > 0 || filters.status.size > 0 || filters.severity.size > 0;

    return `
        <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2">
                <i class="bi bi-lightbulb-fill text-warning fs-5"></i>
                <span class="fw-bold small text-main">Advisor Center</span>
                <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0.5 x-small text-uppercase">${advisors.length} ${advisors.length === 1 ? 'Activo' : 'Activos'}</span>
            </div>
            <button type="button" class="btn-close-panel btn btn-sm p-0 text-muted" data-action="header:close_all_panels" aria-label="Cerrar panel">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <div class="advisor-filter-bar px-3 py-2 border-bottom bg-subtle d-flex align-items-center gap-1.5 position-relative">
            ${renderFilterChip('category', 'Categoría', filters.category.size, openFilter === 'category')}
            ${renderFilterChip('status', 'Estado', filters.status.size, openFilter === 'status')}
            ${renderFilterChip('severity', 'Gravedad', filters.severity.size, openFilter === 'severity')}
            ${hasFilters ? '<button type="button" class="btn btn-link btn-sm p-0 ms-auto x-small text-muted text-decoration-none" data-action="advisor:clear_filters" title="Limpiar filtros"><i class="bi bi-x-circle"></i></button>' : ''}
            ${openFilter ? renderFilterPopover(openFilter, filters[openFilter]) : ''}
        </div>
        ${openFilter ? '<div class="advisor-popover-scrim" data-action="advisor:dismiss_popover"></div>' : ''}

        <div class="advisor-list p-2 buca-scroll-area max-h-350" id="advisor-items-container">
            ${advisors.length === 0 ? `
                <div class="p-4 text-center text-muted small">
                    <i class="bi bi-funnel fs-3 text-muted d-block mb-1.5"></i>
                    <div class="fw-semibold text-main mb-1">Sin avisos para estos filtros</div>
                    <div class="x-small text-muted mb-2.5">Ajusta o limpia los filtros activos para ver los registros.</div>
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 x-small" data-action="advisor:clear_filters">Limpiar filtros</button>
                </div>
            ` : advisors.map(adv => `
                <button type="button" class="advisor-card w-100 text-start p-2.5 rounded-3 border mb-2 cursor-pointer transition-all bg-transparent" data-action="advisor:show_detail" data-id="${escapeHTML(adv.id)}">
                    <div class="d-flex align-items-start gap-2.5">
                        <div class="advisor-shield-icon flex-shrink-0 mt-0.5 ${adv.severity === 'error' ? 'text-danger' : (adv.severity === 'warning' ? 'text-warning' : (adv.severity === 'success' ? 'text-success' : 'text-primary'))}">
                            <i class="bi ${adv.severity === 'success' ? 'bi-shield-fill-check' : (adv.severity === 'error' ? 'bi-x-octagon-fill' : (adv.severity === 'warning' ? 'bi-exclamation-triangle-fill' : 'bi-info-circle-fill'))} fs-5"></i>
                        </div>
                        <div class="flex-grow-1 min-w-0">
                            <div class="d-flex align-items-start justify-content-between gap-2 mb-0.5">
                                <span class="d-block fw-bold text-main small lh-sm line-clamp-2">${escapeHTML(adv.title)}</span>
                                <span class="badge advisor-severity-badge severity-${escapeHTML(adv.severity)} rounded-pill font-monospace flex-shrink-0 mt-0.5">${escapeHTML(adv.severityLabel)}</span>
                            </div>
                            <span class="d-block text-muted x-small mb-1 text-truncate">${escapeHTML(adv.entity)}</span>
                            <p class="x-small text-muted mb-0 lh-sm line-clamp-2">${escapeHTML(adv.desc)}</p>
                        </div>
                        <i class="bi bi-chevron-right text-muted x-small mt-1 flex-shrink-0"></i>
                    </div>
                </button>
            `).join('')}
        </div>

        <div class="p-2.5 bg-subtle border-top d-flex justify-content-between align-items-center">
            <span class="x-small text-muted">Auditoría en tiempo real</span>
            <button type="button" class="btn btn-sm btn-link text-primary p-0 x-small fw-semibold text-decoration-none" data-action="ui:open_advisors_modal">
                Ver registro completo <i class="bi bi-arrow-right ms-0.5"></i>
            </button>
        </div>
    `;
}

export function renderAdvisorDetailView(adv) {
    const resolveTabAttr = adv.resolveTab ? `data-tab="${escapeHTML(adv.resolveTab)}"` : '';
    const canMarkRead = adv.isRemote && adv.status === 'unread';

    return `
        <div class="px-3 py-2.5 border-bottom d-flex align-items-start justify-content-between gap-2">
            <div class="d-flex align-items-start gap-2 min-w-0">
                <button type="button" class="btn btn-sm p-0 text-muted mt-0.5 flex-shrink-0" data-action="advisor:back_to_list" title="Volver a la lista" aria-label="Volver a la lista">
                    <i class="bi bi-chevron-left fs-6"></i>
                </button>
                <div class="min-w-0">
                    <div class="fw-bold small text-main lh-sm line-clamp-2">${escapeHTML(adv.title)}</div>
                    <div class="x-small text-muted text-truncate">${escapeHTML(adv.entity)}</div>
                </div>
            </div>
            <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
                <span class="badge advisor-severity-badge severity-${escapeHTML(adv.severity)} rounded-pill font-monospace">${escapeHTML(adv.severityLabel)}</span>
                <button type="button" class="btn-close-panel btn btn-sm p-0 text-muted" data-action="header:close_all_panels" aria-label="Cerrar panel">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
        </div>

        <div class="advisor-detail-content p-3 buca-scroll-area max-h-350">
            <div class="mb-2.5">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Entidad</span>
                <span class="badge bg-body-tertiary text-main border rounded-2 px-2 py-1 font-monospace x-small">
                    <i class="bi ${escapeHTML(adv.entityIcon || 'bi-shield')} me-1"></i>${escapeHTML(adv.entity)}
                </span>
            </div>

            ${adv.issue ? `
                <div class="mb-2.5">
                    <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Hallazgo</span>
                    <p class="x-small text-main mb-0 lh-base">${escapeHTML(adv.issue)}</p>
                </div>
            ` : ''}

            <div class="mb-3">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Descripción</span>
                <p class="x-small text-muted mb-0 lh-base">${escapeHTML(adv.desc)}</p>
            </div>

            <div class="pt-2.5 border-top">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-2">Resolución</span>
                <div class="d-flex flex-wrap align-items-center gap-1.5 mb-2">
                    <div class="btn-group btn-group-sm" role="group" aria-label="Asistente IA">
                        <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-1 x-small fw-semibold px-2.5" data-action="ui:open_ai_assistant">
                            <i class="bi bi-stars"></i> Asistente
                        </button>
                        <button type="button" class="btn btn-primary px-1.5 border-start border-white border-opacity-25" data-action="advisor:copy_prompt_menu" aria-label="Más opciones de asistente" title="Copiar prompt">
                            <i class="bi bi-chevron-down advisor-filter-chevron"></i>
                        </button>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 x-small fw-semibold px-2.5" data-action="${escapeHTML(adv.resolveAction || 'ui:open_advisors_modal')}" ${resolveTabAttr}>
                        ${escapeHTML(adv.resolveLabel || 'Configuración')}
                    </button>
                    ${canMarkRead ? `
                        <button type="button" class="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1 x-small fw-semibold px-2" data-action="notifications:mark_as_read" data-id="${escapeHTML(adv.id)}" title="Archivar aviso">
                            <i class="bi bi-check2"></i> Archivar
                        </button>
                    ` : ''}
                </div>
                <button type="button" class="btn btn-link btn-sm p-0 x-small text-primary text-decoration-none d-inline-flex align-items-center gap-1" data-action="ui:open_docs">
                    Más información <i class="bi bi-box-arrow-up-right advisor-filter-chevron"></i>
                </button>
            </div>
        </div>
    `;
}
