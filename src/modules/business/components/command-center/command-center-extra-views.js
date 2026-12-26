/**
 * @fileoverview command-center-extra-views - Equipo & Staff (FASE 4), Salud & Sync (FASE 5), Novedades y Docs.
 * @module modules/business/components/command-center/command-center-extra-views
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';

export function renderTeamView({ items, staffRows = [], currentUser = null, role = 'user', assignRole = 'worker' }) {
    const ownerCount = 1 + staffRows.filter((s) => s.role === 'owner').length;
    const managerCount = staffRows.filter((s) => s.role === 'manager').length;
    const workerCount = staffRows.filter((s) => s.role === 'worker').length;

    const infoTip = 'Arquitectura Multi-Tenant: cada unidad en public.businesses asigna miembros en public.staff aislados por RLS.';
    const infoBtn = renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-info-circle', ariaLabel: 'Información técnica de roles', attrs: { 'data-tooltip': infoTip } });
    const aiRolesBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Sugerir Permisos IA', disabled: true, cornerBadge: { text: 'IA', tone: 'info' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Asistente IA de permisos en desarrollo' } });

    const roleCards = [
        { id: 'owner', badge: 'OWNER', tone: 'primary', title: 'Propietario Legal', count: ownerCount, desc: 'Control total sobre parámetros fiscales, pausado/reactivación, tasas y equipo.' },
        { id: 'manager', badge: 'MANAGER', tone: 'info', title: 'Gerente Operativo', count: managerCount, desc: 'Supervisión de facturación, inventario y reportes diarios sin eliminar la unidad.' },
        { id: 'worker', badge: 'WORKER', tone: 'secondary', title: 'Operador / Caja', count: workerCount, desc: 'Operación en Punto de Venta y CRM limitada a la unidad comercial asignada.' }
    ];

    const bizNameById = new Map(items.map((b) => [b.id, b.commercial_name || b.name]));
    const bizOptions = items.map((b) => ({ value: b.id, label: b.commercial_name || b.name }));
    const directory = [
        { id: 'self-owner', email: currentUser?.email || 'Cuenta Propietaria', fullName: currentUser?.full_name || '', role: 'owner', scope: items.length ? `Todas (${items.length})` : 'Cuenta', active: true, locked: true },
        ...staffRows.map((s) => ({
            id: s.id,
            email: s.email || s.user_id || 'Colaborador',
            fullName: s.full_name || '',
            role: s.role || 'worker',
            scope: bizNameById.get(s.business_id) || s.business_id || 'Unidad',
            active: String(s.status || 'active').toLowerCase() === 'active',
            locked: false
        }))
    ];

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div class="d-flex align-items-center gap-2">
                    <div>
                        <h3 class="h6 mb-0 fw-bold text-main">Directorio de Accesos &amp; Staff</h3>
                        <span class="x-small text-muted">Rol actual: <span class="badge bg-primary-subtle text-primary">${escapeHTML(role.toUpperCase())}</span> · ${items.length} unidad(es)</span>
                    </div>
                    ${infoBtn}
                </div>
                <div class="d-flex flex-wrap gap-2">${aiRolesBtn}</div>
            </div>

            <div class="cc-info-grid">
                ${roleCards.map((c) => `
                    <div class="cc-detail-panel d-flex flex-column justify-content-between gap-2">
                        <div>
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="badge bg-${c.tone}-subtle text-${c.tone === 'secondary' ? 'main' : c.tone}">${c.badge}</span>
                                <span class="x-small fw-bold text-muted">${c.count} ${c.count === 1 ? 'activo' : 'asignados'}</span>
                            </div>
                            <h4 class="h6 fw-bold text-main mb-1">${c.title}</h4>
                            <p class="x-small text-muted mb-0">${c.desc}</p>
                        </div>
                        <div class="pt-2 border-top d-flex justify-content-end">
                            ${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-plus-lg', label: 'Asignar', attrs: { 'data-cc-assign-role': c.id, 'data-tooltip': `Asignar ${c.title}` } })}
                        </div>
                    </div>
                `).join('')}
            </div>

            ${items.length ? `
                <div class="cc-detail-panel" id="cc-staff-invite-panel">
                    <h4 class="small fw-bold text-uppercase text-primary mb-2"><i class="bi bi-person-plus-fill me-1"></i>Asignar / Invitar Colaborador</h4>
                    <div class="row g-2 align-items-end">
                        <div class="col-12 col-md-4">${renderField({ id: 'cc-staff-biz', type: 'select', label: 'Unidad Comercial', value: items[0]?.id || '', options: bizOptions, className: 'mb-0' })}</div>
                        <div class="col-12 col-md-4">${renderField({ id: 'cc-staff-email', type: 'email', label: 'Correo del Usuario *', placeholder: 'colaborador@empresa.com', className: 'mb-0' })}</div>
                        <div class="col-6 col-md-2">${renderField({ id: 'cc-staff-role', type: 'select', label: 'Rol', value: assignRole === 'manager' ? 'manager' : 'worker', options: [{ value: 'worker', label: 'Worker (Caja)' }, { value: 'manager', label: 'Manager' }], className: 'mb-0' })}</div>
                        <div class="col-6 col-md-2">${renderButton({ id: 'cc-btn-invite-staff', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-person-check', label: 'Asignar', className: 'w-100' })}</div>
                    </div>
                </div>
            ` : ''}

            <div class="cc-detail-panel table-responsive">
                <h4 class="small fw-bold text-uppercase text-muted mb-2">Directorio de Personal Activo</h4>
                <table class="table table-sm align-middle mb-0 small">
                    <thead><tr><th>Usuario / Correo</th><th>Rol Asignado</th><th>Unidades con Acceso</th><th class="text-end">Estado</th></tr></thead>
                    <tbody>
                        ${directory.map((m) => `
                            <tr>
                                <td><span class="fw-semibold text-main d-block">${escapeHTML(m.email)}</span>${m.fullName ? `<span class="x-small text-muted">${escapeHTML(m.fullName)}</span>` : ''}</td>
                                <td><span class="badge ${m.role === 'owner' ? 'bg-primary-subtle text-primary' : m.role === 'manager' ? 'bg-info-subtle text-info' : 'bg-secondary-subtle text-main'} x-small">${escapeHTML(m.role.toUpperCase())}</span></td>
                                <td class="x-small text-muted">${escapeHTML(m.scope)}</td>
                                <td class="text-end"><label class="form-check form-switch mb-0 d-inline-flex align-items-center gap-1 x-small"><input type="checkbox" class="form-check-input" ${m.active ? 'checked' : ''} ${m.locked ? 'disabled' : ''} data-cc-toggle-staff="${escapeHTML(m.id)}"><span>${m.active ? 'Activo' : 'Suspendido'}</span></label></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function readLiveRateTelemetry() {
    try {
        if (typeof localStorage === 'undefined') return { label: 'Sin caché local', sub: 'Sincroniza desde Tasas BCV', ok: false };
        const raw = localStorage.getItem('buca_last_live_rate_v1');
        if (!raw) return { label: 'Pendiente de lectura', sub: 'Abre Gestión de Tasas para sincronizar', ok: false };
        const parsed = JSON.parse(raw);
        const mins = parsed?.date ? Math.max(0, Math.round((Date.now() - new Date(parsed.date).getTime()) / 60000)) : null;
        const stale = mins !== null && mins > 60;
        return {
            label: `${stale ? 'Desactualizada' : 'Conectada'} · Bs. ${Number(parsed?.rate || 0).toFixed(2)}`,
            sub: stale ? `Hace ${mins} min · Requiere sincronización` : (mins !== null ? `Sincronizada hace ${mins} min` : 'Tasa oficial BCV vigente'),
            ok: !stale
        };
    } catch {
        return { label: 'Sin lectura', sub: 'Caché no disponible', ok: false };
    }
}

export function renderSyncView({ items, activeTenantId, latencyMs = null }) {
    const syncBtn = renderButton({ id: 'cc-btn-refresh-sync', variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-arrow-repeat', label: 'Sincronizar Ahora', attrs: { 'data-cc-action': 'refresh', 'data-tooltip': 'Medir latencia y recargar unidades (R)' } });
    const backupBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-cloud-arrow-down', label: 'Respaldo Snapshot', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Exportación cifrada en desarrollo' } });
    const aiDiagBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Diagnóstico IA', disabled: true, cornerBadge: { text: 'IA', tone: 'info' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Análisis automático en desarrollo' } });
    const rateInfo = readLiveRateTelemetry();
    const latencyLabel = latencyMs !== null ? `${latencyMs} ms • ${latencyMs < 250 ? 'Óptimo' : 'Moderado'}` : 'Sin conexión';
    const tenantValid = !activeTenantId || activeTenantId === 'default' || items.some((b) => b.id === activeTenantId);
    const syncPct = latencyMs === null ? 40 : (tenantValid ? 100 : 75);
    const syncLabel = latencyMs === null ? 'Caché Local (Sin conexión)' : (tenantValid ? '100% Sincronizado' : 'Contexto desactualizado');

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Salud Multi-Tenant &amp; Telemetría en Tiempo Real</h3>
                    <span class="x-small text-muted">Estado operativo de tu bóveda empresarial y sincronización con la nube</span>
                </div>
                <div class="d-flex flex-wrap gap-2">${aiDiagBtn}${backupBtn}${syncBtn}</div>
            </div>

            <div class="cc-info-grid">
                <div class="cc-detail-panel">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="badge bg-success-subtle text-success x-small">CONEXIÓN NUBE</span>
                        <span class="cc-pulse-dot" title="En línea"></span>
                    </div>
                    <h4 class="h6 fw-bold text-main mb-1">Latencia de Conexión</h4>
                    <strong class="small text-success d-block mb-1">${escapeHTML(latencyLabel)}</strong>
                    <p class="x-small text-muted mb-0">Tiempo de respuesta verificado en vivo contra tu servidor de datos.</p>
                </div>

                <div class="cc-detail-panel">
                    <span class="badge ${rateInfo.ok ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning'} x-small mb-2">TASA BCV</span>
                    <h4 class="h6 fw-bold text-main mb-1">Estado de Tasa Cambiaria</h4>
                    <strong class="small text-main d-block mb-1">${escapeHTML(rateInfo.label)}</strong>
                    <p class="x-small text-muted mb-0">${escapeHTML(rateInfo.sub)}</p>
                </div>

                <div class="cc-detail-panel">
                    <span class="badge bg-info-subtle text-info x-small mb-2">CACHÉ &amp; CONTEXTO</span>
                    <h4 class="h6 fw-bold text-main mb-1">Integridad Local vs. Nube</h4>
                    <div class="progress my-2" style="height:7px"><div class="progress-bar ${syncPct === 100 ? 'bg-success' : 'bg-warning'}" style="width:${syncPct}%"></div></div>
                    <p class="x-small text-muted mb-0">${syncLabel} · ${items.length} unidad(es) · Sesión: <strong>${escapeHTML(activeTenantId || 'Global')}</strong></p>
                </div>
            </div>

            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2" data-tooltip="Protección Row Level Security (owner_id = auth.uid()) activa en PostgreSQL">
                <div>
                    <span class="badge bg-success-subtle text-success x-small me-2">SEGURIDAD EMPRESARIAL</span>
                    <strong class="small text-main">Bóveda de Datos Aislada:</strong>
                    <span class="x-small text-muted">Registros encriptados y separados estrictamente por empresa.</span>
                </div>
                <i class="bi bi-shield-lock-fill text-success fs-5"></i>
            </div>
        </div>
    `;
}

export function renderCommandCenterInfoView(isWhatsNew = false) {
    if (isWhatsNew) {
        return `
            <div class="command-center-container">
                <div class="cc-detail-panel">
                    <div class="d-flex align-items-center gap-2 mb-2"><span class="badge bg-success-subtle text-success rounded-pill">NUEVO · v2.0</span><span class="badge bg-primary-subtle text-primary rounded-pill">ModalServiceV2</span></div>
                    <h3 class="h5 fw-bold text-main mb-2"><i class="bi bi-stars text-primary me-2"></i>Novedades del Centro de Comando</h3>
                    <p class="small text-muted mb-3">Tarjetas de altura fija uniforme con telemetría operativa, simulador fiscal en vivo sobre $100 USD, edición en línea de IGTF en la Matriz Fiscal y métricas reales de latencia.</p>
                </div>
            </div>
        `;
    }
    return `
        <div class="command-center-container">
            <div class="cc-detail-panel">
                <div class="d-flex align-items-center gap-2 mb-2"><span class="badge bg-primary-subtle text-primary rounded-pill">DOCUMENTACIÓN</span><span class="badge bg-info-subtle text-info rounded-pill">Multi-Tenant</span></div>
                <h3 class="h5 fw-bold text-main mb-2"><i class="bi bi-book text-primary me-2"></i>Guía Operativa del Centro de Comando</h3>
                <p class="small text-muted mb-3">Administra tus unidades comerciales, simula el impacto de IVA/IGTF en tiempo real y supervisa el estado de tu bóveda empresarial.</p>
                <div class="d-flex flex-wrap gap-2 x-small">
                    <span class="badge bg-primary-subtle text-primary">1–5: Cambiar vista</span>
                    <span class="badge bg-secondary-subtle text-main">/: Buscar</span>
                    <span class="badge bg-secondary-subtle text-main">N: Nueva Unidad</span>
                    <span class="badge bg-secondary-subtle text-main">R: Actualizar</span>
                    <span class="badge bg-secondary-subtle text-main">E: Exportar</span>
                </div>
            </div>
        </div>
    `;
}
