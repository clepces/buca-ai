/**
 * @fileoverview command-center-views - Vistas principales (Unidades, Ficha, Matriz Fiscal) del Centro de Comando.
 * @module modules/business/components/command-center/command-center-views
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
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

function renderContextualBanners(items, activeTenantId) {
    const banners = [];
    const activeBiz = items.find((b) => b.id === activeTenantId);
    if (items.length > 0 && !activeBiz) {
        banners.push('<div class="cc-alert-banner is-warning"><i class="bi bi-exclamation-triangle-fill text-warning"></i><div><strong>Sin unidad activa en sesión:</strong> Pulsa <em>Activar</em> en una unidad para vincular facturación, inventario y tasas ancladas a ese comercio.</div></div>');
    }
    const incomplete = items.filter((b) => !b.rif || !b.phone || !b.email).length;
    if (incomplete > 0) {
        banners.push(`<div class="cc-alert-banner is-info"><i class="bi bi-lightbulb-fill text-primary"></i><div><strong>Sugerencia de cumplimiento:</strong> ${incomplete} unidad(es) tienen RIF o contacto incompleto. Revisa su <em>Ficha &amp; Fiscal</em> antes de emitir comprobantes.</div></div>`);
    }
    return banners.join('');
}

function renderKpiStrip(items, activeTenantId) {
    const activeCount = items.filter((b) => String(b.status || 'active').toLowerCase() === 'active').length;
    const pausedCount = items.length - activeCount;
    const completeCount = items.filter((b) => Boolean(b.rif && b.phone && b.email)).length;
    const cities = new Set(items.map((b) => String(b.city || '').trim()).filter(Boolean)).size;
    const categories = new Set(items.map((b) => String(b.category || '').trim()).filter(Boolean)).size;
    const ivaCount = items.filter((b) => Boolean(b.iva_apply)).length;
    const igtfCount = items.filter((b) => Boolean(b.igtf_apply)).length;
    const activeBiz = items.find((b) => b.id === activeTenantId);
    const activeName = activeBiz ? (activeBiz.commercial_name || activeBiz.name) : 'Sin seleccionar';
    const activeRif = activeBiz?.rif || 'Sin contexto tenant';

    return `
        <div class="cc-kpi-grid mb-3">
            <div class="cc-kpi-card" data-tooltip="Unidades registradas bajo tu propietario en Supabase">
                <span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-buildings me-1 text-primary"></i>Portafolio</span>
                <strong class="fs-5 text-main">${items.length} <span class="x-small fw-normal text-muted">unidad(es)</span></strong>
                <span class="x-small text-success">${activeCount} activas · <span class="text-warning">${pausedCount} pausadas</span></span>
            </div>
            <div class="cc-kpi-card" data-tooltip="Unidades con RIF, teléfono y correo completos">
                <span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-shield-check me-1 text-success"></i>Salud Fiscal</span>
                <strong class="fs-5 text-main">${completeCount}/${items.length || 0}</strong>
                <span class="x-small text-muted">${items.length ? Math.round((completeCount / items.length) * 100) : 0}% fichas completas</span>
            </div>
            <div class="cc-kpi-card" data-tooltip="Regímenes tributarios configurados en tus empresas">
                <span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-receipt me-1 text-info"></i>Tributos</span>
                <strong class="fs-5 text-main">IVA ${ivaCount} · IGTF ${igtfCount}</strong>
                <span class="x-small text-muted">Cobertura: ${cities} ciudad(es) · ${categories} rubro(s)</span>
            </div>
            <div class="cc-kpi-card ${activeBiz ? 'is-session-active' : ''}" data-tooltip="Contexto tenantId activo para POS, Finanzas y Auditoría">
                <span class="x-small text-muted fw-bold text-uppercase"><i class="bi bi-lightning-charge-fill me-1 text-primary"></i>Unidad en Sesión</span>
                <strong class="small text-primary text-truncate d-block" title="${escapeHTML(activeName)}">${escapeHTML(activeName)}</strong>
                <span class="x-small text-muted font-monospace text-truncate">${escapeHTML(activeRif)}</span>
            </div>
        </div>
    `;
}

function renderBusinessCard(b, activeTenantId) {
    const isSession = b.id === activeTenantId;
    const isPaused = String(b.status || 'active').toLowerCase() === 'paused';
    const loc = [b.city, b.state].filter(Boolean).join(', ') || 'Ubicación pendiente';
    const title = b.commercial_name || b.name || 'Unidad Comercial';

    const enterBtn = renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, iconLeft: isSession ? 'bi-check2-circle' : 'bi-box-arrow-in-right', label: isSession ? 'En Sesión' : 'Activar', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(b.id), 'data-tooltip': isSession ? 'Unidad activa en Workspace' : 'Activar contexto multi-tenant' } });
    const detailBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-eye', label: 'Ficha', attrs: { 'data-cc-action': 'detail', 'data-biz-id': escapeHTML(b.id), 'data-tooltip': 'Ver ficha técnica y fiscal' } });
    const toggleBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: isPaused ? 'bi-play-circle' : 'bi-pause-circle', label: isPaused ? 'Reactivar' : 'Pausar', attrs: { 'data-cc-action': 'toggle-status', 'data-biz-id': escapeHTML(b.id), 'data-next-status': isPaused ? 'active' : 'paused', 'data-tooltip': isPaused ? 'Reactivar operaciones' : 'Pausar unidad temporalmente' } });
    const aiAuditBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'IA', disabled: true, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Auditoría IA de unidad en desarrollo' } });

    return `
        <div class="cc-business-card ${isSession ? 'is-session-active' : ''}">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <div class="cc-icon-box"><i class="bi bi-building text-primary"></i></div>
                    <div class="min-w-0">
                        <h4 class="h6 mb-0 fw-bold text-main text-truncate" title="${escapeHTML(title)}">${escapeHTML(title)}</h4>
                        <span class="x-small text-muted d-block text-truncate">${escapeHTML(b.name || '')}</span>
                    </div>
                </div>
                <div class="d-flex flex-column align-items-end gap-1 flex-shrink-0">
                    <span class="badge ${isPaused ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${isPaused ? 'PAUSADA' : 'ACTIVA'}</span>
                    ${isSession ? '<span class="badge bg-primary-subtle text-primary rounded-pill x-small">EN SESIÓN</span>' : ''}
                </div>
            </div>
            <div class="d-flex flex-wrap gap-1 mb-2">
                ${b.rif ? `<button type="button" class="badge bg-secondary-subtle text-main font-monospace x-small border-0" data-cc-copy="${escapeHTML(b.rif)}" data-tooltip="Copiar RIF"><i class="bi bi-clipboard me-1"></i>${escapeHTML(b.rif)}</button>` : ''}
                ${b.category ? `<span class="badge bg-info-subtle text-info x-small">${escapeHTML(b.category)}</span>` : ''}
                <span class="badge bg-primary-subtle text-primary x-small">${escapeHTML(b.currency_base || 'USD')} / ${escapeHTML(b.currency_tx || 'VES')}</span>
            </div>
            <div class="x-small text-muted mb-3 text-truncate"><i class="bi bi-geo-alt me-1"></i>${escapeHTML(loc)}</div>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-auto">
                <div class="d-flex gap-1">${detailBtn}${toggleBtn}${aiAuditBtn}</div>
                ${enterBtn}
            </div>
        </div>
    `;
}

export function renderUnitsView({ items, query, filter, sortBy, activeTenantId }) {
    const filtered = getFilteredAndSorted(items, query, filter, sortBy);
    const filters = [{ id: 'all', label: `Todas (${items.length})` }, { id: 'active', label: 'Activas' }, { id: 'paused', label: 'Pausadas' }];
    const sortBtn = renderButton({ id: 'cc-btn-sort', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-sort-down', iconRight: 'bi-chevron-down', label: `Orden: ${SORT_LABELS[sortBy] || 'Más recientes'}`, attrs: { 'data-tooltip': 'Cambiar criterio de ordenamiento' } });
    const aiPortfolioBtn = renderButton({ id: 'cc-btn-ai-insights', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Análisis IA (Pronto)', disabled: true, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Diagnóstico inteligente de portafolio en desarrollo' } });
    const exportBtn = renderButton({ id: 'cc-btn-export', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-download', label: 'Exportar CSV', attrs: { 'data-tooltip': 'Exportar unidades a CSV (E)' } });

    return `
        <div class="command-center-container">
            ${renderKpiStrip(items, activeTenantId)}
            ${renderContextualBanners(items, activeTenantId)}
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div class="d-flex flex-wrap align-items-center gap-1">
                    ${filters.map((f) => renderButton({ variant: filter === f.id ? 'primary' : 'outline', size: 'xs', pill: true, label: f.label, attrs: { 'data-cc-filter': f.id } })).join('')}
                    ${sortBtn}
                </div>
                <div class="d-flex flex-wrap gap-1">${aiPortfolioBtn}${exportBtn}</div>
            </div>
            ${filtered.length > 0 ? `<div class="cc-cards-grid">${filtered.map((b) => renderBusinessCard(b, activeTenantId)).join('')}</div>` : `
                <div class="cc-empty-state text-center py-5">
                    <i class="bi bi-buildings fs-2 text-primary d-block mb-2"></i>
                    <h5 class="fw-bold text-main mb-1">${items.length === 0 ? 'Sin unidades comerciales registradas' : 'Sin coincidencias para tu búsqueda'}</h5>
                    <p class="small text-muted mb-3">${items.length === 0 ? 'Crea tu primera unidad comercial para activar facturación, CRM y control fiscal.' : 'Prueba con otro término o limpia los filtros activos.'}</p>
                    ${items.length === 0 ? renderButton({ variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-plus-lg', label: 'Registrar Primera Unidad', attrs: { 'data-action': 'business:open_create' } }) : ''}
                </div>
            `}
        </div>
    `;
}

export function renderDetailView({ items, selectedId, activeTenantId }) {
    const biz = items.find((b) => b.id === selectedId) || items.find((b) => b.id === activeTenantId) || items[0];
    if (!biz) return '<div class="cc-detail-panel text-center text-muted small">No hay unidades comerciales disponibles para inspeccionar.</div>';
    const isSession = biz.id === activeTenantId;
    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <span class="x-small text-uppercase text-muted fw-bold">Ficha Técnica &amp; Fiscal</span>
                    <h3 class="h5 mb-0 fw-bold text-main">${escapeHTML(biz.commercial_name || biz.name)}</h3>
                    <span class="x-small text-muted font-monospace">ID: ${escapeHTML(biz.id)} · RIF: ${escapeHTML(biz.rif || 'No definido')}</span>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    ${renderButton({ id: 'cc-btn-switch-detail', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-left-right', iconRight: 'bi-chevron-down', label: 'Cambiar Unidad', attrs: { 'data-tooltip': 'Seleccionar otra unidad comercial' } })}
                    ${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-clipboard', label: 'Copiar ID', attrs: { 'data-cc-copy': escapeHTML(biz.id), 'data-tooltip': 'Copiar identificador único' } })}
                    ${renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, iconLeft: 'bi-box-arrow-in-right', label: isSession ? 'Activa en Sesión' : 'Activar en Workspace', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(biz.id) } })}
                </div>
            </div>
            <div class="row g-3">
                <div class="col-12 col-md-6">
                    <div class="cc-detail-panel h-100">
                        <h4 class="small fw-bold text-uppercase text-muted mb-2"><i class="bi bi-building me-1 text-primary"></i>Identidad &amp; Contacto</h4>
                        <div class="d-flex flex-column gap-1 small">
                            <div><span class="text-muted">Razón Social:</span> <strong>${escapeHTML(biz.name || '—')}</strong></div>
                            <div><span class="text-muted">Rubro:</span> <strong>${escapeHTML(biz.category || '—')}</strong></div>
                            <div><span class="text-muted">Teléfono:</span> <strong>${escapeHTML(biz.phone || '—')}</strong></div>
                            <div><span class="text-muted">Correo:</span> <strong>${escapeHTML(biz.email || '—')}</strong></div>
                            <div><span class="text-muted">Dirección:</span> <strong>${escapeHTML([biz.line1, biz.city, biz.state, biz.zip_code].filter(Boolean).join(', ') || '—')}</strong></div>
                        </div>
                    </div>
                </div>
                <div class="col-12 col-md-6">
                    <div class="cc-detail-panel h-100">
                        <h4 class="small fw-bold text-uppercase text-muted mb-2"><i class="bi bi-receipt me-1 text-primary"></i>Parámetros Fiscales</h4>
                        <div class="d-flex flex-column gap-1 small">
                            <div><span class="text-muted">Moneda Base / Tx:</span> <strong>${escapeHTML(biz.currency_base || 'USD')} → ${escapeHTML(biz.currency_tx || 'VES')}</strong></div>
                            <div><span class="text-muted">IVA Aplicable:</span> <strong>${biz.iva_apply ? `Sí (${biz.iva_general ?? 16}%)` : 'Exento'}</strong></div>
                            <div><span class="text-muted">IGTF Aplicable:</span> <strong>${biz.igtf_apply ? `Sí (${biz.igtf_general ?? 3}%)` : 'Desactivado'}</strong></div>
                            <div><span class="text-muted">Absorción IGTF:</span> <strong>${biz.igtf_manual_override ? 'Asumido por comercio' : 'Trasladado al cliente'}</strong></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function renderFiscalView({ items }) {
    const aiFiscalBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Proyección Fiscal IA', disabled: true, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Simulación tributaria IA en desarrollo' } });
    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div><h3 class="h6 mb-0 fw-bold text-main">Matriz Fiscal &amp; Divisas por Unidad</h3><span class="x-small text-muted">Comparativa consolidada de impuestos y monedas operativas</span></div>
                <div class="d-flex gap-2">${aiFiscalBtn}${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-currency-exchange', label: 'Gestión de Tasas', attrs: { 'data-action': 'finance:open_rate', 'data-tooltip': 'Abrir visor y anclaje de tasas BCV' } })}</div>
            </div>
            <div class="cc-detail-panel table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Unidad</th><th>RIF</th><th>Monedas</th><th>IVA</th><th>IGTF</th><th>Estado</th></tr></thead>
                    <tbody>
                        ${items.length ? items.map((b) => `<tr><td class="fw-semibold text-main">${escapeHTML(b.commercial_name || b.name)}</td><td class="font-monospace x-small">${escapeHTML(b.rif || '—')}</td><td>${escapeHTML(b.currency_base || 'USD')}/${escapeHTML(b.currency_tx || 'VES')}</td><td>${b.iva_apply ? `${b.iva_general ?? 16}%` : 'Exento'}</td><td>${b.igtf_apply ? `${b.igtf_general ?? 3}%` : 'No'}</td><td><span class="badge ${b.status === 'paused' ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${b.status === 'paused' ? 'PAUSADA' : 'ACTIVA'}</span></td></tr>`).join('') : '<tr><td colspan="6" class="text-center text-muted py-3">Sin unidades registradas.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}
