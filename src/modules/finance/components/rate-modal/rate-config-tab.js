/**
 * @fileoverview rate-config-tab - Proveedores API (RBAC super_admin/admin/user) y Configuración de Finanzas.
 * @module modules/finance/components/rate-modal/rate-config-tab
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { MONTOS_VE_KEY } from '@/core/services/forex/forex-types.js';

const PROVIDERS = [
    { id: 'dolarapi', name: 'DolarApi VE', priority: 1, desc: 'Proveedor primario público BCV / Paralelo.' },
    { id: 'montosve', name: 'MontosVE API', priority: 2, desc: 'Proveedor secundario autenticado.' },
    { id: 'dolarvzla', name: 'DolarVzla CDN/API', priority: 3, desc: 'Respaldo histórico e intervenciones BCV.' }
];

export function renderRateProvidersTab({ role = 'user', apiConfig = {}, activeProvider = 'DolarApi' }) {
    const isSuperAdmin = role === 'super_admin';
    const isAdmin = role === 'admin' || isSuperAdmin;

    if (!isAdmin) {
        return `
            <div class="d-flex flex-column gap-3">
                <div class="rate-card-surface d-flex align-items-start gap-2">
                    <i class="bi bi-shield-lock-fill text-warning fs-5 mt-1" aria-hidden="true"></i>
                    <div>
                        <strong class="d-block small text-main">Control de Proveedores API Restringido (Rol: ${escapeHTML(role)})</strong>
                        <span class="x-small text-muted">Por seguridad financiera, solo <code>super_admin</code> y <code>admin</code> pueden gestionar proveedores externos o credenciales.</span>
                    </div>
                </div>
                <div class="rate-card-surface d-flex align-items-center justify-content-between">
                    <div>
                        <strong class="d-block small text-main">Fuente Activa Actual</strong>
                        <span class="x-small text-muted">${escapeHTML(activeProvider)}</span>
                    </div>
                    <span class="badge bg-success-subtle text-success rounded-pill x-small">CONECTADO</span>
                </div>
            </div>
        `;
    }

    const testBtn = renderButton({ id: 'btn-refresh-rate-header', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-repeat', label: 'Probar Failover' });

    const keySection = isSuperAdmin ? `
        <div class="rate-card-surface d-flex flex-column gap-3">
            ${renderField({ id: 'api-key-input', type: 'password', label: 'API Key Proveedor Secundario (Solo Super Admin)', value: apiConfig.apiKey || '', placeholder: 'Bearer / X-API-Key...', className: 'mb-0' })}
            <div class="d-flex justify-content-end gap-2">
                ${renderButton({ id: 'btn-reset-api-config', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-counterclockwise', label: 'Restablecer' })}
                ${renderButton({ id: 'btn-save-api-config', variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-check2', label: 'Guardar Config.' })}
            </div>
        </div>
    ` : `
        <div class="alert alert-info mb-0 py-2 px-3 rounded-3 x-small">
            <i class="bi bi-info-circle me-1" aria-hidden="true"></i>Como <strong>Admin</strong> puedes monitorear estado y probar failover. La edición de API Keys está reservada a <strong>Super Admin</strong>.
        </div>
    `;

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface d-flex flex-column gap-2">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-2 border-bottom">
                    <div>
                        <h3 class="h6 mb-0 fw-bold text-main">Orquestación de Proveedores &amp; Failover</h3>
                        <span class="x-small text-muted">Rotación automática por prioridad ante caída o latencia alta</span>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill x-small">${escapeHTML(role.toUpperCase())}</span>
                        ${testBtn}
                    </div>
                </div>
                ${PROVIDERS.map((p) => {
                    const isActive = p.id !== 'montosve' || Boolean(MONTOS_VE_KEY || apiConfig?.montosVeKey);
                    const badgeCls = isActive ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning';
                    const badgeLabel = isActive ? 'ACTIVO' : 'SIN CLAVE';
                    return `
                    <div class="audit-log-card">
                        <div>
                            <strong class="d-block small text-main">${escapeHTML(p.name)} <span class="badge bg-primary-subtle text-primary rounded-pill x-small">P${p.priority}</span></strong>
                            <span class="x-small text-muted">${escapeHTML(p.desc)}</span>
                        </div>
                        <span class="badge ${badgeCls} rounded-pill x-small">${badgeLabel}</span>
                    </div>
                `;
                }).join('')}
            </div>
            ${keySection}
        </div>
    `;
}

export function renderRateSettingsTab({ workspaceAnchored = true, bcvWatcher = true, defaultBufferPct = 0, wsCurrency = 'USD', syncMinutes = '10' }) {
    const wsBtn = renderButton({ id: 'btn-toggle-ws-telemetry', variant: workspaceAnchored ? 'primary' : 'outline', size: 'xs', pill: true, iconLeft: workspaceAnchored ? 'bi-check-circle-fill' : 'bi-pin', label: workspaceAnchored ? 'Visible en Workspace' : 'Anclar a Workspace' });
    const watcherBtn = renderButton({ id: 'btn-toggle-bcv-watcher', variant: bcvWatcher ? 'primary' : 'outline', size: 'xs', pill: true, iconLeft: bcvWatcher ? 'bi-bell-fill' : 'bi-bell-slash', label: bcvWatcher ? 'Activo (17:00–20:30)' : 'Desactivado' });

    const bufferField = renderField({ id: 'cfg-default-buffer', type: 'number', label: 'Margen Anti-Depreciación Base (%)', value: String(defaultBufferPct), hint: 'Se precarga al abrir Gestión de Tasas.', className: 'mb-0' });
    const currencyField = renderField({
        id: 'cfg-ws-currency',
        type: 'select',
        label: 'Divisa de Referencia Workspace',
        value: wsCurrency,
        options: [{ value: 'USD', label: 'USD ($) BCV' }, { value: 'EUR', label: 'EUR (€) BCV' }, { value: 'USDT', label: 'USDT (₮) P2P' }],
        className: 'mb-0'
    });
    const syncField = renderField({
        id: 'cfg-sync-interval',
        type: 'select',
        label: 'Intervalo Ventana BCV',
        value: String(syncMinutes),
        options: [{ value: '5', label: 'Cada 5 min' }, { value: '10', label: 'Cada 10 min' }, { value: '15', label: 'Cada 15 min' }, { value: '30', label: 'Cada 30 min' }],
        className: 'mb-0'
    });

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div><strong class="d-block small text-main">Telemetría en Workspace</strong><span class="x-small text-muted">Muestra la tarjeta real de tasa cambiaria y variación en el tablero principal.</span></div>
                ${wsBtn}
            </div>
            <div class="rate-card-surface d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div><strong class="d-block small text-main">Notificación Automática Ventana BCV</strong><span class="x-small text-muted">Verifica cambios entre 5:00 PM y 8:30 PM VET y notifica en Asesores.</span></div>
                ${watcherBtn}
            </div>
            <div class="rate-card-surface">
                <h3 class="h6 mb-3 fw-bold text-main">Preferencias Operativas</h3>
                <div class="row g-3">
                    <div class="col-12 col-md-4">${bufferField}</div>
                    <div class="col-12 col-md-4">${currencyField}</div>
                    <div class="col-12 col-md-4">${syncField}</div>
                </div>
            </div>
        </div>
    `;
}

export const renderRateWhatsNew = () => `
    <div class="d-flex flex-column gap-2">
        <div class="audit-log-card"><div><strong class="d-block small text-main">Calculadora Flotante Arrastrable (S/M/L)</strong><span class="x-small text-muted">Úsala sobre POS, Inventario o Finanzas con cierre automático al cerrar sesión.</span></div></div>
        <div class="audit-log-card"><div><strong class="d-block small text-main">Historial Inteligente &amp; RBAC</strong><span class="x-small text-muted">Detecta fines de semana sin publicación BCV y diferencia permisos entre Super Admin, Admin y Usuario.</span></div></div>
    </div>
`;

export const renderRateDocs = () => `
    <div class="d-flex flex-column gap-2">
        <div class="audit-log-card"><div><strong class="d-block small text-main">Fórmula Anti-Depreciación</strong><span class="x-small text-muted">Tasa Protegida = USD BCV × (1 + Margen % / 100). Simula en vivo el impacto en productos de $100 USD.</span></div></div>
        <div class="audit-log-card"><div><strong class="d-block small text-main">Modo Contingencia Seguro</strong><span class="x-small text-muted">Si fallan las APIs BCV, el sistema advierte al operador para usar tasa anterior o ingreso manual, evitando cobros erróneos.</span></div></div>
    </div>
`;

export default { renderRateProvidersTab, renderRateSettingsTab, renderRateWhatsNew, renderRateDocs };
