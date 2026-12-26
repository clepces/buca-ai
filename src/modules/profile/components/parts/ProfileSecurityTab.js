/**
 * ProfileSecurityTab - Centro de Seguridad con 4 sub-pestañas y lenguaje humano.
 * @module modules/profile/components/parts/ProfileSecurityTab
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderSubtabs } from '@/shared/ui/templates/ui-subtabs.js';
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderProfilePinPanel } from './profile-pin-panel.js';

export const ProfileSecurityTab = (data = {}) => {
    const {
        twoFactor = false,
        recoveryMail = '',
        hasPinConfigured = false,
        pinUpdatedAt = null,
        sessionTimeoutMins = 30
    } = data;

    const pinDateLabel = pinUpdatedAt
        ? new Date(pinUpdatedAt).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
        : (hasPinConfigured ? 'Registrado' : 'Sin configurar');

    const pwdToggle = (targetId) => renderButton({
        variant: 'ghost',
        size: 'xs',
        iconLeft: 'bi-eye',
        className: 'btn-toggle-pwd',
        title: 'Mostrar u ocultar contraseña',
        ariaLabel: 'Mostrar contraseña',
        attrs: { 'data-target': targetId }
    });

    const pinPanelHtml = renderProfilePinPanel({ hasPinConfigured, pinDateLabel });

    const mfaPanelHtml = `
        <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs">
            <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                    <i class="bi bi-shield-check text-success flex-shrink-0" aria-hidden="true"></i>
                    <span>Verificación en 2 Pasos (2FA)</span>
                </h5>
                <span id="mfa-status-badge" class="badge ${twoFactor ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary'} border fw-bold profile-badge-micro">
                    ${twoFactor ? 'Verificación en 2 pasos activa' : 'Sin activar'}
                </span>
            </div>

            <div class="row g-3">
                <div class="col-12 col-lg-6">
                    <div class="card border rounded-4 p-3 bg-body-tertiary shadow-xs h-100 d-flex flex-column justify-content-between">
                        <div>
                            <div class="small fw-bold text-muted text-uppercase d-flex align-items-center gap-1.5 mb-2">
                                <i class="bi bi-qr-code text-success flex-shrink-0" aria-hidden="true"></i>
                                <span>Aplicaciones Autenticadoras</span>
                            </div>
                            <div id="mfa-factors-list" class="d-flex flex-column gap-2 mb-3">
                                <div class="small text-muted">Consultando dispositivos autenticadores...</div>
                            </div>
                        </div>
                        ${renderButton({
                            id: 'btn-setup-totp',
                            variant: 'outline',
                            size: 'sm',
                            pill: true,
                            iconLeft: 'bi-qr-code-scan',
                            label: 'Vincular Autenticador (2FA)',
                            className: 'w-100'
                        })}
                    </div>
                </div>
                <div class="col-12 col-lg-6">
                    ${renderSectionCard({
                        icon: 'bi-key',
                        title: 'Códigos de Respaldo',
                        disabled: true,
                        className: 'bg-body-tertiary shadow-xs h-100 profile-grayscale-block',
                        content: `
                            <p class="x-small text-muted mb-2">Genera códigos de un solo uso para recuperar tu cuenta si pierdes tu teléfono.</p>
                            ${renderButton({ variant: 'outline', size: 'sm', pill: true, label: 'Próximamente', disabled: true })}
                        `
                    })}
                </div>
            </div>
        </div>
    `;

    const passwordPanelHtml = `
        <div class="card border rounded-4 p-3 p-md-4 profile-security-dark-card shadow-xs">
            <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-danger-subtle">
                <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                    <i class="bi bi-shield-lock-fill text-danger fs-5 flex-shrink-0" aria-hidden="true"></i>
                    <span>Cambiar Contraseña</span>
                </h5>
                <span class="badge bg-danger text-white font-monospace profile-badge-micro d-inline-flex align-items-center gap-1">
                    <i class="bi bi-exclamation-octagon-fill flex-shrink-0" aria-hidden="true"></i>
                    <span>ZONA PROTEGIDA</span>
                </span>
            </div>

            <form id="form-profile-password" novalidate>
                <div class="row g-3">
                    <div class="col-12 col-lg-7 d-flex flex-column gap-2.5">
                        ${renderField({ id: 'pwd-current', type: 'password', label: 'Contraseña Actual', icon: 'bi-key', placeholder: '••••••••', required: true, suffixHtml: pwdToggle('pwd-current'), className: 'mb-0', attrs: { autocomplete: 'current-password' } })}
                        ${renderField({ id: 'pwd-new', type: 'password', label: 'Nueva Contraseña', icon: 'bi-lock', placeholder: '••••••••', required: true, suffixHtml: pwdToggle('pwd-new'), className: 'mb-0', attrs: { autocomplete: 'new-password' } })}
                        ${renderField({ id: 'pwd-confirm', type: 'password', label: 'Confirmar Contraseña', icon: 'bi-check2-circle', placeholder: '••••••••', required: true, suffixHtml: pwdToggle('pwd-confirm'), className: 'mb-0', attrs: { autocomplete: 'new-password' } })}
                        <div>
                            <div class="d-flex justify-content-between x-small text-muted mb-1">
                                <span>Fortaleza de contraseña</span>
                                <span id="pwd-strength-label" class="fw-semibold">Sin ingresar</span>
                            </div>
                            <div class="progress" style="height: 6px;">
                                <div id="pwd-strength-bar" class="progress-bar bg-secondary" role="progressbar" style="width: 0%" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
                            </div>
                        </div>
                    </div>

                    <div class="col-12 col-lg-5">
                        <div class="profile-pwd-complexity-box h-100 d-flex flex-column justify-content-between gap-2">
                            <div>
                                <div class="fw-bold small text-main mb-2 profile-subtext-micro d-flex align-items-center gap-1.5">
                                    <i class="bi bi-shield-check text-primary fs-6 flex-shrink-0" aria-hidden="true"></i>
                                    <span>Requisitos de seguridad:</span>
                                </div>
                                <div class="d-flex flex-column gap-2 text-muted profile-subtext-micro">
                                    <div class="d-flex align-items-center gap-1.5" id="req-len"><i class="bi bi-circle text-muted flex-shrink-0" aria-hidden="true"></i><span>Mínimo 8 caracteres</span></div>
                                    <div class="d-flex align-items-center gap-1.5" id="req-upper"><i class="bi bi-circle text-muted flex-shrink-0" aria-hidden="true"></i><span>Una mayúscula (A-Z)</span></div>
                                    <div class="d-flex align-items-center gap-1.5" id="req-num"><i class="bi bi-circle text-muted flex-shrink-0" aria-hidden="true"></i><span>Un número (0-9)</span></div>
                                    <div class="d-flex align-items-center gap-1.5" id="req-spec"><i class="bi bi-circle text-muted flex-shrink-0" aria-hidden="true"></i><span>Un símbolo (!@#$)</span></div>
                                </div>
                            </div>
                            <div class="pt-2 border-top x-small text-muted">
                                Evita reutilizar contraseñas de otros servicios comerciales.
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    `;

    const backupPanelHtml = `
        <div class="row g-3">
            <div class="col-12 col-xl-6">
                <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100 d-flex flex-column gap-3">
                    <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                        <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                            <i class="bi bi-hourglass-split text-info flex-shrink-0" aria-hidden="true"></i>
                            <span>Bloqueo por Inactividad</span>
                        </h5>
                        <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle rounded-pill x-small">Activo</span>
                    </div>
                    ${renderField({
                        id: 'sec-session-timeout',
                        type: 'select',
                        customSelect: true,
                        label: 'Tiempo de espera para bloqueo automático',
                        value: String(sessionTimeoutMins),
                        hint: 'Cierre preventivo de pantalla para evitar accesos no autorizados en este equipo.',
                        className: 'mb-0',
                        options: [
                            { value: '15', label: '15 Minutos (Máxima Seguridad)', iconLeft: 'bi-shield-lock' },
                            { value: '30', label: '30 Minutos (Recomendado)', iconLeft: 'bi-clock' },
                            { value: '60', label: '60 Minutos (Sucursal Transitada)', iconLeft: 'bi-hourglass-split' },
                            { value: '0', label: 'Sin bloqueo por inactividad', iconLeft: 'bi-unlock' }
                        ]
                    })}
                    <div class="mt-auto">
                        ${renderButton({
                            id: 'btn-save-inactivity-lock',
                            variant: 'primary',
                            size: 'sm',
                            pill: true,
                            iconLeft: 'bi-check2-circle',
                            label: 'Guardar tiempo de bloqueo'
                        })}
                    </div>
                </div>
            </div>

            <div class="col-12 col-xl-6">
                <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100 profile-grayscale-block d-flex flex-column gap-3" aria-disabled="true">
                    <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                        <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                            <i class="bi bi-envelope-exclamation text-secondary flex-shrink-0" aria-hidden="true"></i>
                            <span>Respaldo &amp; Alertas</span>
                        </h5>
                        <span class="badge bg-secondary-subtle text-secondary border rounded-pill x-small">En desarrollo</span>
                    </div>
                    ${renderField({
                        id: 'prof-recovery-email',
                        type: 'email',
                        label: 'Correo Secundario de Respaldo',
                        icon: 'bi-envelope-at-fill',
                        value: recoveryMail,
                        disabled: true,
                        hint: 'Disponible próximamente para recuperación alternativa.',
                        className: 'mb-0'
                    })}
                    ${renderField({
                        id: 'sec-login-alerts',
                        type: 'switch',
                        label: 'Recibir alertas por correo al iniciar sesión en un equipo nuevo',
                        disabled: true,
                        className: 'mb-0'
                    })}
                </div>
            </div>
        </div>
    `;

    return `
        <div id="tab-profile-security" class="d-flex flex-column gap-3">
            ${renderSubtabs({
                id: 'security-subtabs',
                tabs: [
                    { id: 'pin', label: 'PIN Operativo', icon: 'bi-key-fill', html: pinPanelHtml },
                    { id: 'mfa', label: 'Doble Factor (2FA)', icon: 'bi-shield-check', html: mfaPanelHtml },
                    { id: 'password', label: 'Contraseña', icon: 'bi-shield-lock-fill', html: passwordPanelHtml },
                    { id: 'backup', label: 'Respaldo & Bloqueo', icon: 'bi-hourglass-split', html: backupPanelHtml }
                ]
            })}
        </div>
    `;
};

export default ProfileSecurityTab;
