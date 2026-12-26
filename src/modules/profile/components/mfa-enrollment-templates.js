/**
 * @fileoverview Plantillas HTML para MFAEnrollmentModal.
 * @module modules/profile/components/mfa-enrollment-templates
 */
import { escapeHTML } from '@/shared/utils/security.js';

export function renderMfaReauthStepHtml(email = '') {
    return `<div id="mfa-step-container" class="p-2">
        <div class="alert alert-warning d-flex align-items-start gap-2 rounded-3 small mb-3">
            <i class="bi bi-shield-exclamation text-warning fs-5 flex-shrink-0"></i>
            <div><strong>Reautenticación:</strong> Ingrese su contraseña actual para configurar TOTP.</div>
        </div>
        <form id="mfa-reauth-form">
            <div class="mb-3"><label class="form-label small fw-bold text-muted text-uppercase mb-1">Correo</label><input type="email" class="form-control opacity-75" value="${escapeHTML(email)}" readonly></div>
            <div class="mb-3"><label class="form-label small fw-bold text-muted text-uppercase mb-1">Contraseña Actual *</label><input type="password" id="mfa-reauth-pwd" class="form-control" placeholder="••••••••" required></div>
            <div id="mfa-reauth-feedback" class="small text-danger mb-3 d-none"></div>
        </form></div>`;
}

export function renderMfaQrStepHtml() {
    return `<div class="text-center mb-3">
        <p class="small text-muted mb-2">Escanee este código con Google Authenticator o Authy:</p>
        <div class="d-flex justify-content-center p-2 rounded-3 bg-white shadow-xs mx-auto border u-box-220"><canvas id="mfa-canvas-qr" width="220" height="220"></canvas></div>
        <div class="small text-muted mt-2 mb-1">O ingrese esta clave secreta manualmente:</div>
        <div class="p-2 rounded bg-body-tertiary border font-monospace small fw-bold text-primary text-break user-select-all mb-2" id="mfa-secret-text"></div>
    </div>
    <div class="mb-3">
        <label class="form-label small fw-bold text-muted text-uppercase mb-1">Código de 6 dígitos *</label>
        <div class="input-group">
            <input type="text" id="mfa-verify-code" class="form-control text-center font-monospace fw-bold fs-5" maxlength="6" inputmode="numeric" placeholder="000000" autofocus>
            <button class="btn btn-primary fw-bold px-4" id="btn-mfa-confirm-code" type="button">Activar</button>
        </div>
        <div id="mfa-verify-feedback" class="small text-danger mt-1 d-none"></div>
    </div>`;
}

export function renderMfaSuccessStepHtml() {
    return `<div class="text-center py-3">
        <div class="profile-icon-box-sm rounded-circle bg-success text-white mx-auto d-flex align-items-center justify-content-center mb-3"><i class="bi bi-check2-circle fs-2"></i></div>
        <h5 class="fw-bold text-main mb-2">¡Autenticación en Dos Pasos Activada!</h5>
        <p class="small text-muted mb-4">Su factor TOTP ha sido verificado con éxito. El nivel AAL2 está activo.</p>
        <div class="d-flex justify-content-center"><button type="button" id="btn-mfa-finish" class="btn btn-success px-4 rounded-pill fw-bold">Entendido y Finalizar</button></div>
    </div>`;
}
