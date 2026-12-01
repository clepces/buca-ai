/**
 * @fileoverview terminal-template - Plantilla interactiva de Shell BENE para AuditTerminalModal.
 * @module shared/ui/components/audit/terminal-template
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { escapeHTML } from '@/shared/utils/security.js';

const QUICK_COMMANDS = [
    { cmd: 'help', label: 'help', icon: 'bi-question-circle' },
    { cmd: 'bene', label: 'bene', icon: 'bi-cpu' },
    { cmd: 'session', label: 'session', icon: 'bi-person-badge' },
    { cmd: 'logs', label: 'logs', icon: 'bi-journal-text' },
    { cmd: 'storage', label: 'storage', icon: 'bi-hdd' },
    { cmd: 'clear', label: 'clear', icon: 'bi-eraser' }
];

export const terminalTemplate = ({
    profile = 'L2',
    online = true,
    memory = 'N/D',
    tenant = 'personal',
    uptime = 0
} = {}) => {
    const chips = QUICK_COMMANDS.map(({ cmd, label, icon }) => renderButton({
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: icon,
        label,
        attrs: { 'data-shell-cmd': cmd }
    })).join('');

    const copyBtn = renderButton({
        id: 'bene-shell-copy',
        variant: 'ghost',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-clipboard',
        label: 'Copiar',
        attrs: { 'data-tooltip': 'Copiar salida de consola' }
    });

    const runBtn = renderButton({
        id: 'bene-shell-run',
        type: 'submit',
        variant: 'primary',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-play-fill',
        label: 'Ejecutar'
    });

    return `
        <div class="bene-shell" data-bene-shell="true">
            <div class="bene-shell__topbar">
                <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-terminal-fill text-primary" aria-hidden="true"></i>
                    <span class="fw-semibold">B.U.C.A. Neural Shell</span>
                    <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-1">BENE-CLI</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                    ${copyBtn}
                    <span class="badge ${online ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning border-warning-subtle'} border rounded-pill px-2 py-1">
                        ${online ? 'ONLINE' : 'OFFLINE'}
                    </span>
                </div>
            </div>

            <div class="bene-shell__kpis">
                <div class="bene-shell__kpi">
                    <span class="bene-shell__kpi-label">Perfil BENE</span>
                    <span class="bene-shell__kpi-val">${escapeHTML(String(profile))}</span>
                </div>
                <div class="bene-shell__kpi">
                    <span class="bene-shell__kpi-label">Tenant Activo</span>
                    <span class="bene-shell__kpi-val text-truncate">${escapeHTML(String(tenant))}</span>
                </div>
                <div class="bene-shell__kpi">
                    <span class="bene-shell__kpi-label">JS Heap</span>
                    <span class="bene-shell__kpi-val">${escapeHTML(String(memory))}</span>
                </div>
                <div class="bene-shell__kpi">
                    <span class="bene-shell__kpi-label">Sesión</span>
                    <span class="bene-shell__kpi-val">${Number(uptime) || 0}s</span>
                </div>
            </div>

            <div class="bene-shell__chips" aria-label="Comandos rápidos">
                <span class="x-small text-muted fw-semibold me-1">Comandos:</span>
                ${chips}
            </div>

            <div id="bene-shell-output" class="bene-shell__output" role="log" aria-live="polite">
                <div class="bene-shell__line--ok">sys.core: Kernel BENE activo en nivel ${escapeHTML(String(profile))}.</div>
                <div class="bene-shell__line--info">sys.audit: Escribe <code>help</code> o usa los botones rápidos para inspeccionar el entorno.</div>
            </div>

            <form id="bene-shell-form" class="bene-shell__input-bar" autocomplete="off">
                <span class="bene-shell__prompt" aria-hidden="true">buca@bene:~$</span>
                <input
                    id="bene-shell-input"
                    type="text"
                    class="bene-shell__input"
                    placeholder="help, bene, session, logs, storage, clear (↑/↓ historial)..."
                    aria-label="Comando de Shell BENE"
                />
                ${runBtn}
            </form>
        </div>
    `;
};

export const auditWhatsNewTemplate = () => `
    <div class="d-flex flex-column gap-3">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-2 border-bottom">
            <div class="d-flex align-items-center gap-2">
                <i class="bi bi-megaphone-fill text-primary" aria-hidden="true"></i>
                <h3 class="h6 mb-0 fw-bold">Novedades de Consola &amp; Shell BENE</h3>
            </div>
            <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-1 x-small">BENE v5</span>
        </div>
        <div class="audit-log-card">
            <div>
                <strong class="d-block small text-main">Shell BENE Interactiva (Tema Claro/Oscuro)</strong>
                <span class="x-small text-muted">Comandos en vivo (help, bene, session, logs, storage, clear), historial con ↑/↓ y copia rápida de salida.</span>
            </div>
        </div>
        <div class="audit-log-card">
            <div>
                <strong class="d-block small text-main">Bitácora Inmutable Supabase</strong>
                <span class="x-small text-muted">Filtrado por categoría (Operaciones / Seguridad), búsqueda instantánea (/) y recarga rápida (R).</span>
            </div>
        </div>
    </div>
`;

export const auditDocsTemplate = () => `
    <div class="d-flex flex-column gap-3">
        <div class="d-flex align-items-center gap-2 pb-2 border-bottom">
            <i class="bi bi-book text-primary" aria-hidden="true"></i>
            <h3 class="h6 mb-0 fw-bold">Documentación de Consola de Auditoría</h3>
        </div>
        <div class="audit-log-card">
            <div>
                <strong class="d-block small text-main">Atajos de Teclado</strong>
                <span class="x-small text-muted"><code>/</code> Enfocar búsqueda · <code>R</code> Recargar bitácora · <code>↑ / ↓</code> Historial en Shell · <code>Esc</code> Cerrar.</span>
            </div>
        </div>
        <div class="audit-log-card">
            <div>
                <strong class="d-block small text-main">Comandos Shell BENE</strong>
                <span class="x-small text-muted"><code>bene</code> Nivel gráfico y heap JS · <code>session</code> Usuario y tenant · <code>logs</code> Conteo de registros · <code>storage</code> Claves locales.</span>
            </div>
        </div>
    </div>
`;

export const auditLogsRowsTemplate = (logs = []) => {
    if (!logs.length) {
        return `
            <div class="ui-modal__state py-4">
                <i class="bi bi-shield-check ui-modal__state-icon text-success" aria-hidden="true"></i>
                <h3 class="ui-modal__state-title">Sin registros en esta categoría</h3>
                <p class="ui-modal__state-sub">No hay eventos recientes en public.activity_log para los filtros aplicados.</p>
            </div>
        `;
    }
    return logs.map((log) => {
        const dt = log.created_at ? new Date(log.created_at).toLocaleString() : 'Ahora';
        const isSec = log.category === 'seguridad';
        const badgeCls = isSec ? 'bg-danger-subtle text-danger border-danger-subtle' : 'bg-primary-subtle text-primary border-primary-subtle';
        return `
            <div class="audit-log-card">
                <div class="d-flex align-items-start gap-2 min-w-0">
                    <span class="badge ${badgeCls} border rounded-pill px-2 py-1 x-small font-monospace flex-shrink-0">${escapeHTML(log.action || 'EVENTO')}</span>
                    <div class="min-w-0">
                        <strong class="d-block small text-main text-truncate">${escapeHTML(log.title || 'Acción de Usuario')}</strong>
                        <span class="d-block x-small text-muted">${escapeHTML(log.description || 'Sin descripción adicional')}</span>
                    </div>
                </div>
                <span class="x-small text-muted font-monospace text-nowrap flex-shrink-0">${escapeHTML(dt)}</span>
            </div>
        `;
    }).join('');
};

export default terminalTemplate;
