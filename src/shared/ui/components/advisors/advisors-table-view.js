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
                data-tooltip-position="top"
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
        size: 'xs',
        iconLeft: 'bi-funnel',
        iconRight: 'bi-chevron-down',
        label: statusFilter === 'unread' ? 'Estado: No leído' : (statusFilter === 'archived' ? 'Estado: Archivado' : 'Filtro')
    });

    const refreshBtn = renderButton({
        id: 'btn-advisors-refresh',
        variant: 'outline',
        size: 'xs',
        iconLeft: 'bi-arrow-clockwise',
        label: 'Actualizar',
        attrs: { 'data-tooltip': 'Recargar diagnósticos (R)', 'data-tooltip-position': 'top' }
    });

    const exportBtn = renderButton({
        id: 'btn-advisors-export',
        variant: 'outline',
        size: 'xs',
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
                    <span class="badge bg-body-tertiary text-main border font-monospace text-truncate mw-100 d-inline-block">
                        <i class="bi ${escapeHTML(adv.entityIcon || 'bi-shield')} me-1"></i>${escapeHTML(adv.entity)}
                    </span>
                </td>
                <td class="text-muted small"><span class="line-clamp-2">${escapeHTML(adv.desc)}</span></td>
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
                    ${renderButton({ id: 'btn-advisors-close-detail', variant: 'ghost', size: 'xs', iconLeft: 'bi-x-lg', ariaLabel: 'Cerrar detalle', title: 'Cerrar detalle' })}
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
                <div class="advisors-detail-actions mb-2.5">
                    <div class="btn-group btn-group-sm" role="group">
                        <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-1.5 fw-semibold" data-action="ui:open_ai_assistant">
                            <i class="bi bi-stars"></i> Consultar Asistente
                        </button>
                        <button type="button" class="btn btn-primary px-2 border-start border-white border-opacity-25" id="btn-advisors-prompt-menu" aria-label="Opciones de prompt">
                            <i class="bi bi-chevron-down"></i>
                        </button>
                    </div>
                    ${renderButton({
                        variant: 'outline',
                        size: 'sm',
                        label: adv.resolveLabel || 'Configuración',
                        action: adv.resolveAction || 'ui:open_activity_log',
                        attrs: adv.resolveTab ? { 'data-tab': adv.resolveTab } : {}
                    })}
                    ${canArchive ? renderButton({
                        id: 'btn-advisors-archive-one',
                        variant: 'outline',
                        size: 'sm',
                        iconLeft: 'bi-check2',
                        label: 'Archivar',
                        attrs: { 'data-id': adv.id }
                    }) : ''}
                    ${renderButton({
                        variant: 'outline',
                        size: 'sm',
                        iconLeft: 'bi-magic',
                        label: 'Auto-reparar IA',
                        disabled: true,
                        attrs: { 'data-tooltip': 'En desarrollo: remediación automática con IA' }
                    })}
                </div>
                ${renderButton({ variant: 'ghost', size: 'xs', iconRight: 'bi-box-arrow-up-right', label: 'Más información', className: 'text-primary px-0 btn-advisors-docs-link' })}
            </div>
        </aside>
    `;
}

export function renderAdvisorsInfoView(isPromo = false) {
    const cards = isPromo ? [
        { icon: 'bi-shield-check text-success', title: 'Asesores en Tiempo Real', badge: 'ACTIVO', desc: 'Salud, Seguridad RLS y Rendimiento BENE unificados con notificaciones reales de Supabase.' },
        { icon: 'bi-clipboard-check text-primary', title: 'Copiar Prompt para IA', badge: 'NUEVO', desc: 'Cada hallazgo genera un prompt técnico estructurado desde el menú Consultar Asistente.' },
        { icon: 'bi-stars text-secondary', title: 'Diagnóstico Predictivo IA', badge: 'EN DESARROLLO', muted: true, desc: 'Análisis automático de anomalías y auto-reparación asistida cuando el núcleo esté estabilizado.' }
    ] : [
        { icon: 'bi-diagram-3 text-primary', title: 'Aislamiento Multi-Tenant (RLS)', badge: 'POSTGRESQL', desc: 'Políticas Row Level Security evaluadas en O(1) mediante (SELECT auth.uid()) en tablas operativas.' },
        { icon: 'bi-shield-lock text-success', title: 'Seguridad AAL2 & PIN PBKDF2', badge: 'AUTH', desc: 'Autenticación TOTP RFC 6238 en Supabase Auth y PIN operativo derivado con 100,000 iteraciones.' },
        { icon: 'bi-speedometer2 text-info', title: 'BENE (Balanced Effect Neural Engine)', badge: 'MOTOR L0–L3', desc: 'Calibración automática de efectos y fallback sólido [bne-perf="L0"] para GPUs integradas.' }
    ];

    return `
        <div class="p-3 rounded-3 border bg-surface">
            <div class="d-flex align-items-center justify-content-between pb-2.5 mb-3 border-bottom flex-wrap gap-2">
                <div class="d-flex align-items-center gap-2">
                    <i class="bi ${isPromo ? 'bi-megaphone-fill text-primary' : 'bi-book text-primary'} fs-5"></i>
                    <div>
                        <h6 class="fw-bold mb-0 text-main">${isPromo ? 'Novedades del Centro de Asesores' : 'Documentación & Arquitectura BENE'}</h6>
                        <span class="x-small text-muted">Referencia técnica y estado del sistema</span>
                    </div>
                </div>
                ${renderButton({ id: 'btn-advisors-back-from-docs', variant: 'outline', size: 'sm', iconLeft: 'bi-arrow-left', label: 'Volver a la tabla' })}
            </div>
            <div class="advisors-info-grid">
                ${cards.map(c => `
                    <div class="advisors-info-card ${c.muted ? 'opacity-75' : ''}">
                        <div class="d-flex align-items-center justify-content-between gap-2 mb-1.5">
                            <span class="fw-bold small text-main d-flex align-items-center gap-1.5"><i class="bi ${c.icon}"></i>${escapeHTML(c.title)}</span>
                            <span class="badge bg-body-tertiary text-muted border rounded-pill x-small">${escapeHTML(c.badge)}</span>
                        </div>
                        <p class="x-small text-muted mb-0 lh-base">${escapeHTML(c.desc)}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}
