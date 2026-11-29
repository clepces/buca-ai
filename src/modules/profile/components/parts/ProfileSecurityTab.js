/**
 * ProfileSecurityTab - Centro de Seguridad de Cuenta: PIN Hash, MFA TOTP Real y Contraseña Maestra.
 * =========================================================================================
 */
import { escapeHTML } from '@/shared/utils/security.js';

export const ProfileSecurityTab = (data = {}) => {
    const { twoFactor = false, recoveryMail = '', hasPinConfigured = false } = data;

    return `
        <div id="tab-profile-security">
            <div class="alert alert-danger border border-danger-subtle bg-danger-subtle text-danger-emphasis p-3 rounded-4 mb-4 d-flex align-items-start gap-3 shadow-xs">
                <div class="profile-icon-box-sm rounded-circle bg-danger text-white d-flex align-items-center justify-content-center flex-shrink-0">
                    <i class="bi bi-shield-exclamation"></i>
                </div>
                <div>
                    <div class="fw-bold small">Zona de Seguridad, PIN Operativo & Control Estricto</div>
                    <div class="small opacity-85 profile-subtext-micro">
                        Las credenciales maestras, el PIN Universal (almacenado cifrado SHA-256) y los factores 2FA protegen cierres de caja y anulaciones.
                    </div>
                </div>
            </div>

            <div class="row g-3 mb-4">
                <!-- COLUMNA IZQUIERDA: PIN UNIVERSAL -->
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
                            <div>Se exige para desbloquear cajas, autorizar anulaciones y firmar arqueos. Nunca se guarda en texto plano.</div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label small fw-bold text-muted text-uppercase mb-1">
                                ${hasPinConfigured ? 'Nuevo PIN Operativo' : 'Definir PIN Operativo'}
                            </label>
                            <div class="input-group">
                                <span class="input-group-text bg-body-tertiary border text-warning"><i class="bi bi-shield-lock"></i></span>
                                <input type="password" id="prof-pin-code" class="form-control glass-input fw-bold font-monospace" inputmode="numeric" pattern="[0-9]{4,6}" placeholder="${hasPinConfigured ? '•••• (oculto)' : '4 a 6 dígitos'}" maxlength="6">
                                <button class="btn btn-outline-secondary" type="button" id="btn-toggle-pin" title="Mostrar/Ocultar PIN" aria-label="Mostrar u ocultar PIN">
                                    <i class="bi bi-eye-fill"></i>
                                </button>
                            </div>
                            <div class="form-text text-muted profile-subtext-micro">Solo números (4 a 6 dígitos).</div>
                        </div>

                        <div class="mt-auto">
                            <button type="button" id="btn-save-pin" class="btn btn-sm btn-outline-warning text-dark w-100 rounded-pill fw-bold">
                                <i class="bi bi-shield-check me-1"></i> Guardar PIN Cifrado
                            </button>
                        </div>
                    </div>
                </div>

                <!-- COLUMNA DERECHA: DOBLE FACTOR 2FA & RECUPERACIÓN -->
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
                            <button type="button" class="btn btn-sm btn-outline-primary w-100 rounded-pill d-flex align-items-center justify-content-center gap-1.5" id="btn-setup-totp">
                                <i class="bi bi-qr-code-scan"></i>
                                <span>Vincular Google Authenticator (MFA)</span>
                            </button>
                        </div>

                        <div class="card border rounded-4 p-3 bg-body-tertiary shadow-xs">
                            <label class="form-label small fw-bold text-muted text-uppercase mb-1">
                                <i class="bi bi-envelope-at-fill text-primary me-1"></i>Correo Principal Verificado
                            </label>
                            <input type="email" id="prof-recovery-email" class="form-control form-control-sm glass-input opacity-75" value="${escapeHTML(recoveryMail)}" readonly>
                            <div class="form-text text-muted profile-subtext-micro">Gestionado por Supabase Auth para recuperación de contraseña.</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- CARD 3: CAMBIAR CONTRASEÑA MAESTRA (SUBMIT EN FOOTER VIA form="form-profile-password") -->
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
                            <label class="form-label small fw-bold text-muted text-uppercase mb-1">Contraseña Actual <span class="text-danger">*</span></label>
                            <div class="input-group">
                                <span class="input-group-text bg-body-tertiary border"><i class="bi bi-key text-secondary"></i></span>
                                <input type="password" id="pwd-current" class="form-control glass-input" autocomplete="current-password" placeholder="••••••••">
                                <button class="btn btn-outline-secondary btn-toggle-pwd" type="button" data-target="pwd-current" aria-label="Mostrar contraseña"><i class="bi bi-eye"></i></button>
                            </div>
                        </div>
                        <div class="col-12 col-md-4">
                            <label class="form-label small fw-bold text-muted text-uppercase mb-1">Nueva Contraseña <span class="text-danger">*</span></label>
                            <div class="input-group">
                                <span class="input-group-text bg-body-tertiary border"><i class="bi bi-lock text-primary"></i></span>
                                <input type="password" id="pwd-new" class="form-control glass-input" autocomplete="new-password" placeholder="••••••••">
                                <button class="btn btn-outline-secondary btn-toggle-pwd" type="button" data-target="pwd-new" aria-label="Mostrar contraseña"><i class="bi bi-eye"></i></button>
                            </div>
                        </div>
                        <div class="col-12 col-md-4">
                            <label class="form-label small fw-bold text-muted text-uppercase mb-1">Confirmar Contraseña <span class="text-danger">*</span></label>
                            <div class="input-group">
                                <span class="input-group-text bg-body-tertiary border"><i class="bi bi-check2-circle text-success"></i></span>
                                <input type="password" id="pwd-confirm" class="form-control glass-input" autocomplete="new-password" placeholder="••••••••">
                                <button class="btn btn-outline-secondary btn-toggle-pwd" type="button" data-target="pwd-confirm" aria-label="Mostrar contraseña"><i class="bi bi-eye"></i></button>
                            </div>
                        </div>
                    </div>

                    <div class="profile-pwd-complexity-box mb-0">
                        <div class="fw-bold small text-main mb-2 profile-subtext-micro d-flex align-items-center gap-1.5">
                            <i class="bi bi-shield-check text-primary fs-6"></i>Requisitos de Complejidad (validación en tiempo real):
                        </div>
                        <div class="row g-2 text-muted profile-subtext-micro">
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-len">
                                <i class="bi bi-circle text-muted"></i><span>Mínimo 8 caracteres</span>
                            </div>
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-upper">
                                <i class="bi bi-circle text-muted"></i><span>Una mayúscula (A-Z)</span>
                            </div>
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-num">
                                <i class="bi bi-circle text-muted"></i><span>Un número (0-9)</span>
                            </div>
                            <div class="col-12 col-sm-6 col-md-3 d-flex align-items-center gap-1.5" id="req-spec">
                                <i class="bi bi-circle text-muted"></i><span>Un símbolo (!@#$)</span>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    `;
};

export default ProfileSecurityTab;
