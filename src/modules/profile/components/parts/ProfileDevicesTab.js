/**
 * ProfileDevicesTab - Sesiones Activas y Dispositivos Confiables con sub-pestañas.
 * @module modules/profile/components/parts/ProfileDevicesTab
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderSubtabs } from '@/shared/ui/templates/ui-subtabs.js';
import { renderModalEmptyState } from '@/shared/ui/templates/modals/modal-empty-state.js';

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
    const trustedDevices = Array.isArray(data.trustedDevices) ? data.trustedDevices : [];

    const sessionsPanelHtml = `
        <div class="d-flex flex-column gap-3">
            <div class="alert alert-info border border-info-subtle bg-info-subtle text-main p-3 rounded-3 mb-0 d-flex align-items-start gap-2.5 shadow-xs">
                <i class="bi bi-laptop-fill text-info fs-5 flex-shrink-0 mt-0.5" aria-hidden="true"></i>
                <div class="min-w-0">
                    <div class="fw-bold small text-info-emphasis">Control de Sesiones Activas</div>
                    <div class="x-small text-muted">Puedes cerrar cualquier sesión abierta en otros navegadores o teléfonos con un clic.</div>
                </div>
            </div>

            <div class="row g-3">
                <div class="col-12 col-lg-7">
                    <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100">
                        <div class="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3 mb-3 pb-2 border-bottom">
                            <div class="min-w-0">
                                <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                                    <i class="bi bi-display text-primary flex-shrink-0" aria-hidden="true"></i>
                                    <span>Sesión Activa</span>
                                </h5>
                                <span class="x-small text-muted">Sesión verificada en este navegador</span>
                            </div>
                            <button type="button" id="btn-revoke-all-sessions" class="btn btn-outline-danger btn-sm rounded-pill px-3 py-1.5 fw-bold shadow-xs profile-badge-sm flex-shrink-0 d-inline-flex align-items-center gap-1.5" data-confirm-step="0">
                                <i class="bi bi-shield-slash-fill flex-shrink-0" aria-hidden="true"></i>
                                <span>Cerrar otras sesiones</span>
                            </button>
                        </div>

                        <div class="device-card p-3 rounded-4 bg-body-tertiary border d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
                            <div class="d-flex align-items-center gap-3 min-w-0">
                                <div class="device-icon-box rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-xs profile-icon-box-md">
                                    <i class="bi bi-pc-display-horizontal" aria-hidden="true"></i>
                                </div>
                                <div class="min-w-0">
                                    <div class="fw-bold text-main small d-flex flex-wrap align-items-center gap-2">
                                        <span class="text-truncate">${clientLabel}</span>
                                        <span class="badge bg-success text-white rounded-pill px-2.5 py-0.5 profile-badge-micro">Este dispositivo</span>
                                    </div>
                                    <div class="text-muted x-small font-monospace mt-1" id="device-current-meta">
                                        Último acceso: ${lastSignIn}
                                    </div>
                                </div>
                            </div>
                            <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1.5 fw-semibold profile-badge-sm flex-shrink-0 d-inline-flex align-items-center gap-1">
                                <i class="bi bi-shield-check flex-shrink-0" aria-hidden="true"></i>
                                <span>Activa</span>
                            </span>
                        </div>

                        <div class="d-flex align-items-center justify-content-between gap-2 mt-3 pt-2 border-top">
                            <span class="x-small text-muted">¿Usas este equipo frecuentemente?</span>
                            <button type="button" id="btn-trust-current-device" class="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 fw-semibold x-small flex-shrink-0">
                                <i class="bi bi-shield-plus me-1" aria-hidden="true"></i>Confiar en este dispositivo
                            </button>
                        </div>
                    </div>
                </div>

                <div class="col-12 col-lg-5">
                    <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100 d-flex flex-column justify-content-between gap-2">
                        <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                            <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                                <i class="bi bi-shield-exclamation text-warning flex-shrink-0" aria-hidden="true"></i>
                                <span>Accesos Intentados</span>
                            </h5>
                            <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill x-small">Sin alertas</span>
                        </div>
                        <p class="x-small text-muted mb-0">No se registran intentos denegados ni accesos bloqueados recientemente en tu cuenta.</p>
                        <div class="p-2.5 rounded-3 bg-body-tertiary border x-small text-muted d-flex align-items-center gap-2">
                            <i class="bi bi-eye-slash text-primary flex-shrink-0" aria-hidden="true"></i>
                            <span>Las direcciones IP se protegen automáticamente en este panel.</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const trustedPanelHtml = `
        <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs">
            <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                    <i class="bi bi-shield-check text-success flex-shrink-0" aria-hidden="true"></i>
                    <span>Dispositivos Confiables</span>
                </h5>
                <span class="badge bg-secondary-subtle text-secondary border rounded-pill x-small">${trustedDevices.length} autorizados</span>
            </div>
            <div id="trusted-devices-list" class="d-flex flex-column gap-2">
                ${trustedDevices.length > 0
                    ? trustedDevices.map((dev, idx) => `
                        <div class="p-3 rounded-3 border bg-body-tertiary d-flex align-items-center justify-content-between gap-3" data-trusted-idx="${idx}">
                            <div class="min-w-0">
                                <div class="fw-semibold small text-main text-truncate">${escapeHTML(dev.label || dev.name || 'Equipo autorizado')}</div>
                                <div class="x-small text-muted">${escapeHTML(dev.added_at ? new Date(dev.added_at).toLocaleDateString() : 'Autorizado')}</div>
                            </div>
                            <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3 flex-shrink-0 btn-revoke-trusted" data-device-idx="${idx}">
                                Revocar confianza
                            </button>
                        </div>
                    `).join('')
                    : renderModalEmptyState({
                        icon: 'bi-laptop',
                        title: 'Sin dispositivos confiables guardados',
                        description: 'Los equipos que marques como confiables al iniciar sesión aparecerán aquí.'
                    })
                }
            </div>
        </div>
    `;

    return `
        <div id="tab-profile-devices" class="d-flex flex-column gap-3">
            ${renderSubtabs({
                id: 'devices-subtabs',
                tabs: [
                    { id: 'sessions', label: 'Sesiones Activas', icon: 'bi-display', html: sessionsPanelHtml },
                    { id: 'trusted', label: 'Dispositivos Confiables', icon: 'bi-shield-check', badge: trustedDevices.length ? String(trustedDevices.length) : '', html: trustedPanelHtml }
                ]
            })}
        </div>
    `;
};

export default ProfileDevicesTab;
