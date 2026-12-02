/**
 * @fileoverview command-center-extra-views - Vistas secundarias (Equipo, Sincronización, Novedades y Documentación).
 * @module modules/business/components/command-center/command-center-extra-views
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { escapeHTML } from '@/shared/utils/security.js';

export function renderTeamView({ items, role = 'user' }) {
    const inviteBtn = renderButton({ variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-person-plus', label: 'Invitar Colaborador', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Gestión de invitaciones a public.staff en desarrollo' } });
    const aiRolesBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Sugerir Permisos IA', disabled: true, cornerBadge: { text: 'IA', tone: 'info' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Asistente IA de roles y sucursales en desarrollo' } });

    return `
        <div class="command-center-container">
            <div class="cc-alert-banner is-info">
                <i class="bi bi-people-fill text-primary"></i>
                <div><strong>Arquitectura de Equipo Multi-Tenant:</strong> Cada unidad comercial en <code>public.businesses</code> puede asignar miembros en <code>public.staff</code> con roles <code>owner</code>, <code>manager</code> y <code>worker</code> aislados por RLS.</div>
            </div>
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Directorio de Accesos &amp; Staff</h3>
                    <span class="x-small text-muted">Rol de plataforma actual: <span class="badge bg-primary-subtle text-primary">${escapeHTML(role.toUpperCase())}</span> · ${items.length} unidad(es) bajo tu propiedad</span>
                </div>
                <div class="d-flex flex-wrap gap-2">${aiRolesBtn}${inviteBtn}</div>
            </div>
            <div class="cc-info-grid">
                <div class="cc-detail-panel">
                    <span class="badge bg-primary-subtle text-primary mb-2">OWNER</span>
                    <h4 class="h6 fw-bold text-main">Propietario Legal</h4>
                    <p class="x-small text-muted mb-0">Control total sobre parámetros fiscales, pausado/reactivación de unidad, anclaje de tasas y gestión de staff.</p>
                </div>
                <div class="cc-detail-panel">
                    <span class="badge bg-info-subtle text-info mb-2">MANAGER</span>
                    <h4 class="h6 fw-bold text-main">Gerente Operativo</h4>
                    <p class="x-small text-muted mb-0">Supervisión de facturación, inventario y reportes diarios sin acceso a eliminación de la unidad.</p>
                </div>
                <div class="cc-detail-panel">
                    <span class="badge bg-secondary-subtle text-main mb-2">WORKER</span>
                    <h4 class="h6 fw-bold text-main">Operador / Caja</h4>
                    <p class="x-small text-muted mb-0">Operación en Punto de Venta y CRM limitada estrictamente a la unidad comercial asignada.</p>
                </div>
            </div>
        </div>
    `;
}

export function renderSyncView({ items, activeTenantId }) {
    const syncBtn = renderButton({ id: 'cc-btn-refresh-sync', variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-arrow-repeat', label: 'Sincronizar Ahora', attrs: { 'data-cc-action': 'refresh', 'data-tooltip': 'Recargar unidades desde Supabase (R)' } });
    const backupBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-cloud-arrow-down', label: 'Respaldo Snapshot', disabled: true, cornerBadge: { text: 'PRONTO', tone: 'warning' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Exportación cifrada de configuración multi-tenant en desarrollo' } });
    const aiDiagBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-stars', label: 'Diagnóstico IA', disabled: true, cornerBadge: { text: 'IA', tone: 'info' }, className: 'cc-ai-disabled', attrs: { 'data-tooltip': 'Análisis automático de latencia y anomalías en desarrollo' } });

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Salud Multi-Tenant &amp; Sincronización</h3>
                    <span class="x-small text-muted">Estado de conexión con <code>public.businesses</code> y contexto activo</span>
                </div>
                <div class="d-flex flex-wrap gap-2">${aiDiagBtn}${backupBtn}${syncBtn}</div>
            </div>
            <div class="cc-info-grid">
                <div class="cc-detail-panel">
                    <span class="badge bg-success-subtle text-success mb-2">RLS ACTIVO</span>
                    <h4 class="h6 fw-bold text-main">Aislamiento por Propietario</h4>
                    <p class="x-small text-muted mb-0">Todas las consultas filtran por <code>owner_id = (SELECT auth.uid())</code> en Supabase PostgreSQL 15+.</p>
                </div>
                <div class="cc-detail-panel">
                    <span class="badge bg-primary-subtle text-primary mb-2">SESIÓN</span>
                    <h4 class="h6 fw-bold text-main">Contexto <code>tenantId</code></h4>
                    <p class="x-small text-muted mb-0">Identificador activo actual: <code class="text-primary">${escapeHTML(activeTenantId || 'default')}</code> (${items.length} unidad(es) en memoria).</p>
                </div>
            </div>
        </div>
    `;
}

export function renderCommandCenterInfoView(isWhatsNew = false) {
    if (isWhatsNew) {
        return `
            <div class="command-center-container">
                <div class="cc-detail-panel">
                    <div class="d-flex align-items-center gap-2 mb-2">
                        <span class="badge bg-success-subtle text-success rounded-pill">NUEVO · v2.0</span>
                        <span class="badge bg-primary-subtle text-primary rounded-pill">ModalServiceV2 Full-Screen</span>
                    </div>
                    <h3 class="h5 fw-bold text-main mb-2"><i class="bi bi-stars text-primary me-2"></i>Novedades del Centro de Comando de Negocios</h3>
                    <p class="small text-muted mb-3">El Centro de Comando ha sido migrado a la arquitectura modular <strong>ModalServiceV2</strong> con diseño <em>Corporate Hybrid Glass</em>, telemetría enriquecida en tiempo real y control multi-tenant completo.</p>
                    <div class="cc-info-grid">
                        <div class="cc-detail-panel">
                            <h4 class="small fw-bold text-main mb-1"><i class="bi bi-speedometer2 text-primary me-1"></i>Telemetría en Vivo</h4>
                            <p class="x-small text-muted mb-0">Indicadores de portafolio, porcentaje de salud fiscal (RIF/contacto), cobertura geográfica y estado de sesión activa.</p>
                        </div>
                        <div class="cc-detail-panel">
                            <h4 class="small fw-bold text-main mb-1"><i class="bi bi-funnel text-success me-1"></i>Ordenamiento Drilldown &amp; CSV</h4>
                            <p class="x-small text-muted mb-0">Menú desplegable moderno para ordenar unidades, búsqueda instantánea en cabecera y exportación directa a CSV.</p>
                        </div>
                        <div class="cc-detail-panel">
                            <h4 class="small fw-bold text-main mb-1"><i class="bi bi-cpu text-secondary me-1"></i>Funciones IA Preparadas</h4>
                            <p class="x-small text-muted mb-0">Controles de auditoría y proyección IA integrados en escala de grises hasta habilitar el motor predictivo.</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    return `
        <div class="command-center-container">
            <div class="cc-detail-panel">
                <div class="d-flex align-items-center gap-2 mb-2">
                    <span class="badge bg-primary-subtle text-primary rounded-pill">DOCUMENTACIÓN</span>
                    <span class="badge bg-info-subtle text-info rounded-pill">Multi-Tenant RLS</span>
                </div>
                <h3 class="h5 fw-bold text-main mb-2"><i class="bi bi-book text-primary me-2"></i>Guía Operativa del Centro de Comando</h3>
                <p class="small text-muted mb-3">Administra todas tus unidades comerciales desde un único panel seguro. Al activar una unidad, BUCA AI fija su <code>tenantId</code> en la sesión para aislar facturas, clientes, tasas ancladas y trazabilidad.</p>
                <div class="cc-alert-banner is-warning mb-3">
                    <i class="bi bi-exclamation-triangle-fill text-warning"></i>
                    <div><strong>Importante:</strong> Pausar una unidad impide nuevas operaciones comerciales sin eliminar su historial fiscal ni sus registros en <code>public.businesses</code>.</div>
                </div>
                <h4 class="small fw-bold text-uppercase text-muted mb-2">Atajos de Teclado Activos</h4>
                <div class="d-flex flex-wrap gap-2 x-small">
                    <span class="badge bg-primary-subtle text-primary" data-tooltip="Ir a Unidades Comerciales">1: Unidades</span>
                    <span class="badge bg-primary-subtle text-primary" data-tooltip="Ir a Ficha & Fiscal">2: Ficha &amp; Fiscal</span>
                    <span class="badge bg-primary-subtle text-primary" data-tooltip="Ir a Matriz Fiscal">3: Matriz Fiscal</span>
                    <span class="badge bg-primary-subtle text-primary" data-tooltip="Ir a Equipo & Staff">4: Equipo</span>
                    <span class="badge bg-primary-subtle text-primary" data-tooltip="Ir a Salud & Sincronización">5: Sincronización</span>
                    <span class="badge bg-secondary-subtle text-main" data-tooltip="Enfocar buscador">/: Buscar</span>
                    <span class="badge bg-secondary-subtle text-main" data-tooltip="Abrir asistente de registro">N: Nueva Unidad</span>
                    <span class="badge bg-secondary-subtle text-main" data-tooltip="Recargar datos desde Supabase">R: Actualizar</span>
                    <span class="badge bg-secondary-subtle text-main" data-tooltip="Descargar reporte CSV">E: Exportar CSV</span>
                </div>
            </div>
        </div>
    `;
}
