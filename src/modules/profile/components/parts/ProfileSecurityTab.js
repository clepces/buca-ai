/**
 * ProfileSecurityTab - Centro de Seguridad usando renderField + renderButton (ui-field / ui-button)
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';

export const ProfileSecurityTab = (data = {}) => {
    const { twoFactor = false, recoveryMail = '', hasPinConfigured = false } = data;

    const pinToggleBtn = renderButton({
        id: 'btn-toggle-pin',
        variant: 'ghost',
        size: 'xs',
        iconLeft: 'bi-eye-fill',
        title: 'Mostrar u ocultar PIN',
        ariaLabel: 'Mostrar u ocultar PIN'
    });

    const pwdToggle = (targetId) => renderButton({
        variant: 'ghost',
        size: 'xs',
        iconLeft: 'bi-eye',
        className: 'btn-toggle-pwd',
        title: 'Mostrar u ocultar contraseña',
        ariaLabel: 'Mostrar contraseña',
        attrs: { 'data-target': targetId }
    });

    return `
        <div id="tab-profile-security">
            <div class="alert alert-danger border border-danger-subtle bg-danger-subtle text-danger-emphasis p-3 rounded-4 mb-4 d-flex align-items-start gap-3 shadow-xs">
                <div class="profile-icon-box-sm rounded-circle bg-danger text-white d-flex align-items-center justify-content-center flex-shrink-0">
                    <i class="bi bi-shield-exclamation"></i>
                </div>
                <div>
                    <div class="fw-bold small">Zona de Seguridad, PIN Operativo & Control Estricto</div>
                    <div class="small opacity-85 profile-subtext-micro">
                        Las credenciales maestras, el PIN Universal (PBKDF2-SHA256) y los factores 2FA protegen cierres de caja y anulaciones.
                    </div>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <div class="col-12 col-lg-6">
                    <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100 d-flex flex-column">
                        <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                            <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                                <i class="bi bi-key-fill text-warning"></i> PIN Universal (4-6 Dígitos)
                            </h5>
                            <span id="pin-status-badge" class="badge ${hasPinConfigured ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border-warning-subtle'} border fw-bold profile-badge-micro">
                                ${hasPinConfigured ? 'Configurado' : 'Pendiente'}
                            </span>
                        </div>

                        <div class="alert alert-warning border-0 bg-warning-subtle text-warning-emphasis p-2.5 rounded-3 mb-3 d-flex align-items-start gap-2 profile-subtext-micro">
                            <i class="bi bi-info-circle-fill text-warning fs-6 flex-shrink-0 mt-0.5"></i>
                            <div>Se exige para desbloquear cajas, autorizar anulaciones y firmar arqueos. Cifrado con PBKDF2 + Salt.</div>
                        </div>

                        <div class="mb-3">
                            ${renderField({
                                id: 'prof-pin-code',
                                type: 'password',
                                label: hasPinConfigured ? 'Nuevo PIN Operativo' : 'Definir PIN Operativo',
                                icon: 'bi-shield-lock',
                                placeholder: hasPinConfigured ? '•••• (oculto)' : '4 a 6 dígitos',
                                hint: 'Solo números (4 a 6 dígitos).',
                                controlClass: 'fw-bold font-monospace',
                                suffixHtml: pinToggleBtn,
                                attrs: { inputmode: 'numeric', pattern: '[0-9]{4,6}', maxlength: '6', autocomplete: 'off' }
                            })}
                        </div>

                        <div class="mt-auto">
                            ${renderButton({
                                id: 'btn-save-pin',
                                variant: 'warning',
                                size: 'sm',
                                pill: true,
                                iconLeft: 'bi-shield-check',
                                label: 'Guardar PIN Cifrado',
                                className: 'w-100 fw-bold'
                            })}
                        </div>
                    </div>
                </div>

                <div class="col-12 col-lg-6">
                    <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100">
                        <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                            <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                                <i class="bi bi-shield-check text-success"></i> Doble Factor 2FA & Cuenta
                            </h5>
                            <span id="mfa-status-badge" class="badge ${twoFactor ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary'} border fw-bold profile-badge-micro">
                                ${twoFactor ? 'AAL2 Activo' : 'Sin TOTP'}
                            </span>
                        </div>

                        <div class="card border rounded-4 p-3 bg-body-tertiary mb-3 shadow-xs">
                            <div class="d-flex align-items-center justify-content-between mb-2">
                                <span class="small fw-bold text-muted text-uppercase">
                                    <i class="bi bi-qr-code text-success me-1"></i>Factores TOTP (RFC 6238)
                                </span>
                            </div>
                            <div id="mfa-factors-list" class="d-flex flex-column gap-2 mb-2">
                                <div class="small text-muted">Consultando factores en Supabase Auth...</div>
                            </div>
                            ${renderButton({
                                id: 'btn-setup-totp',
                                variant: 'outline',
                                size: 'sm',
                                pill: true,
                                iconLeft: 'bi-qr-code-scan',
                                label: 'Vincular Google Authenticator (MFA)',
                                className: 'w-100'
                            })}
                        </div>

                        <div class="card border rounded-4 p-3 bg-body-tertiary shadow-xs">
                            ${renderField({
                                id: 'prof-recovery-email',
                                type: 'email',
                                label: 'Correo Principal Verificado',
                                icon: 'bi-envelope-at-fill',
                                value: escapeHTML(recoveryMail),
                                readonly: true,
                                hint: 'Gestionado por Supabase Auth para recuperación.'
                            })}
                        </div>
                    </div>
                </div>
            </div>

            <div class="card border rounded-4 p-3 p-md-4 profile-security-dark-card shadow-xs mb-2">
                <div class="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-danger-subtle">
                    <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                        <i class="bi bi-shield-lock-fill text-danger fs-5"></i> Cambiar Contraseña Maestra
                    </h5>
                    <span class="badge bg-danger text-white font-monospace profile-badge-micro">
                        <i class="bi bi-exclamation-octagon-fill me-1"></i>ZONA PROTEGIDA
                    </span>
                </div>

                <form id="form-profile-password" novalidate>
                    <div class="row g-3 mb-3">
                        <div class="col-12 col-md-4">
                            ${renderField({ id: 'pwd-current', type: 'password', label: 'Contraseña Actual', icon: 'bi-key', placeholder: '••••••••', required: true, suffixHtml: pwdToggle('pwd-current'), attrs: { autocomplete: 'current-password' } })}
                        </div>
                        <div class="col-12 col-md-4">
                            ${renderField({ id: 'pwd-new', type: 'password', label: 'Nueva Contraseña', icon: 'bi-lock', placeholder: '••••••••', required: true, suffixHtml: pwdToggle('pwd-new'), attrs: { autocomplete: 'new-password' } })}
                        </div>
                        <div class="col-12 col-md-4">
                            ${renderField({ id: 'pwd-confirm', type: 'password', label: 'Confirmar Contraseña', icon: 'bi-check2-circle', placeholder: '••••••••', required: true, suffixHtml: pwdToggle('pwd-confirm'), attrs: { autocomplete: 'new-password' } })}
                        </div>
                    </div>

                    <div class="profile-pwd-complexity-box mb-0">
                        <div class="fw-bold small text-main mb-2 profile-subtext-micro d-flex align-items-center gap-1.5">
                            <i class="bi bi-shield-check text-primary fs-6"></i>Requisitos de Complejidad (validación en tiempo real):
                        </div>
                        <div class="row g-2 text-muted profile-subtext-micro">
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-len"><i class="bi bi-circle text-muted"></i><span>Mínimo 8 caracteres</span></div>
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-upper"><i class="bi bi-circle text-muted"></i><span>Una mayúscula (A-Z)</span></div>
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-num"><i class="bi bi-circle text-muted"></i><span>Un número (0-9)</span></div>
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-spec"><i class="bi bi-circle text-muted"></i><span>Un símbolo (!@#$)</span></div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    `;
};

export default ProfileSecurityTab;
