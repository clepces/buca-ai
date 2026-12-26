/**
 * ProfileGeneralTab - Vista en 2 columnas: Información Personal + Configuración Básica.
 * @module modules/profile/components/parts/ProfileGeneralTab
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { DOC_TYPES, PHONE_CODES, parseDocId, parsePhone } from '../../logic/profile-field-parsers.js';

export const ProfileGeneralTab = (data = {}) => {
    const username = data.username || '';
    const email = data.email || '';
    const firstName = data.firstName || '';
    const lastName = data.lastName || '';
    const taxId = data.taxId || data.tax_id || '';
    const phone = data.phone || '';
    const twoFactor = Boolean(data.twoFactor);
    const isProfileIncomplete = !taxId || !phone;

    const doc = parseDocId(taxId);
    const tel = parsePhone(phone);

    const personalGrid = `
        <div class="row g-3">
            <div class="col-12 col-md-6">
                ${renderField({
                    id: 'prof-username',
                    label: 'Alias de Usuario',
                    icon: 'bi-at',
                    value: username,
                    required: true,
                    placeholder: 'Ej. juanperez',
                    badge: { text: 'Obligatorio', tone: 'primary' },
                    hint: 'Visible en firmas y reportes.',
                    className: 'mb-0'
                })}
            </div>
            <div class="col-12 col-md-6">
                <div class="row g-2">
                    <div class="col-4">
                        ${renderField({
                            id: 'prof-doc-type',
                            type: 'select',
                            label: 'Tipo',
                            value: doc.type,
                            options: DOC_TYPES,
                            className: 'mb-0'
                        })}
                    </div>
                    <div class="col-8">
                        ${renderField({
                            id: 'prof-tax-id',
                            label: 'Documento / RIF',
                            value: doc.num,
                            placeholder: 'Ej. 12345678',
                            badge: !taxId ? { text: 'Pendiente', tone: 'warning' } : null,
                            className: 'mb-0'
                        })}
                    </div>
                </div>
            </div>
            <div class="col-12 col-md-6">
                ${renderField({
                    id: 'prof-firstname',
                    label: 'Nombres',
                    icon: 'bi-person',
                    value: firstName,
                    required: true,
                    placeholder: 'Ej. David',
                    className: 'mb-0'
                })}
            </div>
            <div class="col-12 col-md-6">
                ${renderField({
                    id: 'prof-lastname',
                    label: 'Apellidos',
                    icon: 'bi-person',
                    value: lastName,
                    required: true,
                    placeholder: 'Ej. Tovar',
                    className: 'mb-0'
                })}
            </div>
            <div class="col-12">
                <div class="row g-2">
                    <div class="col-4 col-sm-3">
                        ${renderField({
                            id: 'prof-phone-code',
                            type: 'select',
                            label: 'País',
                            value: tel.code,
                            options: PHONE_CODES,
                            className: 'mb-0'
                        })}
                    </div>
                    <div class="col-8 col-sm-9">
                        ${renderField({
                            id: 'prof-phone',
                            type: 'tel',
                            label: 'Teléfono / WhatsApp',
                            icon: 'bi-telephone',
                            value: tel.num,
                            placeholder: 'Ej. 412-0000000',
                            badge: !phone ? { text: 'Recomendado', tone: 'warning' } : null,
                            hint: 'Para alertas de seguridad y avisos.',
                            className: 'mb-0'
                        })}
                    </div>
                </div>
            </div>
        </div>
    `;

    const basicConfigHtml = `
        <div class="d-flex flex-column gap-3">
            ${renderField({
                id: 'prof-email',
                type: 'email',
                label: 'Correo Principal',
                icon: 'bi-envelope-check',
                value: email,
                readonly: true,
                badge: { text: 'Verificado', tone: 'success' },
                hint: 'Solo lectura. Vinculado al acceso de tu cuenta.',
                controlClass: 'opacity-75',
                className: 'mb-0'
            })}

            <div class="p-2.5 rounded-3 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2">
                <div class="min-w-0">
                    <div class="x-small fw-bold text-main">Contraseña de acceso</div>
                    <div class="x-small text-muted">Actualiza tu clave periódicamente.</div>
                </div>
                <button type="button" class="btn btn-xs btn-outline-primary rounded-pill flex-shrink-0" data-nav-target="security">
                    Gestionar
                </button>
            </div>

            <div class="p-2.5 rounded-3 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2">
                <div class="min-w-0">
                    <div class="x-small fw-bold text-main">Verificación en 2 Pasos (2FA)</div>
                    <div class="x-small text-muted">${twoFactor ? 'Activa en tu cuenta' : 'Aún no configurada'}</div>
                </div>
                <button type="button" class="btn btn-xs ${twoFactor ? 'btn-outline-success' : 'btn-outline-warning'} rounded-pill flex-shrink-0" data-nav-target="security">
                    ${twoFactor ? 'Verificada' : 'Configurar'}
                </button>
            </div>
        </div>
    `;

    return `
        <div id="tab-profile-general" class="d-flex flex-column gap-3">
            ${isProfileIncomplete ? `
                <div class="alert alert-warning border border-warning-subtle bg-warning-subtle text-warning-emphasis p-3 rounded-3 mb-0 shadow-xs">
                    <i class="bi bi-exclamation-triangle-fill flex-shrink-0" aria-hidden="true"></i>
                    <div class="min-w-0">
                        <div class="fw-bold small">Completa tu información personal</div>
                        <div class="x-small opacity-85">Agrega tu documento y teléfono para recibir alertas de seguridad.</div>
                    </div>
                </div>
            ` : ''}

            <form id="form-profile-general" novalidate
                data-timezone="${escapeHTML(data.timezone || 'America/Caracas')}"
                data-currency="${escapeHTML(data.preferred_currency || 'VES_BCV')}"
                data-language="${escapeHTML(data.language || 'es_VE')}"
                data-timeout="${escapeHTML(String(data.session_timeout_mins ?? 30))}"
                data-active-mode="${escapeHTML(data.activeMode || data.active_mode || 'owner')}"
                data-fiscal-address="${escapeHTML(data.fiscalAddress || data.fiscal_address || '')}"
                data-city-state="${escapeHTML(data.cityState || data.city_state || '')}">
                <div class="row g-3">
                    <div class="col-12 col-xl-6">
                        ${renderSectionCard({
                            icon: 'bi-person-vcard-fill',
                            title: 'Información personal',
                            description: 'Datos básicos de tu cuenta en la plataforma.',
                            className: 'h-100',
                            content: personalGrid
                        })}
                    </div>
                    <div class="col-12 col-xl-6">
                        ${renderSectionCard({
                            icon: 'bi-gear-fill',
                            title: 'Configuración básica',
                            description: 'Accesos principales y estado de protección.',
                            className: 'h-100',
                            content: basicConfigHtml
                        })}
                    </div>
                </div>
            </form>
        </div>
    `;
};

export default ProfileGeneralTab;
