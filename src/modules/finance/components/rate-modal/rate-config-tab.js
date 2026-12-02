/**
 * @fileoverview rate-config-tab - Vistas separadas: Proveedores API (RBAC Admin) y Configuración de Finanzas.
 * @module modules/finance/components/rate-modal/rate-config-tab
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';

const PROVIDERS = [
    { id: 'dolarapi', name: 'DolarApi VE', priority: 1, desc: 'Proveedor primario público BCV / Paralelo.' },
    { id: 'montosve', name: 'MontosVE API', priority: 2, desc: 'Proveedor secundario autenticado.' },
    { id: 'dolarvzla', name: 'DolarVzla CDN/API', priority: 3, desc: 'Respaldo histórico e intervenciones BCV.' }
];

export function renderRateProvidersTab({ isAdmin, apiConfig = {} }) {
    if (!isAdmin) {
        return `
            <div class="rate-card-surface d-flex align-items-start gap-2">
                <i class="bi bi-shield-lock-fill text-warning fs-5 mt-1" aria-hidden="true"></i>
                <div>
                    <strong class="d-block small text-main">Control de Proveedores API Restringido</strong>
                    <span class="x-small text-muted">Solo <code>super_admin</code> y <code>admin</code> pueden gestionar proveedores externos, prioridades de failover o claves API.</span>
                </div>
            </div>
        `;
    }

    const keyField = renderField({
        id: 'api-key-input',
        type: 'password',
        label: 'API Key Proveedor Secundario',
        value: apiConfig.apiKey || '',
        placeholder: 'Bearer / X-API-Key...',
        className: 'mb-0'
    });
    const saveBtn = renderButton({ id: 'btn-save-api-config', variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-check2', label: 'Guardar Config.' });
    const resetBtn = renderButton({ id: 'btn-reset-api-config', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-arrow-counterclockwise', label: 'Restablecer' });

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface d-flex flex-column gap-2">
                <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                    <div>
                        <h3 class="h6 mb-0 fw-bold text-main">Orquestación de Proveedores &amp; Failover</h3>
                        <span class="x-small text-muted">Rotación automática por prioridad ante caída o latencia alta</span>
                    </div>
                    <span class="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill x-small">ADMIN ONLY</span>
                </div>
                ${PROVIDERS.map((p) => `
                    <div class="audit-log-card">
                        <div>
                            <strong class="d-block small text-main">${escapeHTML(p.name)} <span class="badge bg-primary-subtle text-primary rounded-pill x-small">P${p.priority}</span></strong>
                            <span class="x-small text-muted">${escapeHTML(p.desc)}</span>
                        </div>
                        <span class="badge bg-success-subtle text-success rounded-pill x-small">ACTIVO</span>
                    </div>
                `).join('')}
            </div>

            <div class="rate-card-surface d-flex flex-column gap-3">
                ${keyField}
                <div class="d-flex justify-content-end gap-2">${resetBtn}${saveBtn}</div>
            </div>
        </div>
    `;
}

export function renderRateSettingsTab({ workspaceAnchored = true, bcvWatcher = true }) {
    const wsBtn = renderButton({
        id: 'btn-toggle-ws-telemetry',
        variant: workspaceAnchored ? 'primary' : 'outline',
        size: 'xs',
        pill: true,
        iconLeft: workspaceAnchored ? 'bi-check-circle-fill' : 'bi-pin',
        label: workspaceAnchored ? 'Visible en Workspace' : 'Anclar a Workspace'
    });

    const watcherBtn = renderButton({
        id: 'btn-toggle-bcv-watcher',
        variant: bcvWatcher ? 'primary' : 'outline',
        size: 'xs',
        pill: true,
        iconLeft: bcvWatcher ? 'bi-bell-fill' : 'bi-bell-slash',
        label: bcvWatcher ? 'Activo (17:00–20:30)' : 'Desactivado'
    });

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                    <strong class="d-block small text-main">Telemetría en Workspace</strong>
                    <span class="x-small text-muted">Muestra la tarjeta real de tasa cambiaria y variación en el tablero principal.</span>
                </div>
                ${wsBtn}
            </div>
            <div class="rate-card-surface d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                    <strong class="d-block small text-main">Notificación Automática Ventana BCV</strong>
                    <span class="x-small text-muted">Verifica cambios entre 5:00 PM y 8:30 PM VET y notifica en Asesores.</span>
                </div>
                ${watcherBtn}
            </div>
        </div>
    `;
}

export const renderRateWhatsNew = () => `
    <div class="d-flex flex-column gap-2">
        <div class="audit-log-card"><div><strong class="d-block small text-main">Calculadora Flotante Arrastrable (S/M/L)</strong><span class="x-small text-muted">Úsala sobre POS, Inventario o Finanzas con cierre automático al cerrar sesión.</span></div></div>
        <div class="audit-log-card"><div><strong class="d-block small text-main">Historial Inteligente &amp; RBAC</strong><span class="x-small text-muted">Detecta fines de semana sin publicación BCV y restringe claves API a Admin/SuperAdmin.</span></div></div>
    </div>
`;

export const renderRateDocs = () => `
    <div class="d-flex flex-column gap-2">
        <div class="audit-log-card"><div><strong class="d-block small text-main">Fórmula Anti-Depreciación</strong><span class="x-small text-muted">Tasa Protegida = USD BCV × (1 + Margen % / 100). Simula en vivo el impacto en productos de $100 USD.</span></div></div>
        <div class="audit-log-card"><div><strong class="d-block small text-main">Modo Contingencia Seguro</strong><span class="x-small text-muted">Si fallan las APIs BCV, el sistema advierte al operador para usar tasa anterior o ingreso manual, evitando cobros erróneos.</span></div></div>
    </div>
`;

export default { renderRateProvidersTab, renderRateSettingsTab, renderRateWhatsNew, renderRateDocs };
