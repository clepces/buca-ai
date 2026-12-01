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
        variant: 'ghost',
        size: 'xs',
        pill: true,
        iconLeft: icon,
        label,
        className: 'text-light border border-secondary-subtle',
        attrs: { 'data-shell-cmd': cmd }
    })).join('');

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
                    <i class="bi bi-terminal-fill text-info" aria-hidden="true"></i>
                    <span class="fw-semibold">B.U.C.A. Neural Shell</span>
                    <span class="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-2 py-1">BENE-CLI</span>
                </div>
                <span class="badge ${online ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning border-warning-subtle'} border rounded-pill px-2 py-1">
                    ${online ? 'ONLINE' : 'OFFLINE'}
                </span>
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
                <span class="text-secondary me-1">Comandos:</span>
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
                    placeholder="help, bene, session, logs, clear..."
                    aria-label="Comando de Shell BENE"
                />
                ${runBtn}
            </form>
        </div>
    `;
};

export default terminalTemplate;
