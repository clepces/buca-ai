/**
 * @fileoverview command-center-detail-view - Ficha & Fiscal (Simulador en Vivo + RIF) y Matriz Fiscal (Impacto + Toggle).
 * @module modules/business/components/command-center/command-center-detail-view
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';

export function validateRifFormat(rif = '') {
    const clean = String(rif || '').trim().toUpperCase();
    if (!clean) return { valid: false, message: '⚠ RIF requerido (ej. J-12345678-9)' };
    const ok = /^[VEJGP]-?\d{6,9}(-\d)?$/.test(clean);
    return ok
        ? { valid: true, message: '✓ Estructura válida' }
        : { valid: false, message: '⚠ Formato sugerido: V/E/J/G/P-12345678-9' };
}

export function computeFiscalPreview({ ivaApply = true, ivaPct = 16, igtfApply = true, igtfPct = 3, absorbIgtf = false }) {
    const base = 100;
    const iva = ivaApply ? +(base * (Math.max(0, Number(ivaPct) || 0) / 100)).toFixed(2) : 0;
    const subtotalConIva = +(base + iva).toFixed(2);
    const igtf = igtfApply ? +(subtotalConIva * (Math.max(0, Number(igtfPct) || 0) / 100)).toFixed(2) : 0;
    const clientTotal = absorbIgtf ? subtotalConIva : +(subtotalConIva + igtf).toFixed(2);
    const merchantNet = absorbIgtf ? +(base - igtf).toFixed(2) : base;
    return { base, iva, igtf, clientTotal, merchantNet, absorbIgtf };
}

export function renderFiscalPreviewCard(params) {
    const p = computeFiscalPreview(params);
    return `
        <div class="cc-detail-panel cc-ticket-preview" id="cc-fiscal-preview">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <h4 class="small fw-bold text-uppercase text-primary mb-0"><i class="bi bi-calculator-fill me-1"></i>Vista Previa de Cálculo Fiscal ($100.00 USD)</h4>
                <span class="badge ${p.absorbIgtf ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'} x-small">${p.absorbIgtf ? 'Comercio absorbe IGTF' : 'Cliente paga IGTF'}</span>
            </div>
            <div class="cc-ticket-grid">
                <div class="cc-ticket-item"><span class="x-small text-muted">Base Imponible</span><strong>$${p.base.toFixed(2)}</strong></div>
                <div class="cc-ticket-item"><span class="x-small text-muted">IVA (${params.ivaApply ? params.ivaPct : 0}%)</span><strong>$${p.iva.toFixed(2)}</strong></div>
                <div class="cc-ticket-item"><span class="x-small text-muted">IGTF (${params.igtfApply ? params.igtfPct : 0}%)</span><strong>$${p.igtf.toFixed(2)}</strong></div>
                <div class="cc-ticket-item"><span class="x-small text-muted">Total Cliente</span><strong class="text-primary">$${p.clientTotal.toFixed(2)}</strong></div>
                <div class="cc-ticket-item"><span class="x-small text-muted">Neto Comercio</span><strong class="text-success">$${p.merchantNet.toFixed(2)}</strong></div>
            </div>
        </div>
    `;
}

export function renderDetailView({ items, selectedId, activeTenantId }) {
    const biz = items.find((b) => b.id === selectedId) || items.find((b) => b.id === activeTenantId) || items[0];
    if (!biz) return '<div class="cc-detail-panel text-center text-muted small">No hay unidades comerciales disponibles para inspeccionar.</div>';

    const isSession = biz.id === activeTenantId;
    const isPaused = String(biz.status || 'active').toLowerCase() === 'paused';
    const rifCheck = validateRifFormat(biz.rif);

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
                        <span id="cc-d-rif-status" class="x-small fw-semibold ${rifCheck.valid ? 'text-success' : 'text-warning'}">${escapeHTML(rifCheck.message)}</span>
                        ${renderField({ id: 'cc-d-category', label: 'Rubro / Categoría', value: biz.category || '', className: 'mb-0' })}
                    </div>
                </div>
                <div class="col-12 col-lg-4">
                    <div class="cc-detail-panel h-100 d-flex flex-column gap-2">
                        <h4 class="small fw-bold text-uppercase text-success mb-1"><i class="bi bi-geo-alt-fill me-1"></i>Ubicación &amp; Contacto</h4>
                        <div class="row g-2"><div class="col-6">${renderField({ id: 'cc-d-state', label: 'Estado', value: biz.state || '', className: 'mb-0' })}</div><div class="col-6">${renderField({ id: 'cc-d-city', label: 'Ciudad', value: biz.city || '', className: 'mb-0' })}</div></div>
                        ${renderField({ id: 'cc-d-line1', label: 'Dirección Fiscal', value: biz.line1 || '', className: 'mb-0' })}
                        <div class="row g-2"><div class="col-7">${renderField({ id: 'cc-d-ref', label: 'Referencia', value: biz.reference || '', className: 'mb-0' })}</div><div class="col-5">${renderField({ id: 'cc-d-zip', label: 'Código Postal', value: biz.zip_code || '', className: 'mb-0' })}</div></div>
                        <div class="row g-2"><div class="col-6">${renderField({ id: 'cc-d-phone', label: 'Teléfono', value: biz.phone || '', className: 'mb-0' })}</div><div class="col-6">${renderField({ id: 'cc-d-email', type: 'email', label: 'Correo', value: biz.email || '', className: 'mb-0' })}</div></div>
                    </div>
                </div>
                <div class="col-12 col-lg-4">
                    <div class="cc-detail-panel h-100 d-flex flex-column gap-2">
                        <h4 class="small fw-bold text-uppercase text-info mb-1"><i class="bi bi-receipt-cutoff me-1"></i>Parámetros Fiscales</h4>
                        <div class="row g-2"><div class="col-6">${renderField({ id: 'cc-d-cbase', type: 'select', label: 'Moneda Base', value: biz.currency_base || 'USD', options: [{ value: 'USD', label: 'USD ($)' }, { value: 'EUR', label: 'EUR (€)' }], className: 'mb-0' })}</div><div class="col-6">${renderField({ id: 'cc-d-ctx', type: 'select', label: 'Moneda Tx', value: biz.currency_tx || 'VES', options: [{ value: 'VES', label: 'VES (Bs.)' }, { value: 'USD', label: 'USD ($)' }], className: 'mb-0' })}</div></div>
                        <div class="row g-2 align-items-end"><div class="col-6"><label class="form-check small"><input id="cc-d-iva-apply" type="checkbox" class="form-check-input" ${biz.iva_apply ? 'checked' : ''}> Aplicar IVA</label></div><div class="col-6">${renderField({ id: 'cc-d-iva-pct', type: 'number', label: 'IVA (%)', value: String(biz.iva_general ?? 16), className: 'mb-0' })}</div></div>
                        <div class="row g-2 align-items-end"><div class="col-6"><label class="form-check small"><input id="cc-d-igtf-apply" type="checkbox" class="form-check-input" ${biz.igtf_apply ? 'checked' : ''}> Aplicar IGTF</label></div><div class="col-6">${renderField({ id: 'cc-d-igtf-pct', type: 'number', label: 'IGTF (%)', value: String(biz.igtf_general ?? 3), className: 'mb-0' })}</div></div>
                        <label class="form-check small mt-1"><input id="cc-d-igtf-absorb" type="checkbox" class="form-check-input" ${biz.igtf_manual_override ? 'checked' : ''}> Comercio absorbe IGTF</label>
                    </div>
                </div>
            </div>
            ${renderFiscalPreviewCard({ ivaApply: Boolean(biz.iva_apply), ivaPct: biz.iva_general ?? 16, igtfApply: Boolean(biz.igtf_apply), igtfPct: biz.igtf_general ?? 3, absorbIgtf: Boolean(biz.igtf_manual_override) })}
        </div>
    `;
}

export function renderFiscalView({ items }) {
    const active = items.filter((b) => String(b.status || 'active').toLowerCase() === 'active');
    const avgIva = active.length ? (active.reduce((s, b) => s + (b.iva_apply ? Number(b.iva_general ?? 16) : 0), 0) / active.length) : 0;
    const avgIgtf = active.length ? (active.reduce((s, b) => s + (b.igtf_apply && !b.igtf_manual_override ? Number(b.igtf_general ?? 3) : 0), 0) / active.length) : 0;
    const avgAbsorbIgtf = active.length ? (active.reduce((s, b) => s + (b.igtf_apply && b.igtf_manual_override ? Number(b.igtf_general ?? 3) : 0), 0) / active.length) : 0;
    const absorbPct = active.length ? Math.round((active.filter((b) => b.igtf_manual_override).length / active.length) * 100) : 0;
    const aiFiscalBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Proyección Fiscal IA', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Simulación tributaria IA en desarrollo' } });

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div><h3 class="h6 mb-0 fw-bold text-main">Matriz Fiscal &amp; Divisas por Unidad</h3><span class="x-small text-muted">Impacto al consumidor y edición rápida de absorción IGTF</span></div>
                <div class="d-flex gap-2">${aiFiscalBtn}${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-currency-exchange', label: 'Gestión de Tasas', attrs: { 'data-action': 'finance:open_rate', 'data-tooltip': 'Abrir visor y anclaje de tasas BCV' } })}</div>
            </div>
            <div class="cc-detail-panel">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1 x-small">
                    <span class="fw-bold text-main">Carga Tributaria Promedio (Activas): <strong class="text-primary">IVA ${avgIva.toFixed(1)}%</strong> · <strong class="text-warning">IGTF Cliente ${avgIgtf.toFixed(1)}%</strong>${avgAbsorbIgtf > 0 ? ` · <strong class="text-success">IGTF Absorbido ${avgAbsorbIgtf.toFixed(1)}%</strong>` : ''}</span>
                    <span class="text-muted">${absorbPct}% absorbe IGTF directamente</span>
                </div>
                <div class="progress" style="height:8px">
                    <div class="progress-bar bg-primary" style="width:${Math.min(75, avgIva * 4)}%;transition:width .3s ease" title="IVA promedio"></div>
                    <div class="progress-bar bg-warning" style="width:${Math.min(25, avgIgtf * 4)}%;transition:width .3s ease" title="IGTF trasladado al cliente"></div>
                    <div class="progress-bar bg-success" style="width:${Math.min(25, avgAbsorbIgtf * 4)}%;transition:width .3s ease" title="IGTF absorbido por el comercio"></div>
                </div>
            </div>
            <div class="cc-detail-panel table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Unidad</th><th>RIF</th><th>Monedas</th><th>IVA</th><th>IGTF</th><th>Absorción IGTF</th><th>Impacto al Consumidor</th><th>Estado</th></tr></thead>
                    <tbody>
                        ${items.length ? items.map((b) => {
                            const iva = b.iva_apply ? Number(b.iva_general ?? 16) : 0;
                            const igtf = b.igtf_apply ? Number(b.igtf_general ?? 3) : 0;
                            const surcharge = b.igtf_manual_override ? iva : +(iva + igtf).toFixed(1);
                            const impactBadge = b.igtf_manual_override
                                ? '<span class="badge bg-success-subtle text-success x-small">Competitivo • Sin recargo IGTF</span>'
                                : `<span class="badge bg-warning-subtle text-warning x-small">+${surcharge}% recargo total</span>`;
                            return `
                                <tr>
                                    <td><button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-main text-decoration-none text-start" data-cc-action="detail" data-biz-id="${escapeHTML(b.id)}" data-tooltip="Editar Ficha & Fiscal">${escapeHTML(b.commercial_name || b.name)}</button></td>
                                    <td class="font-monospace x-small">${escapeHTML(b.rif || '—')}</td>
                                    <td><span class="badge bg-primary-subtle text-primary x-small">${escapeHTML(b.currency_base || 'USD')} → ${escapeHTML(b.currency_tx || 'VES')}</span></td>
                                    <td>${b.iva_apply ? `${iva}%` : 'Exento'}</td>
                                    <td>${b.igtf_apply ? `${igtf}%` : 'No'}</td>
                                    <td><label class="form-check form-switch mb-0 x-small d-inline-flex align-items-center gap-1"><input type="checkbox" class="form-check-input" data-cc-toggle-igtf="${escapeHTML(b.id)}" ${b.igtf_manual_override ? 'checked' : ''}><span>${b.igtf_manual_override ? 'Comercio' : 'Cliente'}</span></label></td>
                                    <td>${impactBadge}</td>
                                    <td><span class="badge ${b.status === 'paused' ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} rounded-pill x-small">${b.status === 'paused' ? 'PAUSADA' : 'ACTIVA'}</span></td>
                                </tr>
                            `;
                        }).join('') : '<tr><td colspan="8" class="text-center text-muted py-3">Sin unidades registradas.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}
