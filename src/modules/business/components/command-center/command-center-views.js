/**
 * @fileoverview command-center-views - Vistas modulares para Centro de Comando de Negocios.
 * @module modules/business/components/command-center/command-center-views
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { escapeHTML } from '@/shared/utils/security.js';

function getFiltered(items, query, filter) {
    const q = String(query || '').trim().toLowerCase();
    return items.filter((b) => {
        const status = String(b.status || 'active').toLowerCase();
        if (filter === 'active' && status !== 'active') return false;
        if (filter === 'paused' && status !== 'paused') return false;
        if (!q) return true;
        const hay = `${b.name || ''} ${b.commercial_name || ''} ${b.rif || ''} ${b.category || ''} ${b.city || ''} ${b.state || ''}`.toLowerCase();
        return hay.includes(q);
    });
}

function renderKpiStrip(items, activeTenantId) {
    const total = items.length;
    const activeCount = items.filter((b) => String(b.status || 'active').toLowerCase() === 'active').length;
    const pausedCount = total - activeCount;
    const activeBiz = items.find((b) => b.id === activeTenantId);
    const activeName = activeBiz ? (activeBiz.commercial_name || activeBiz.name) : 'Sin seleccionar';

    return `
        <div class="cc-kpi-grid mb-3">
            <div class="cc-kpi-card">
                <span class="x-small text-muted fw-bold text-uppercase">Total Unidades</span>
                <strong class="fs-5 text-main">${total}</strong>
            </div>
            <div class="cc-kpi-card">
                <span class="x-small text-muted fw-bold text-uppercase">Activas / Operando</span>
                <strong class="fs-5 text-success">${activeCount}</strong>
            </div>
            <div class="cc-kpi-card">
                <span class="x-small text-muted fw-bold text-uppercase">Pausadas</span>
                <strong class="fs-5 text-warning">${pausedCount}</strong>
            </div>
            <div class="cc-kpi-card">
                <span class="x-small text-muted fw-bold text-uppercase">Unidad en Sesión</span>
                <strong class="small text-primary text-truncate d-block" title="${escapeHTML(activeName)}">${escapeHTML(activeName)}</strong>
            </div>
        </div>
    `;
}

function renderBusinessCard(b, activeTenantId) {
    const isSession = b.id === activeTenantId;
    const isPaused = String(b.status || 'active').toLowerCase() === 'paused';
    const loc = [b.city, b.state].filter(Boolean).join(', ') || 'Ubicación pendiente';
    const title = b.commercial_name || b.name || 'Unidad Comercial';

    const enterBtn = renderButton({
        variant: isSession ? 'outline' : 'primary',
        size: 'xs',
        pill: true,
        iconLeft: isSession ? 'bi-check2-circle' : 'bi-box-arrow-in-right',
        label: isSession ? 'En Sesión' : 'Activar',
        attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(b.id) }
    });
    const detailBtn = renderButton({
        variant: 'ghost',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-eye',
        label: 'Ficha',
        attrs: { 'data-cc-action': 'detail', 'data-biz-id': escapeHTML(b.id) }
    });
    const toggleBtn = renderButton({
        variant: 'ghost',
        size: 'xs',
        pill: true,
        iconLeft: isPaused ? 'bi-play-circle' : 'bi-pause-circle',
        label: isPaused ? 'Reactivar' : 'Pausar',
        attrs: { 'data-cc-action': 'toggle-status', 'data-biz-id': escapeHTML(b.id), 'data-next-status': isPaused ? 'active' : 'paused' }
    });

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
                ${b.rif ? `<span class="badge bg-secondary-subtle text-main font-monospace x-small">${escapeHTML(b.rif)}</span>` : ''}
                ${b.category ? `<span class="badge bg-info-subtle text-info x-small">${escapeHTML(b.category)}</span>` : ''}
                <span class="badge bg-primary-subtle text-primary x-small">${escapeHTML(b.currency_base || 'USD')} / ${escapeHTML(b.currency_tx || 'VES')}</span>
            </div>
            <div class="x-small text-muted mb-3 text-truncate"><i class="bi bi-geo-alt me-1"></i>${escapeHTML(loc)}</div>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                <div class="d-flex gap-1">${detailBtn}${toggleBtn}</div>
                ${enterBtn}
            </div>
        </div>
    `;
}

export function renderUnitsView({ items, query, filter, activeTenantId }) {
    const filtered = getFiltered(items, query, filter);
    const filters = [
        { id: 'all', label: `Todas (${items.length})` },
        { id: 'active', label: 'Activas' },
        { id: 'paused', label: 'Pausadas' }
    ];

    return `
        <div class="command-center-container">
            ${renderKpiStrip(items, activeTenantId)}
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div class="d-flex flex-wrap gap-1">
                    ${filters.map((f) => renderButton({
                        variant: filter === f.id ? 'primary' : 'outline',
                        size: 'xs',
                        pill: true,
                        label: f.label,
                        attrs: { 'data-cc-filter': f.id }
                    })).join('')}
                </div>
                ${renderButton({ id: 'cc-btn-new-unit', variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-plus-lg', label: 'Nueva Unidad', attrs: { 'data-action': 'business:open_create' } })}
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
    if (!biz) {
        return '<div class="p-4 text-center text-muted small">No hay unidades comerciales disponibles para inspeccionar.</div>';
    }
    const isSession = biz.id === activeTenantId;
    return `
        <div class="command-center-container d-flex flex-column gap-3">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <span class="x-small text-uppercase text-muted fw-bold">Ficha Técnica &amp; Fiscal</span>
                    <h3 class="h5 mb-0 fw-bold text-main">${escapeHTML(biz.commercial_name || biz.name)}</h3>
                    <span class="x-small text-muted font-monospace">ID: ${escapeHTML(biz.id)} · RIF: ${escapeHTML(biz.rif || 'No definido')}</span>
                </div>
                <div class="d-flex gap-2">
                    ${renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, iconLeft: 'bi-box-arrow-in-right', label: isSession ? 'Activa en Sesión' : 'Activar en Workspace', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(biz.id) } })}
                </div>
            </div>
            <div class="row g-3">
                <div class="col-12 col-md-6">
                    <div class="cc-detail-panel h-100">
                        <h4 class="small fw-bold text-uppercase text-muted mb-2">Identidad &amp; Contacto</h4>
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
                        <h4 class="small fw-bold text-uppercase text-muted mb-2">Parámetros Fiscales</h4>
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
    return `
        <div class="command-center-container d-flex flex-column gap-3">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Matriz Fiscal &amp; Divisas por Unidad</h3>
                    <span class="x-small text-muted">Comparativa consolidada de impuestos y monedas operativas</span>
                </div>
                ${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-currency-exchange', label: 'Abrir Gestión de Tasas', attrs: { 'data-action': 'finance:open_rate' } })}
            </div>
            <div class="cc-detail-panel table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Unidad</th><th>RIF</th><th>Monedas</th><th>IVA</th><th>IGTF</th><th>Estado</th></tr></thead>
                    <tbody>
                        ${items.length ? items.map((b) => `
                            <tr>
                                <td class="fw-semibold text-main">${escapeHTML(b.commercial_name || b.name)}</td>
                                <td class="font-monospace x-small">${escapeHTML(b.rif || '—')}</td>
                                <td>${escapeHTML(b.currency_base || 'USD')}/${escapeHTML(b.currency_tx || 'VES')}</td>
                                <td>${b.iva_apply ? `${b.iva_general ?? 16}%` : 'Exento'}</td>
                                <td>${b.igtf_apply ? `${b.igtf_general ?? 3}%` : 'No'}</td>
                                <td><span class="badge ${b.status === 'paused' ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${b.status === 'paused' ? 'PAUSADA' : 'ACTIVA'}</span></td>
                            </tr>
                        `).join('') : '<tr><td colspan="6" class="text-center text-muted py-3">Sin unidades registradas.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

export function renderHelpView() {
    return `
        <div class="command-center-container d-flex flex-column gap-3">
            <div class="cc-detail-panel">
                <h3 class="h6 fw-bold text-main mb-2"><i class="bi bi-shield-check text-primary me-2"></i>Aislamiento Multi-Tenant &amp; Atajos</h3>
                <p class="small text-muted mb-2">Cada unidad comercial opera aislada bajo Row Level Security (<code>owner_id</code>) en Supabase. Al activar una unidad, la sesión fija <code>tenantId</code> para facturación, tasas ancladas y auditoría.</p>
                <div class="d-flex flex-wrap gap-2 x-small">
                    <span class="badge bg-primary-subtle text-primary">1–4: Cambiar sección</span>
                    <span class="badge bg-primary-subtle text-primary">/: Buscar unidad</span>
                    <span class="badge bg-primary-subtle text-primary">N: Nueva unidad</span>
                    <span class="badge bg-primary-subtle text-primary">R: Actualizar lista</span>
                </div>
            </div>
        </div>
    `;
}
