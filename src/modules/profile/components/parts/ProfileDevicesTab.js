/**
 * ProfileDevicesTab - Sesiones activas reales y auditoría de seguridad desde Supabase activity_log.
 * ====================================================================================================
 */
import { escapeHTML } from '@/shared/utils/security.js';

function detectClientLabel() {
    if (typeof navigator === 'undefined') return 'Navegador Web';
    const ua = navigator.userAgent || '';
    const os = /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /Linux/i.test(ua) ? 'Linux' : 'Dispositivo';
    const browser = /Edg\//i.test(ua) ? 'Edge' : /Chrome\//i.test(ua) ? 'Chrome' : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'Navegador';
    return `${browser} en ${os}`;
}

export const ProfileDevicesTab = (data = {}) => {
    const clientLabel = escapeHTML(detectClientLabel());
    const lastSignIn = data.lastSignInAt
        ? escapeHTML(new Date(data.lastSignInAt).toLocaleString())
        : 'Sesión activa actual';

    return `
        <div id="tab-profile-devices">
            <div class="alert alert-info border border-info-subtle bg-info-subtle text-main p-3 rounded-4 mb-4 d-flex align-items-start gap-3 shadow-xs">
                <div class="rounded-circle bg-info text-white d-flex align-items-center justify-content-center flex-shrink-0 profile-icon-box-sm">
                    <i class="bi bi-laptop-fill"></i>
                </div>
                <div>
                    <div class="fw-bold small text-info-emphasis">Control de Sesiones & Auditoría de Cuenta</div>
                    <div class="small text-muted profile-subtext-micro">
                        Puedes revocar cualquier otra sesión abierta en otros dispositivos con un clic (Supabase Auth).
                    </div>
                </div>
            </div>

            <!-- TERMINAL ACTUAL -->
            <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs mb-4">
                <div class="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3 mb-3 pb-2 border-bottom">
                    <div>
                        <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                            <i class="bi bi-display text-primary"></i> Terminal Actual
                        </h5>
                        <span class="small text-muted profile-subtext-micro">Sesión autenticada con token JWT en este navegador</span>
                    </div>
                    <button type="button" id="btn-revoke-all-sessions" class="btn btn-outline-danger btn-sm rounded-pill px-3 py-1.5 fw-bold shadow-xs profile-badge-sm" data-confirm-step="0">
                        <i class="bi bi-shield-slash-fill me-1.5"></i>Cerrar Demás Sesiones
                    </button>
                </div>

                <div class="device-card p-3 rounded-4 bg-body-tertiary border d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
                    <div class="d-flex align-items-center gap-3">
                        <div class="device-icon-box rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-xs profile-icon-box-md">
                            <i class="bi bi-pc-display-horizontal"></i>
                        </div>
                        <div>
                            <div class="fw-bold text-main small d-flex align-items-center gap-2">
                                <span>${clientLabel}</span>
                                <span class="badge bg-success text-white rounded-pill px-2.5 py-0.5 profile-badge-micro">Sesión Actual</span>
                            </div>
                            <div class="text-muted small font-monospace mt-1 profile-subtext-micro" id="device-current-meta">
                                Inicio de sesión: ${lastSignIn}
                            </div>
                        </div>
                    </div>
                    <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1.5 fw-semibold profile-badge-sm">
                        <i class="bi bi-shield-check me-1"></i>Verificado
                    </span>
                </div>
            </div>

            <!-- HISTORIAL REAL DE AUDITORÍA (SUPABASE activity_log) -->
            <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs mb-2">
                <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                    <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                        <i class="bi bi-journal-text text-warning"></i> Historial de Eventos de Seguridad
                    </h5>
                    <button type="button" id="btn-refresh-audit" class="btn btn-sm btn-ghost rounded-pill px-2.5 py-1 x-small">
                        <i class="bi bi-arrow-clockwise me-1"></i>Actualizar
                    </button>
                </div>

                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0 profile-table">
                        <thead class="table-light">
                            <tr>
                                <th class="fw-bold text-muted">EVENTO</th>
                                <th class="fw-bold text-muted">ACCIÓN</th>
                                <th class="fw-bold text-muted text-end">FECHA & HORA</th>
                            </tr>
                        </thead>
                        <tbody id="security-audit-table-body">
                            <tr>
                                <td colspan="3" class="text-center text-muted small py-3">Cargando historial de actividad...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="d-flex align-items-center justify-content-between mt-3 pt-2 border-top">
                    <span class="text-muted profile-subtext-micro font-monospace" id="audit-page-info">—</span>
                    <div class="btn-group btn-group-sm">
                        <button type="button" class="btn btn-outline-secondary rounded-start-pill px-3 py-1 profile-badge-micro" id="btn-audit-prev" disabled>
                            <i class="bi bi-chevron-left me-1"></i>Anterior
                        </button>
                        <button type="button" class="btn btn-outline-secondary rounded-end-pill px-3 py-1 profile-badge-micro" id="btn-audit-next" disabled>
                            Siguiente<i class="bi bi-chevron-right ms-1"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
};

export default ProfileDevicesTab;
