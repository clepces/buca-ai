/**
 * @fileoverview profile-pin-panel - Panel de PIN Operativo en 2 columnas con Guardia IA (grayscale).
 * @module modules/profile/components/parts/profile-pin-panel
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';

export function renderProfilePinPanel({ hasPinConfigured = false, pinDateLabel = 'Sin configurar' } = {}) {
    const pinToggleBtn = renderButton({
        id: 'btn-toggle-pin',
        variant: 'ghost',
        size: 'xs',
        iconLeft: 'bi-eye-fill',
        title: 'Mostrar u ocultar PIN',
        ariaLabel: 'Mostrar u ocultar PIN'
    });

    return `
        <div class="row g-3">
            <div class="col-12 col-lg-6">
                <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100 d-flex flex-column gap-3">
                    <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                        <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                            <i class="bi bi-key-fill text-warning flex-shrink-0" aria-hidden="true"></i>
                            <span>PIN Operativo (4-6 Dígitos)</span>
                        </h5>
                        <span id="pin-status-badge" class="badge ${hasPinConfigured ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border-warning-subtle'} border fw-bold profile-badge-micro">
                            ${hasPinConfigured ? 'Configurado' : 'Pendiente'}
                        </span>
                    </div>

                    <div class="alert alert-warning border-0 bg-warning-subtle text-warning-emphasis p-2.5 rounded-3 mb-0 d-flex align-items-start gap-2 profile-subtext-micro">
                        <i class="bi bi-info-circle-fill text-warning fs-6 flex-shrink-0 mt-0.5" aria-hidden="true"></i>
                        <div>Se solicita para desbloquear cajas, autorizar anulaciones, cambios de tasa y firmar arqueos.</div>
                    </div>

                    <div class="d-flex flex-wrap gap-1.5">
                        <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill x-small">POS</span>
                        <span class="badge bg-secondary-subtle text-main border rounded-pill x-small">Anulaciones</span>
                        <span class="badge bg-secondary-subtle text-main border rounded-pill x-small">Arqueos</span>
                        <span class="badge bg-secondary-subtle text-main border rounded-pill x-small">Tasas</span>
                    </div>

                    <div class="d-flex align-items-center justify-content-between x-small text-muted px-1">
                        <span>Última rotación de PIN:</span>
                        <strong id="pin-updated-at-label" class="text-main">${escapeHTML(pinDateLabel)}</strong>
                    </div>

                    <div>
                        ${renderField({
                            id: 'prof-pin-code',
                            type: 'password',
                            label: hasPinConfigured ? 'Nuevo PIN Operativo' : 'Definir PIN Operativo',
                            icon: 'bi-shield-lock',
                            placeholder: hasPinConfigured ? '•••• (oculto)' : '4 a 6 dígitos',
                            hint: 'Solo números (evita secuencias como 1234 o 0000).',
                            controlClass: 'fw-bold font-monospace',
                            suffixHtml: pinToggleBtn,
                            className: 'mb-0',
                            attrs: { inputmode: 'numeric', pattern: '[0-9]{4,6}', maxlength: '6', autocomplete: 'off' }
                        })}
                        <div id="err-prof-pin" class="invalid-feedback d-block x-small mt-1 d-none"></div>
                    </div>

                    <div class="p-2.5 rounded-3 border bg-body-tertiary profile-grayscale-block" aria-disabled="true">
                        <div class="d-flex align-items-center justify-content-between mb-1.5">
                            <span class="x-small fw-bold text-main">Rotación Programada</span>
                            <span class="badge bg-secondary-subtle text-secondary border rounded-pill x-small">Próximamente</span>
                        </div>
                        ${renderField({
                            id: 'pin-rotation-days',
                            type: 'select',
                            label: 'Solicitar cambio preventivo cada',
                            value: '60',
                            disabled: true,
                            className: 'mb-0',
                            options: [{ value: '30', label: '30 días' }, { value: '60', label: '60 días' }, { value: '90', label: '90 días' }]
                        })}
                    </div>

                    <div class="mt-auto">
                        ${renderButton({
                            id: 'btn-save-pin',
                            variant: 'warning',
                            size: 'sm',
                            pill: true,
                            iconLeft: 'bi-shield-check',
                            label: 'Guardar PIN Seguro',
                            className: 'fw-bold'
                        })}
                    </div>
                </div>
            </div>

            <div class="col-12 col-lg-6">
                <div class="card border rounded-4 p-3 p-md-4 bg-surface shadow-xs h-100 d-flex flex-column gap-2.5 profile-grayscale-block" aria-disabled="true">
                    <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                        <h5 class="fw-bold mb-0 text-main d-flex align-items-center gap-2 profile-card-title">
                            <i class="bi bi-stars text-primary flex-shrink-0" aria-hidden="true"></i>
                            <span>Guardia Inteligente &amp; IA</span>
                        </h5>
                        <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle rounded-pill x-small">IA · Próximamente</span>
                    </div>

                    <div class="p-2.5 rounded-3 border bg-body-tertiary x-small">
                        <strong class="text-main d-block mb-0.5"><i class="bi bi-robot me-1" aria-hidden="true"></i>Análisis de Comportamiento IA</strong>
                        <span class="text-muted">Detecta ráfagas de intentos fallidos o autorizaciones fuera de horario comercial para sugerir rotación inmediata.</span>
                    </div>

                    <div class="p-2.5 rounded-3 border bg-body-tertiary x-small">
                        <strong class="text-main d-block mb-0.5"><i class="bi bi-lock-fill me-1" aria-hidden="true"></i>Política de Bloqueo de PIN</strong>
                        <span class="text-muted">Suspende temporalmente el PIN tras 3 intentos fallidos y notifica al propietario del comercio.</span>
                    </div>

                    <div class="p-2.5 rounded-3 border bg-body-tertiary x-small">
                        <strong class="text-main d-block mb-0.5"><i class="bi bi-people-fill me-1" aria-hidden="true"></i>Aprobación Dual en Montos Altos</strong>
                        <span class="text-muted">Exige confirmación adicional de supervisor para anulaciones o descuentos superiores al límite configurado.</span>
                    </div>

                    <div class="p-2.5 rounded-3 border bg-body-tertiary x-small d-flex align-items-center justify-content-between gap-2 mt-auto">
                        <div>
                            <strong class="text-main d-block">OTP Operativo (10 min)</strong>
                            <span class="text-muted">Código temporal de un solo uso para autorizaciones remotas.</span>
                        </div>
                        ${renderButton({ variant: 'outline', size: 'xs', pill: true, label: 'Generar', disabled: true })}
                    </div>
                </div>
            </div>
        </div>
    `;
}

export default renderProfilePinPanel;
