/**
 * @fileoverview profile-general-controller - Controlador de Identidad General con validación instantánea.
 * @module modules/profile/logic/profile-general-controller
 */
import userService from '@/modules/auth/services/UserService.js';
import { sessionState } from '@/core/state/session.js';
import { $id, $on, $val, $text, setButtonLoading } from '@/shared/utils/dom.js';
import { formatDocId, formatPhone } from './profile-field-parsers.js';

const DOC_NUM_REGEX = /^[\d-]{5,14}$/;
const PHONE_NUM_REGEX = /^[\d\s()-]{6,15}$/;

function setFieldError(inputId, message = '') {
    const input = $id(inputId);
    const errEl = $id(`${inputId}-error`);
    const fieldWrap = input?.closest('.ui-field');
    if (!input || !errEl) return !message;
    if (message) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
        fieldWrap?.classList.add('ui-field--invalid');
        $text(errEl, message);
        errEl.hidden = false;
        return false;
    }
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    fieldWrap?.classList.remove('ui-field--invalid');
    $text(errEl, '');
    errEl.hidden = true;
    return true;
}

function validateFields() {
    const username = $val('prof-username').trim();
    const firstName = $val('prof-firstname').trim();
    const lastName = $val('prof-lastname').trim();
    const taxId = $val('prof-tax-id').trim();
    const phone = $val('prof-phone').trim();

    const okUser = setFieldError('prof-username', !username || username.length < 3 ? 'Ingresa un alias de al menos 3 caracteres.' : '');
    const okFirst = setFieldError('prof-firstname', !firstName ? 'El nombre es obligatorio.' : '');
    const okLast = setFieldError('prof-lastname', !lastName ? 'El apellido es obligatorio.' : '');
    const okTax = setFieldError('prof-tax-id', taxId && !DOC_NUM_REGEX.test(taxId) ? 'Ingresa un número de documento válido.' : '');
    const okPhone = setFieldError('prof-phone', phone && !PHONE_NUM_REGEX.test(phone) ? 'Ingresa un número válido (mínimo 6 dígitos).' : '');

    return okUser && okFirst && okLast && okTax && okPhone;
}

export const ProfileGeneralController = {
    bind({ signal, notify, clearDirty, markDirty, onSaved }) {
        const form = $id('form-profile-general');
        if (!form) return;

        $on(form, 'input', (e) => {
            markDirty?.('general');
            if (['prof-username', 'prof-firstname', 'prof-lastname', 'prof-tax-id', 'prof-phone'].includes(e.target?.id)) {
                validateFields();
            }
        }, { signal });
        $on(form, 'change', () => markDirty?.('general'), { signal });
        $on(form, 'blur', () => validateFields(), { signal, capture: true });

        $on(form, 'submit', async (e) => {
            e.preventDefault();
            if (!validateFields()) {
                notify?.('warning', 'Revisa los campos marcados antes de guardar.', 3500);
                return;
            }

            const submitBtn = $id('btn-save-profile-general');
            if (submitBtn) {
                submitBtn.disabled = true;
                setButtonLoading(submitBtn, true, 'Guardando...');
            }

            const username = $val('prof-username').trim();
            const mail = $val('prof-email').trim() || sessionState.get().user?.email || '';
            const firstName = $val('prof-firstname').trim();
            const lastName = $val('prof-lastname').trim();
            const parsedTimeout = parseInt(form.dataset.timeout || '30', 10);

            try {
                const res = await userService.updateProfile({
                    username,
                    mail,
                    firstName,
                    lastName,
                    tax_id: formatDocId($val('prof-doc-type'), $val('prof-tax-id')),
                    phone: formatPhone($val('prof-phone-code'), $val('prof-phone')),
                    timezone: form.dataset.timezone || 'America/Caracas',
                    preferred_currency: form.dataset.currency || 'VES_BCV',
                    language: form.dataset.language || 'es_VE',
                    active_mode: form.dataset.activeMode || 'owner',
                    session_timeout_mins: Number.isNaN(parsedTimeout) ? 30 : parsedTimeout,
                    fiscal_address: form.dataset.fiscalAddress || '',
                    city_state: form.dataset.cityState || ''
                });

                if (!res.success) {
                    notify?.('danger', res.error || 'No se pudieron guardar los cambios.', 4000);
                } else {
                    clearDirty?.('general');
                    notify?.('success', 'Identidad actualizada correctamente.', 3500);
                    onSaved?.(res.data);
                }
            } catch (err) {
                notify?.('danger', err.message || 'Error al actualizar tu identidad.', 4000);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    setButtonLoading(submitBtn, false);
                }
            }
        }, { signal });
    }
};

export default ProfileGeneralController;
