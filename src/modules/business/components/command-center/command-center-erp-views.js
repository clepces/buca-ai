/**
 * @fileoverview command-center-erp-views - Vistas ERP: Bitácora & Auditoría y Sucursales & Cajas POS.
 * @module modules/business/components/command-center/command-center-erp-views
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';

export function renderAuditView({ items, selectedId, activeTenantId, auditRows = [], auditPage = 0 }) {
    const biz = items.find((b) => b.id === selectedId) || items.find((b) => b.id === activeTenantId) || items[0];
    const bizOptions = items.map((b) => ({ value: b.id, label: b.commercial_name || b.name }));
    const prevBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-chevron-left', label: 'Anterior', disabled: auditPage <= 0, attrs: { 'data-cc-audit-page': String(Math.max(0, auditPage - 1)) } });
    const nextBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconRight: 'bi-chevron-right', label: 'Siguiente', disabled: auditRows.length < 20, attrs: { 'data-cc-audit-page': String(auditPage + 1) } });

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Bitácora &amp; Auditoría Multi-Tenant</h3>
                    <span class="x-small text-muted">Eventos inmutables en <code>public.activity_log</code> filtrados por <code>tenant_id</code> (máx. 20 por página)</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                    ${bizOptions.length ? renderField({ id: 'cc-audit-biz-select', type: 'select', value: biz?.id || '', options: bizOptions, className: 'mb-0' }) : ''}
                    ${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-repeat', label: 'Recargar', attrs: { 'data-cc-action': 'reload-audit' } })}
                </div>
            </div>

            <div class="cc-detail-panel table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Fecha / Hora</th><th>Categoría</th><th>Acción</th><th>Detalle</th></tr></thead>
                    <tbody>
                        ${auditRows.length ? auditRows.map((row) => {
                            const dt = row.created_at ? new Date(row.created_at).toLocaleString('es-VE') : '—';
                            const detailsText = typeof row.details === 'object' && row.details !== null ? JSON.stringify(row.details) : String(row.details || '—');
                            return `
                                <tr>
                                    <td class="x-small text-muted text-nowrap">${escapeHTML(dt)}</td>
                                    <td><span class="badge bg-primary-subtle text-primary x-small">${escapeHTML(row.category || 'SYSTEM')}</span></td>
                                    <td class="fw-semibold text-main">${escapeHTML(row.title || row.action || 'Evento')}</td>
                                    <td class="x-small text-muted text-truncate" style="max-width:340px" title="${escapeHTML(detailsText)}">${escapeHTML(detailsText)}</td>
                                </tr>
                            `;
                        }).join('') : '<tr><td colspan="4" class="text-center text-muted py-4">Sin eventos registrados para esta unidad comercial.</td></tr>'}
                    </tbody>
                </table>
                <div class="d-flex justify-content-between align-items-center pt-2 border-top mt-2">
                    <span class="x-small text-muted">Página ${auditPage + 1} · Cost Guard (20 filas/consulta)</span>
                    <div class="d-flex gap-2">${prevBtn}${nextBtn}</div>
                </div>
            </div>
        </div>
    `;
}

export function renderPosTerminalsView({ items, selectedId, activeTenantId, terminals = [] }) {
    const biz = items.find((b) => b.id === selectedId) || items.find((b) => b.id === activeTenantId) || items[0];
    const bizNameById = new Map(items.map((b) => [b.id, b.commercial_name || b.name]));
    const bizOptions = items.map((b) => ({ value: b.id, label: b.commercial_name || b.name }));

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Sucursales &amp; Cajas POS</h3>
                    <span class="x-small text-muted">Terminales independientes con serie fiscal y control de apertura/cierre Z</span>
                </div>
                ${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-repeat', label: 'Actualizar Cajas', attrs: { 'data-cc-action': 'reload-pos' } })}
            </div>

            ${items.length ? `
                <div class="cc-detail-panel">
                    <h4 class="small fw-bold text-uppercase text-primary mb-2"><i class="bi bi-plus-circle-fill me-1"></i>Registrar Nueva Caja POS</h4>
                    <div class="row g-2 align-items-end">
                        <div class="col-12 col-md-3">${renderField({ id: 'cc-pos-biz', type: 'select', label: 'Unidad Comercial', value: biz?.id || '', options: bizOptions, className: 'mb-0' })}</div>
                        <div class="col-6 col-md-2">${renderField({ id: 'cc-pos-code', label: 'Código *', placeholder: 'CAJA-01', className: 'mb-0' })}</div>
                        <div class="col-6 col-md-3">${renderField({ id: 'cc-pos-name', label: 'Nombre *', placeholder: 'Caja Principal', className: 'mb-0' })}</div>
                        <div class="col-6 col-md-2">${renderField({ id: 'cc-pos-prefix', label: 'Prefijo Factura', value: biz?.invoice_prefix || 'FAC-', className: 'mb-0' })}</div>
                        <div class="col-6 col-md-2">${renderButton({ id: 'cc-btn-create-pos', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-plus-lg', label: 'Crear Caja', className: 'w-100' })}</div>
                    </div>
                </div>
            ` : ''}

            <div class="cc-detail-panel table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Unidad</th><th>Código</th><th>Nombre</th><th>Serie / Correlativo</th><th>Último Cierre Z</th><th class="text-end">Estado</th></tr></thead>
                    <tbody>
                        ${terminals.length ? terminals.map((t) => {
                            const status = String(t.status || 'closed').toLowerCase();
                            const badgeCls = status === 'open' ? 'bg-success-subtle text-success' : status === 'paused' ? 'bg-warning-subtle text-warning' : 'bg-secondary-subtle text-main';
                            const nextStatus = status === 'open' ? 'closed' : 'open';
                            const zDate = t.last_z_close_at ? new Date(t.last_z_close_at).toLocaleString('es-VE') : 'Sin cierres';
                            return `
                                <tr>
                                    <td class="x-small text-muted">${escapeHTML(bizNameById.get(t.business_id) || t.business_id)}</td>
                                    <td class="font-monospace fw-bold text-primary">${escapeHTML(t.code)}</td>
                                    <td class="fw-semibold text-main">${escapeHTML(t.name)}</td>
                                    <td class="font-monospace x-small">${escapeHTML(t.invoice_prefix || 'FAC-')}${String(t.invoice_next_number || 1).padStart(6, '0')}</td>
                                    <td class="x-small text-muted">${escapeHTML(zDate)}</td>
                                    <td class="text-end">
                                        <span class="badge ${badgeCls} x-small me-2">${escapeHTML(status.toUpperCase())}</span>
                                        ${renderButton({ variant: 'ghost', size: 'xs', pill: true, label: status === 'open' ? 'Cerrar Z' : 'Abrir', attrs: { 'data-cc-pos-toggle': escapeHTML(t.id), 'data-cc-pos-next': nextStatus } })}
                                    </td>
                                </tr>
                            `;
                        }).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">No hay cajas POS registradas. Crea la primera caja arriba.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}
