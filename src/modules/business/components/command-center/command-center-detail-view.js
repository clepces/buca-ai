/**
 * @fileoverview command-center-detail-view - Ficha & Fiscal editable + Matriz Fiscal consolidada.
 * @module modules/business/components/command-center/command-center-detail-view
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';

export function renderDetailView({ items, selectedId, activeTenantId }) {
    const biz = items.find((b) => b.id === selectedId) || items.find((b) => b.id === activeTenantId) || items[0];
    if (!biz) return '<div class="cc-detail-panel text-center text-muted small">No hay unidades comerciales disponibles para inspeccionar.</div>';

    const isSession = biz.id === activeTenantId;
    const isPaused = String(biz.status || 'active').toLowerCase() === 'paused';

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <span class="badge bg-primary-subtle text-primary x-small">FICHA TÉCNICA &amp; FISCAL</span>
                        <span class="badge ${isPaused ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} x-small">${isPaused ? 'PAUSADA' : 'ACTIVA'}</span>
                        ${isSession ? '<span class="badge bg-info-subtle text-info x-small">EN SESIÓN</span>' : ''}
                    </div>
                    <h3 class="h5 mb-0 fw-bold text-main">${escapeHTML(biz.commercial_name || biz.name)}</h3>
                    <span class="x-small text-muted font-monospace">ID: ${escapeHTML(biz.id)} · RIF: ${escapeHTML(biz.rif || 'Sin RIF')}</span>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    ${renderButton({ id: 'cc-btn-switch-detail', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-left-right', iconRight: 'bi-chevron-down', label: 'Cambiar Unidad', attrs: { 'data-tooltip': 'Seleccionar otra unidad' } })}
                    ${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-clipboard', label: 'Copiar ID', attrs: { 'data-cc-copy': escapeHTML(biz.id), 'data-tooltip': 'Copiar ID único' } })}
                    ${renderButton({ variant: isSession ? 'outline' : 'primary', size: 'xs', pill: true, iconLeft: isSession ? 'bi-check2-circle' : 'bi-box-arrow-in-right', label: isSession ? 'Activa en Sesión' : 'Activar', attrs: { 'data-cc-action': 'enter', 'data-biz-id': escapeHTML(biz.id) } })}
                    ${renderButton({ id: 'cc-btn-save-detail', variant: 'success', size: 'xs', pill: true, iconLeft: 'bi-check2-all', label: 'Guardar Cambios', attrs: { 'data-biz-id': escapeHTML(biz.id), 'data-tooltip': 'Persistir cambios en Supabase' } })}
                </div>
            </div>

            <div class="row g-3" id="cc-detail-form" data-biz-id="${escapeHTML(biz.id)}">
                <div class="col-12 col-lg-4">
                    <div class="cc-detail-panel h-100 d-flex flex-column gap-2">
                        <h4 class="small fw-bold text-uppercase text-primary mb-1"><i class="bi bi-building-fill me-1"></i>Identidad Legal</h4>
                        ${renderField({ id: 'cc-d-name', label: 'Razón Social *', value: biz.name || '', className: 'mb-0' })}
                        ${renderField({ id: 'cc-d-commercial', label: 'Nombre Comercial', value: biz.commercial_name || '', className: 'mb-0' })}
                        ${renderField({ id: 'cc-d-rif', label: 'RIF / Registro Fiscal', value: biz.rif || '', className: 'mb-0' })}
                        ${renderField({ id: 'cc-d-category', label: 'Rubro / Categoría', value: biz.category || '', className: 'mb-0' })}
                    </div>
                </div>
                <div class="col-12 col-lg-4">
                    <div class="cc-detail-panel h-100 d-flex flex-column gap-2">
                        <h4 class="small fw-bold text-uppercase text-success mb-1"><i class="bi bi-geo-alt-fill me-1"></i>Ubicación &amp; Contacto</h4>
                        <div class="row g-2">
                            <div class="col-6">${renderField({ id: 'cc-d-state', label: 'Estado', value: biz.state || '', className: 'mb-0' })}</div>
                            <div class="col-6">${renderField({ id: 'cc-d-city', label: 'Ciudad', value: biz.city || '', className: 'mb-0' })}</div>
                        </div>
                        ${renderField({ id: 'cc-d-line1', label: 'Dirección Fiscal', value: biz.line1 || '', className: 'mb-0' })}
                        <div class="row g-2">
                            <div class="col-7">${renderField({ id: 'cc-d-ref', label: 'Referencia', value: biz.reference || '', className: 'mb-0' })}</div>
                            <div class="col-5">${renderField({ id: 'cc-d-zip', label: 'Código Postal', value: biz.zip_code || '', className: 'mb-0' })}</div>
                        </div>
                        <div class="row g-2">
                            <div class="col-6">${renderField({ id: 'cc-d-phone', label: 'Teléfono', value: biz.phone || '', className: 'mb-0' })}</div>
                            <div class="col-6">${renderField({ id: 'cc-d-email', type: 'email', label: 'Correo', value: biz.email || '', className: 'mb-0' })}</div>
                        </div>
                    </div>
                </div>
                <div class="col-12 col-lg-4">
                    <div class="cc-detail-panel h-100 d-flex flex-column gap-2">
                        <h4 class="small fw-bold text-uppercase text-info mb-1"><i class="bi bi-receipt-cutoff me-1"></i>Parámetros Fiscales</h4>
                        <div class="row g-2">
                            <div class="col-6">${renderField({ id: 'cc-d-cbase', type: 'select', label: 'Moneda Base', value: biz.currency_base || 'USD', options: [{ value: 'USD', label: 'USD ($)' }, { value: 'EUR', label: 'EUR (€)' }], className: 'mb-0' })}</div>
                            <div class="col-6">${renderField({ id: 'cc-d-ctx', type: 'select', label: 'Moneda Tx', value: biz.currency_tx || 'VES', options: [{ value: 'VES', label: 'VES (Bs.)' }, { value: 'USD', label: 'USD ($)' }], className: 'mb-0' })}</div>
                        </div>
                        <div class="row g-2 align-items-end">
                            <div class="col-6"><label class="form-check small"><input id="cc-d-iva-apply" type="checkbox" class="form-check-input" ${biz.iva_apply ? 'checked' : ''}> Aplicar IVA</label></div>
                            <div class="col-6">${renderField({ id: 'cc-d-iva-pct', type: 'number', label: 'IVA (%)', value: String(biz.iva_general ?? 16), className: 'mb-0' })}</div>
                        </div>
                        <div class="row g-2 align-items-end">
                            <div class="col-6"><label class="form-check small"><input id="cc-d-igtf-apply" type="checkbox" class="form-check-input" ${biz.igtf_apply ? 'checked' : ''}> Aplicar IGTF</label></div>
                            <div class="col-6">${renderField({ id: 'cc-d-igtf-pct', type: 'number', label: 'IGTF (%)', value: String(biz.igtf_general ?? 3), className: 'mb-0' })}</div>
                        </div>
                        <label class="form-check small mt-1"><input id="cc-d-igtf-absorb" type="checkbox" class="form-check-input" ${biz.igtf_manual_override ? 'checked' : ''}> Comercio absorbe IGTF</label>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function renderFiscalView({ items }) {
    const aiFiscalBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Proyección Fiscal IA', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Simulación tributaria IA en desarrollo' } });
    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div><h3 class="h6 mb-0 fw-bold text-main">Matriz Fiscal &amp; Divisas por Unidad</h3><span class="x-small text-muted">Comparativa consolidada de impuestos, absorción IGTF y monedas operativas</span></div>
                <div class="d-flex gap-2">${aiFiscalBtn}${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-currency-exchange', label: 'Gestión de Tasas', attrs: { 'data-action': 'finance:open_rate', 'data-tooltip': 'Abrir visor y anclaje de tasas BCV' } })}</div>
            </div>
            <div class="cc-detail-panel table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Unidad</th><th>RIF</th><th>Monedas</th><th>IVA</th><th>IGTF</th><th>Absorción IGTF</th><th>Estado</th><th class="text-end">Acción</th></tr></thead>
                    <tbody>
                        ${items.length ? items.map((b) => `
                            <tr>
                                <td class="fw-semibold text-main">${escapeHTML(b.commercial_name || b.name)}</td>
                                <td class="font-monospace x-small">${escapeHTML(b.rif || '—')}</td>
                                <td><span class="badge bg-primary-subtle text-primary x-small">${escapeHTML(b.currency_base || 'USD')} → ${escapeHTML(b.currency_tx || 'VES')}</span></td>
                                <td>${b.iva_apply ? `${b.iva_general ?? 16}%` : 'Exento'}</td>
                                <td>${b.igtf_apply ? `${b.igtf_general ?? 3}%` : 'No'}</td>
                                <td class="x-small">${b.igtf_manual_override ? 'Asumido' : 'Cliente'}</td>
                                <td><span class="badge ${b.status === 'paused' ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${b.status === 'paused' ? 'PAUSADA' : 'ACTIVA'}</span></td>
                                <td class="text-end">${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-pencil-square', attrs: { 'data-cc-action': 'detail', 'data-biz-id': escapeHTML(b.id), 'data-tooltip': 'Editar ficha fiscal' } })}</td>
                            </tr>
                        `).join('') : '<tr><td colspan="8" class="text-center text-muted py-3">Sin unidades registradas.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}
