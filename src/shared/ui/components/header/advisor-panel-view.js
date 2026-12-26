/**
 * @fileoverview advisor-panel-view - Plantillas de lista, filtros multi-selección y detalle para AdvisorPanel
 * @module shared/ui/components/header/advisor-panel-view
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

const FILTER_DEFS = {
    category: {
        title: 'Filtrar por categoría',
        align: 'start',
        items: [
            { id: 'Security', label: 'Seguridad', dotClass: 'bg-danger' },
            { id: 'Performance', label: 'Rendimiento', dotClass: 'bg-info' },
            { id: 'Health', label: 'Salud / Sistema', dotClass: 'bg-success' }
        ]
    },
    status: {
        title: 'Filtrar por estado',
        align: 'center',
        items: [
            { id: 'unread', label: 'No leído', dotClass: 'bg-primary' },
            { id: 'archived', label: 'Archivado', dotClass: 'bg-secondary' }
        ]
    },
    severity: {
        title: 'Filtrar por gravedad',
        align: 'end',
        items: [
            { id: 'error', label: 'Error / Crítico', dotClass: 'bg-danger' },
            { id: 'warning', label: 'Auditoría / Warning', dotClass: 'bg-warning' },
            { id: 'info', label: 'Información', dotClass: 'bg-info' },
            { id: 'success', label: 'Óptimo', dotClass: 'bg-success' }
        ]
    }
};

function renderFilterPopover(type, activeSet) {
    const cfg = FILTER_DEFS[type] || FILTER_DEFS.category;
    return `
        <div class="advisor-filter-popover shadow-lg" data-align="${cfg.align}" role="listbox" aria-multiselectable="true" aria-label="${cfg.title}">
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="x-small fw-bold text-muted text-uppercase">${cfg.title}</span>
                ${activeSet.size > 0 ? `<span class="badge bg-primary-subtle text-primary rounded-pill x-small">${activeSet.size}</span>` : ''}
            </div>
            <div class="d-flex flex-column gap-1 mb-2">
                ${cfg.items.map(opt => {
                    const checked = activeSet.has(opt.id);
                    return renderButton({
                        variant: 'ghost',
                        size: 'xs',
                        iconLeft: checked ? 'bi-check-square-fill' : 'bi-square',
                        label: opt.label,
                        action: 'advisor:toggle_filter_option',
                        className: `w-100 justify-content-start text-start rounded-2 ${checked ? 'bg-primary-subtle text-primary fw-semibold' : 'text-main'}`,
                        attrs: { role: 'option', 'aria-selected': String(checked), 'data-type': type, 'data-value': opt.id }
                    });
                }).join('')}
            </div>
            <div class="d-flex justify-content-between align-items-center pt-2 border-top">
                ${renderButton({ variant: 'ghost', size: 'xs', label: 'Limpiar', action: 'advisor:clear_filter_group', className: 'px-2', attrs: { 'data-type': type } })}
                ${renderButton({ variant: 'primary', size: 'xs', pill: true, label: 'Listo', action: 'advisor:toggle_filter', attrs: { 'data-filter': type } })}
            </div>
        </div>
    `;
}

function renderFilterChip(type, label, count, isOpen) {
    return `
        <button type="button" class="advisor-filter-chip ${count > 0 ? 'is-active' : ''}" data-action="advisor:toggle_filter" data-filter="${type}" aria-expanded="${isOpen}" data-tooltip="Filtrar por ${label.toLowerCase()}">
            <span>${label}${count > 0 ? `: ${count}` : ''}</span>
            <i class="bi bi-chevron-down advisor-filter-chevron"></i>
        </button>
    `;
}

const MAX_PANEL_ITEMS = 6;

function groupRepeatedAdvisors(advisors = []) {
    const map = new Map();
    for (const adv of advisors) {
        const key = `${adv.title}|${adv.entity}|${adv.severity}`;
        const existing = map.get(key);
        if (existing) {
            existing._repeatCount = (existing._repeatCount || 1) + 1;
        } else {
            map.set(key, { ...adv, _repeatCount: 1 });
        }
    }
    return Array.from(map.values());
}

export function renderAdvisorListView({ advisors = [], filters, openFilter }) {
    const hasFilters = filters.category.size > 0 || filters.status.size > 0 || filters.severity.size > 0;
    const grouped = groupRepeatedAdvisors(advisors);
    const visible = grouped.slice(0, MAX_PANEL_ITEMS);

    return `
        <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
            <div class="d-flex align-items-center gap-2">
                <i class="bi bi-lightbulb-fill text-warning fs-5"></i>
                <span class="fw-bold small text-main">Advisor Center</span>
                <span class="badge bg-primary-subtle text-primary rounded-pill px-2 py-0.5 x-small text-uppercase">${advisors.length} ${advisors.length === 1 ? 'Activo' : 'Activos'}</span>
            </div>
            ${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-x-lg', action: 'header:close_all_panels', ariaLabel: 'Cerrar panel', className: 'btn-close-panel p-1' })}
        </div>

        <div class="advisor-filter-bar px-3 py-2 border-bottom bg-subtle d-flex align-items-center gap-1.5 position-relative">
            ${renderFilterChip('category', 'Categoría', filters.category.size, openFilter === 'category')}
            ${renderFilterChip('status', 'Estado', filters.status.size, openFilter === 'status')}
            ${renderFilterChip('severity', 'Gravedad', filters.severity.size, openFilter === 'severity')}
            ${hasFilters ? renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-x-circle', action: 'advisor:clear_filters', title: 'Limpiar filtros', ariaLabel: 'Limpiar filtros', className: 'ms-auto p-1' }) : ''}
            ${openFilter ? renderFilterPopover(openFilter, filters[openFilter]) : ''}
        </div>
        ${openFilter ? '<div class="advisor-popover-scrim" data-action="advisor:dismiss_popover"></div>' : ''}

        <div class="advisor-list advisor-list--fixed p-2 buca-scroll-area" id="advisor-items-container">
            ${visible.length === 0 ? `
                <div class="h-100 p-4 d-flex flex-column align-items-center justify-content-center text-center text-muted small">
                    <i class="bi bi-funnel fs-3 text-muted d-block mb-1.5"></i>
                    <div class="fw-semibold text-main mb-1">Sin avisos para estos filtros</div>
                    <div class="x-small text-muted mb-2.5">Ajusta o limpia los filtros activos para ver los registros.</div>
                    ${renderButton({ variant: 'outline', size: 'xs', pill: true, label: 'Limpiar filtros', action: 'advisor:clear_filters' })}
                </div>
            ` : visible.map(adv => `
                <button type="button" class="advisor-card w-100 text-start p-2.5 rounded-3 border mb-2 cursor-pointer transition-all bg-transparent" data-action="advisor:show_detail" data-id="${escapeHTML(adv.id)}">
                    <div class="d-flex align-items-start gap-2.5">
                        <div class="advisor-shield-icon flex-shrink-0 mt-0.5 ${adv.severity === 'error' ? 'text-danger' : (adv.severity === 'warning' ? 'text-warning' : (adv.severity === 'success' ? 'text-success' : 'text-primary'))}">
                            <i class="bi ${adv.severity === 'success' ? 'bi-shield-fill-check' : (adv.severity === 'error' ? 'bi-x-octagon-fill' : (adv.severity === 'warning' ? 'bi-exclamation-triangle-fill' : 'bi-info-circle-fill'))} fs-5"></i>
                        </div>
                        <div class="flex-grow-1 min-w-0">
                            <div class="d-flex align-items-start justify-content-between gap-2 mb-0.5">
                                <span class="d-block fw-bold text-main small lh-sm line-clamp-2">${escapeHTML(adv.title)}${adv._repeatCount > 1 ? ` <span class="badge bg-secondary-subtle text-muted rounded-pill x-small ms-1">×${adv._repeatCount}</span>` : ''}</span>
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
            <span class="x-small text-muted">${grouped.length > MAX_PANEL_ITEMS ? `Mostrando ${visible.length} de ${grouped.length} grupos` : 'Auditoría en tiempo real'}</span>
            ${renderButton({ variant: 'ghost', size: 'xs', label: 'Ver registro completo', iconRight: 'bi-arrow-right', action: 'ui:open_advisors_modal', className: 'text-primary px-2' })}
        </div>
    `;
}

export function renderAdvisorDetailView(adv) {
    const canMarkRead = adv.isRemote && adv.status === 'unread';

    return `
        <div class="px-3 py-2.5 border-bottom d-flex align-items-start justify-content-between gap-2">
            <div class="d-flex align-items-start gap-2 min-w-0">
                ${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-left', action: 'advisor:back_to_list', title: 'Volver a la lista', ariaLabel: 'Volver a la lista', className: 'p-1 flex-shrink-0' })}
                <div class="min-w-0">
                    <div class="fw-bold small text-main lh-sm line-clamp-2">${escapeHTML(adv.title)}</div>
                    <div class="x-small text-muted text-truncate">${escapeHTML(adv.entity)}</div>
                </div>
            </div>
            <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
                <span class="badge advisor-severity-badge severity-${escapeHTML(adv.severity)} rounded-pill font-monospace">${escapeHTML(adv.severityLabel)}</span>
                ${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-x-lg', action: 'header:close_all_panels', ariaLabel: 'Cerrar panel', className: 'btn-close-panel p-1' })}
            </div>
        </div>

        <div class="advisor-detail-content advisor-list--fixed p-3 buca-scroll-area d-flex flex-column gap-2.5">
            <div class="d-flex align-items-center justify-content-between gap-2">
                <span class="text-muted x-small fw-bold text-uppercase">Entidad</span>
                <span class="badge bg-body-tertiary text-main border rounded-pill px-2.5 py-1 x-small fw-semibold">
                    <i class="bi ${escapeHTML(adv.entityIcon || 'bi-bell')} me-1 text-primary" aria-hidden="true"></i>${escapeHTML(adv.entity)}
                </span>
            </div>

            ${adv.issue ? `
                <div class="p-2.5 rounded-3 border bg-body-tertiary">
                    <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Hallazgo</span>
                    <p class="x-small text-main mb-0 lh-base">${escapeHTML(adv.issue)}</p>
                </div>
            ` : ''}

            <div class="p-2.5 rounded-3 border bg-body-tertiary">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-1">Descripción</span>
                <p class="x-small text-main mb-0 lh-base">${escapeHTML(adv.desc)}</p>
            </div>

            <div class="mt-auto pt-2.5 border-top">
                <span class="d-block text-muted x-small fw-bold text-uppercase mb-2">Resolución</span>
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="d-flex flex-wrap align-items-center gap-1.5">
                        <div class="btn-group btn-group-sm" role="group" aria-label="Asistente IA">
                            ${renderButton({ variant: 'primary', size: 'xs', iconLeft: 'bi-stars', label: 'Asistente', action: 'ui:open_ai_assistant' })}
                            ${renderButton({ variant: 'primary', size: 'xs', iconLeft: 'bi-chevron-down', action: 'advisor:copy_prompt_menu', title: 'Copiar prompt', ariaLabel: 'Más opciones de asistente', className: 'px-2 border-start border-white border-opacity-25' })}
                        </div>
                        ${renderButton({ variant: 'outline', size: 'xs', label: adv.resolveLabel || 'Configuración', action: adv.resolveAction || 'ui:open_advisors_modal', attrs: adv.resolveTab ? { 'data-tab': adv.resolveTab } : {} })}
                        ${canMarkRead ? renderButton({ variant: 'outline', size: 'xs', iconLeft: 'bi-check2', label: 'Archivar', action: 'advisors:mark_as_read', title: 'Archivar aviso', className: 'text-success border-success-subtle', attrs: { 'data-id': adv.id } }) : ''}
                    </div>
                    ${renderButton({ variant: 'ghost', size: 'xs', label: 'Más info', iconRight: 'bi-box-arrow-up-right', action: 'ui:open_docs', className: 'text-primary px-2 ms-auto' })}
                </div>
            </div>
        </div>
    `;
}
