/**
 * @fileoverview command-center-views - Vista principal de Unidades (Cuadrícula/Lista, Paginación y Telemetría).
 * @module modules/business/components/command-center/command-center-views
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { paginateItems, renderPagination } from '@/shared/ui/templates/ui-pagination.js';
import { escapeHTML } from '@/shared/utils/security.js';

const SORT_LABELS = { recent: 'Más recientes', name: 'Nombre A–Z', status: 'Estado' };

function getFilteredAndSorted(items, query, filter, sortBy) {
    const q = String(query || '').trim().toLowerCase();
    const list = items.filter((b) => {
        const status = String(b.status || 'active').toLowerCase();
        if (filter === 'active' && status !== 'active') return false;
        if (filter === 'paused' && status !== 'paused') return false;
        if (!q) return true;
        const hay = `${b.name || ''} ${b.commercial_name || ''} ${b.rif || ''} ${b.category || ''} ${b.city || ''} ${b.state || ''}`.toLowerCase();
        return hay.includes(q);
    });
    return [...list].sort((a, b) => {
        if (sortBy === 'name') return String(a.commercial_name || a.name || '').localeCompare(String(b.commercial_name || b.name || ''));
        if (sortBy === 'status') return String(a.status || 'active').localeCompare(String(b.status || 'active'));
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
}

function renderTrend(pct, threshold = 80) {
    const up = pct >= threshold;
    return `<span class="cc-trend ${up ? 'is-up' : 'is-down'}">${pct}% ${up ? '↑' : '↓'}</span>`;
}

function renderContextualBanners(items, activeTenantId) {
    const banners = [];
    const activeBiz = items.find((b) => b.id === activeTenantId);
    if (items.length > 0 && !activeBiz) {
        banners.push('<div class="cc-alert-banner is-warning"><i class="bi bi-exclamation-triangle-fill text-warning"></i><div><strong>Sin unidad activa en sesión:</strong> Pulsa <em>Activar</em> en una unidad para vincular facturación, inventario y tasas ancladas.</div></div>');
    }
    const incomplete = items.filter((b) => !b.rif || !b.phone || !b.email).length;
    if (incomplete > 0) {
        banners.push(`<div class="cc-alert-banner is-info"><i class="bi bi-lightbulb-fill text-primary"></i><div><strong>Sugerencia de cumplimiento:</strong> ${incomplete} unidad(es) tienen RIF o contacto incompleto. Completa su <em>Ficha &amp; Fiscal</em>.</div></div>`);
    }
    return banners.join('');
}

function renderKpiStrip(items, activeTenantId) {
    const total = items.length;
    const activeCount = items.filter((b) => String(b.status || 'active').toLowerCase() === 'active').length;
    const pausedCount = total - activeCount;
    const activePct = total ? Math.round((activeCount / total) * 100) : 0;
    const completeCount = items.filter((b) => Boolean(b.rif && b.phone && b.email)).length;
    const healthPct = total ? Math.round((completeCount / total) * 100) : 0;
    const ivaPct = total ? Math.round((items.filter((b) => Boolean(b.iva_apply)).length / total) * 100) : 0;
    const igtfCount = items.filter((b) => Boolean(b.igtf_apply)).length;
    const cities = new Set(items.map((b) => String(b.city || '').trim()).filter(Boolean)).size;
    const activeBiz = items.find((b) => b.id === activeTenantId);
    const activeName = activeBiz ? (activeBiz.commercial_name || activeBiz.name) : 'Sin seleccionar';
    const activeTax = activeBiz ? `IVA ${activeBiz.iva_apply ? `${activeBiz.iva_general ?? 16}%` : '0%'} · ${activeBiz.currency_base || 'USD'}/${activeBiz.currency_tx || 'VES'}` : 'Sin contexto tenant';

    return `
        <div class="cc-kpi-grid mb-2">
            <div class="cc-kpi-card cc-kpi--blue" data-tooltip="Operatividad del portafolio comercial">
                <div class="d-flex justify-content-between align-items-center"><span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-buildings me-1 text-primary"></i>Operatividad</span>${renderTrend(activePct, 75)}</div>
                <strong class="fs-5 text-main">${activeCount}/${total} <span class="x-small fw-normal text-muted">activas</span></strong>
                <span class="x-small text-muted">${pausedCount} pausada(s) · ${cities} ciudad(es)</span>
            </div>
            <div class="cc-kpi-card cc-kpi--emerald" data-tooltip="Unidades con RIF, teléfono y correo completos">
                <div class="d-flex justify-content-between align-items-center"><span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-shield-check me-1 text-success"></i>Cumplimiento</span>${renderTrend(healthPct, 80)}</div>
                <strong class="fs-5 text-main">${completeCount}/${total} <span class="x-small fw-normal text-muted">completas</span></strong>
                <span class="x-small text-muted">${total - completeCount} por completar ficha</span>
            </div>
            <div class="cc-kpi-card cc-kpi--violet" data-tooltip="Cobertura tributaria (IVA / IGTF) sobre el portafolio">
                <div class="d-flex justify-content-between align-items-center"><span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-receipt me-1 text-info"></i>Carga Fiscal</span>${renderTrend(ivaPct, 50)}</div>
                <strong class="fs-5 text-main">IVA ${ivaPct}% · IGTF ${igtfCount}</strong>
                <span class="x-small text-muted">Régimen tributario multi-unidad</span>
            </div>
            <div class="cc-kpi-card ${activeBiz ? 'is-session-active' : ''}" data-tooltip="Contexto tenantId activo en Workspace">
                <div class="d-flex justify-content-between align-items-center"><span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-lightning-charge-fill me-1 text-primary"></i>En Sesión</span><span class="cc-trend ${activeBiz ? 'is-up' : 'is-down'}">${activeBiz ? 'ACTIVA ↑' : 'INACTIVA ↓'}</span></div>
                <strong class="small text-primary text-truncate d-block" title="${escapeHTML(activeName)}">${escapeHTML(activeName)}</strong>
                <span class="x-small text-muted font-monospace text-truncate">${escapeHTML(activeTax)}</span>
            </div>
        </div>
    `;
}

function renderCardBack(b, isSession) {
    const regDate = b.created_at ? new Date(b.created_at).toLocaleDateString('es-VE') : '—';
    return `
        <div class="cc-card-alt-meta mb-3">
            <div class="cc-mini-pill"><span class="cc-mini-k text-primary"><i class="bi bi-telephone-fill me-1"></i>Tel</span><strong class="text-truncate">${escapeHTML(b.phone || 'Pendiente')}</strong></div>
            <div class="cc-mini-pill"><span class="cc-mini-k text-info"><i class="bi bi-envelope-fill me-1"></i>Correo</span><strong class="text-truncate">${escapeHTML(b.email || 'Pendiente')}</strong></div>
            <div class="cc-mini-pill"><span class="cc-mini-k text-success"><i class="bi bi-percent me-1"></i>Tributos</span><strong>IVA ${b.iva_apply ? `${b.iva_general ?? 16}%` : '0%'} · IGTF ${b.igtf_apply ? `${b.igtf_general ?? 3}%` : '0%'}</strong></div>
            <div class="cc-mini-pill"><span class="cc-mini-k text-warning"><i class="bi bi-calendar-check me-1"></i>Alta</span><strong>${escapeHTML(regDate)}</strong></div>
            <div class="cc-mini-pill cc-mini-pill--full"><span class="cc-mini-k text-secondary"><i class="bi bi-signpost-fill me-1"></i>Dirección</span><strong class="text-truncate">${escapeHTML(b.line1 || 'No definida')}</strong></div>
        </div>
        <div class="cc-card-actions pt-2 border-top mt-auto">
            <div class="d-flex align-items-center gap-1">
                ${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-currency-exchange', label: 'Tasas', attrs: { 'data-action': 'finance:open_rate', 'data-tooltip': 'Abrir Gestión de Tasas' } })}
                ${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-eye', label: 'Ficha', attrs: { 'data-cc-action': 'detail', 'data-biz-id': escapeHTML(b.id) } })}
            </div>
            ${renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, iconLeft: isSession ? 'bi-check2-circle' : 'bi-box-arrow-in-right', label: isSession ? 'En Sesión' : 'Activar', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(b.id) } })}
        </div>
    `;
}

function renderBusinessCard(b, activeTenantId, isFlipped) {
    const isSession = b.id === activeTenantId;
    const isPaused = String(b.status || 'active').toLowerCase() === 'paused';
    const loc = [b.city, b.state].filter(Boolean).join(', ') || 'Ubicación pendiente';
    const title = b.commercial_name || b.name || 'Unidad Comercial';

    const flipBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: isFlipped ? 'bi-arrow-return-left' : 'bi-three-dots', ariaLabel: isFlipped ? 'Volver al resumen' : 'Más datos y accesos', attrs: { 'data-cc-flip': escapeHTML(b.id), 'data-tooltip': isFlipped ? 'Volver a vista principal' : 'Ver contacto, fiscal y accesos' } });
    const enterBtn = renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, iconLeft: isSession ? 'bi-check2-circle' : 'bi-box-arrow-in-right', label: isSession ? 'En Sesión' : 'Activar', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(b.id), 'data-tooltip': isSession ? 'Unidad activa en Workspace' : 'Activar contexto multi-tenant' } });
    const detailBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-eye', ariaLabel: 'Ver ficha', attrs: { 'data-cc-action': 'detail', 'data-biz-id': escapeHTML(b.id), 'data-tooltip': 'Ver y editar Ficha & Fiscal' } });
    const toggleBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: isPaused ? 'bi-play-circle' : 'bi-pause-circle', ariaLabel: isPaused ? 'Reactivar' : 'Pausar', attrs: { 'data-cc-action': 'toggle-status', 'data-biz-id': escapeHTML(b.id), 'data-next-status': isPaused ? 'active' : 'paused', 'data-tooltip': isPaused ? 'Reactivar unidad' : 'Pausar unidad' } });
    const aiAuditBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', ariaLabel: 'Auditoría IA', disabled: true, cornerBadge: { text: 'IA', tone: 'info' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Auditoría IA en desarrollo' } });

    const frontHtml = `
        <div class="d-flex flex-wrap gap-1 mb-2">
            ${b.rif ? `<button type="button" class="badge bg-primary-subtle text-primary font-monospace x-small border-0" data-cc-copy="${escapeHTML(b.rif)}" data-tooltip="Copiar RIF"><i class="bi bi-clipboard me-1"></i>${escapeHTML(b.rif)}</button>` : ''}
            ${b.category ? `<span class="badge bg-info-subtle text-info x-small">${escapeHTML(b.category)}</span>` : ''}
            <span class="badge bg-success-subtle text-success x-small">${escapeHTML(b.currency_base || 'USD')} / ${escapeHTML(b.currency_tx || 'VES')}</span>
        </div>
        <div class="x-small text-muted mb-3 text-truncate"><i class="bi bi-geo-alt-fill text-danger me-1"></i>${escapeHTML(loc)}</div>
        <div class="cc-card-actions pt-2 border-top mt-auto">
            <div class="d-flex align-items-center gap-1">${detailBtn}${toggleBtn}${aiAuditBtn}</div>
            ${enterBtn}
        </div>
    `;

    return `
        <div class="cc-business-card ${isSession ? 'is-session-active' : ''}">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <div class="cc-icon-box"><i class="bi bi-building-fill text-primary"></i></div>
                    <div class="min-w-0">
                        <h4 class="h6 mb-0 fw-bold text-main text-truncate" title="${escapeHTML(title)}">${escapeHTML(title)}</h4>
                        <span class="x-small text-muted d-block text-truncate">${escapeHTML(b.name || '')}</span>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    <span class="badge ${isPaused ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${isPaused ? 'PAUSADA' : 'ACTIVA'}</span>
                    ${flipBtn}
                </div>
            </div>
            ${isFlipped ? renderCardBack(b, isSession) : frontHtml}
        </div>
    `;
}

function renderListRows(items, activeTenantId) {
    return `
        <div class="cc-detail-panel table-responsive">
            <table class="table table-sm align-middle mb-0 small">
                <thead><tr><th>Unidad</th><th>RIF</th><th>Ubicación</th><th>Monedas</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
                <tbody>
                    ${items.map((b) => {
                        const isSession = b.id === activeTenantId;
                        const isPaused = String(b.status || 'active').toLowerCase() === 'paused';
                        return `
                            <tr>
                                <td><strong class="text-main">${escapeHTML(b.commercial_name || b.name)}</strong><div class="x-small text-muted">${escapeHTML(b.category || '')}</div></td>
                                <td class="font-monospace x-small">${escapeHTML(b.rif || '—')}</td>
                                <td class="x-small text-muted">${escapeHTML([b.city, b.state].filter(Boolean).join(', ') || '—')}</td>
                                <td><span class="badge bg-success-subtle text-success x-small">${escapeHTML(b.currency_base || 'USD')}/${escapeHTML(b.currency_tx || 'VES')}</span></td>
                                <td><span class="badge ${isPaused ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${isPaused ? 'PAUSADA' : 'ACTIVA'}</span></td>
                                <td class="text-end">
                                    <div class="d-inline-flex gap-1">
                                        ${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-eye', attrs: { 'data-cc-action': 'detail', 'data-biz-id': escapeHTML(b.id), 'data-tooltip': 'Ficha & Fiscal' } })}
                                        ${renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, label: isSession ? 'En Sesión' : 'Activar', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(b.id) } })}
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderEmptyState(items, query, filter) {
    let title = 'Sin unidades comerciales registradas';
    let desc = 'Crea tu primera unidad comercial para activar facturación, CRM y control fiscal.';
    let action = renderButton({ variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-plus-lg', label: 'Registrar Primera Unidad', attrs: { 'data-action': 'business:open_create' } });
    if (items.length > 0 && query) {
        title = `Sin coincidencias para «${escapeHTML(query)}»`;
        desc = 'Prueba con otro nombre, RIF, rubro o limpia los filtros activos.';
        action = renderButton({ variant: 'outline', size: 'sm', pill: true, iconLeft: 'bi-arrow-counterclockwise', label: 'Limpiar búsqueda', attrs: { 'data-cc-action': 'clear-filters' } });
    } else if (items.length > 0 && filter === 'paused') {
        title = 'No tienes unidades pausadas';
        desc = 'Todas tus unidades comerciales se encuentran activas operando normalmente.';
        action = renderButton({ variant: 'outline', size: 'sm', pill: true, iconLeft: 'bi-grid-3x3-gap-fill', label: 'Ver todas las unidades', attrs: { 'data-cc-filter': 'all' } });
    } else if (items.length > 0 && filter === 'active') {
        title = 'No tienes unidades activas';
        desc = 'Reactiva una unidad pausada o registra una nueva unidad comercial.';
        action = renderButton({ variant: 'outline', size: 'sm', pill: true, iconLeft: 'bi-grid-3x3-gap-fill', label: 'Ver todas las unidades', attrs: { 'data-cc-filter': 'all' } });
    }
    return `<div class="cc-empty-state text-center py-5"><i class="bi bi-buildings fs-2 text-primary d-block mb-2"></i><h5 class="fw-bold text-main mb-1">${title}</h5><p class="small text-muted mb-3">${desc}</p>${action}</div>`;
}

export function renderUnitsView({ items, query, filter, sortBy, viewMode = 'grid', page = 1, activeTenantId, flippedIds }) {
    const filtered = getFilteredAndSorted(items, query, filter, sortBy);
    const paged = paginateItems(filtered, page, viewMode === 'list' ? 8 : 6);
    const activeCount = items.filter((b) => String(b.status || 'active').toLowerCase() === 'active').length;
    const pausedCount = items.length - activeCount;
    const filters = [
        { id: 'all', icon: 'bi-grid-3x3-gap-fill', label: `Todas (${items.length})` },
        { id: 'active', icon: 'bi-check-circle-fill', label: `Activas (${activeCount})` },
        { id: 'paused', icon: 'bi-pause-circle-fill', label: `Pausadas (${pausedCount})` }
    ];
    const sortBtn = renderButton({ id: 'cc-btn-sort', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-sort-down', iconRight: 'bi-chevron-down', label: `Orden: ${SORT_LABELS[sortBy] || 'Más recientes'}`, attrs: { 'data-tooltip': 'Cambiar criterio de ordenamiento' } });
    const gridBtn = renderButton({ variant: viewMode === 'grid' ? 'primary' : 'outline', size: 'xs', pill: true, iconLeft: 'bi-grid-fill', ariaLabel: 'Vista cuadrícula', attrs: { 'data-cc-viewmode': 'grid', 'data-tooltip': 'Vista cuadrícula' } });
    const listBtn = renderButton({ variant: viewMode === 'list' ? 'primary' : 'outline', size: 'xs', pill: true, iconLeft: 'bi-list-ul', ariaLabel: 'Vista lista', attrs: { 'data-cc-viewmode': 'list', 'data-tooltip': 'Vista lista' } });
    const aiPortfolioBtn = renderButton({ id: 'cc-btn-ai-insights', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Análisis IA', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Diagnóstico inteligente de portafolio en desarrollo' } });
    const exportBtn = renderButton({ id: 'cc-btn-export', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-download', iconRight: 'bi-chevron-down', label: 'Exportar', attrs: { 'data-tooltip': 'Opciones de exportación (E)' } });

    return `
        <div class="command-center-container">
            ${renderKpiStrip(items, activeTenantId)}
            ${renderContextualBanners(items, activeTenantId)}
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div class="d-flex flex-wrap align-items-center gap-1">
                    ${filters.map((f) => renderButton({ variant: filter === f.id ? 'primary' : 'outline', size: 'xs', pill: true, iconLeft: f.icon, label: f.label, attrs: { 'data-cc-filter': f.id } })).join('')}
                    ${sortBtn}
                    <div class="d-inline-flex gap-1 ms-1">${gridBtn}${listBtn}</div>
                </div>
                <div class="d-flex flex-wrap gap-2">${aiPortfolioBtn}${exportBtn}</div>
            </div>
            ${paged.items.length > 0 ? (viewMode === 'list' ? renderListRows(paged.items, activeTenantId) : `<div class="cc-cards-grid">${paged.items.map((b) => renderBusinessCard(b, activeTenantId, flippedIds?.has(b.id))).join('')}</div>`) : renderEmptyState(items, query, filter)}
            ${renderPagination({ ...paged, attrName: 'data-cc-page' })}
        </div>
    `;
}
