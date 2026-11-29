/**
 * @fileoverview profile-general-controller - Controlador de Identidad General y Avatar
 * @module modules/profile/logic/profile-general-controller
 */
import userService from '@/modules/auth/services/UserService.js';
import { sessionState } from '@/core/state/session.js';
import { $id, $on, $val, setButtonLoading } from '@/shared/utils/dom.js';

export const ProfileGeneralController = {
    bind({ signal, notify, clearDirty, markDirty, onSaved }) {
        const form = $id('form-profile-general');
        if (!form) return;

        $on(form, 'input', () => markDirty?.('general'), { signal });
        $on(form, 'change', () => markDirty?.('general'), { signal });

        const btnAvatar = $id('btn-change-avatar');
        const inputAvatar = $id('input-avatar-file');
        if (btnAvatar && inputAvatar) {
            $on(btnAvatar, 'click', () => inputAvatar.click(), { signal });
            $on(inputAvatar, 'change', () => {
                const file = inputAvatar.files?.[0];
                if (!file) return;
                notify?.('info', 'La carga de avatares en la nube estará disponible al activar Storage.', 3500);
                inputAvatar.value = '';
            }, { signal });
        }

        $on(form, 'submit', async (e) => {
            e.preventDefault();
            const submitBtn = $id('btn-save-profile-general');
            if (submitBtn) {
                submitBtn.disabled = true;
                setButtonLoading(submitBtn, true, 'Guardando...');
            }

            const username = $val('prof-username').trim();
            const mail = $val('prof-email').trim() || sessionState.get().user?.email || '';
            const firstName = $val('prof-firstname').trim();
            const lastName = $val('prof-lastname').trim();

            if (!username || !firstName || !lastName) {
                notify?.('warning', 'Alias, Nombres y Apellidos son obligatorios.', 3500);
                if (submitBtn) { submitBtn.disabled = false; setButtonLoading(submitBtn, false); }
                return;
            }

            const timeoutRaw = $val('prof-timeout');
            const parsedTimeout = timeoutRaw ? parseInt(timeoutRaw, 10) : 30;

            try {
                const res = await userService.updateProfile({
                    username,
                    mail,
                    firstName,
                    lastName,
                    tax_id: $val('prof-tax-id').trim(),
                    phone: $val('prof-phone').trim(),
                    timezone: $val('prof-timezone') || 'America/Caracas',
                    preferred_currency: $val('prof-currency') || 'VES_BCV',
                    language: $val('prof-language') || 'es_VE',
                    active_mode: $val('prof-active-mode') || 'owner',
                    session_timeout_mins: Number.isNaN(parsedTimeout) ? 30 : parsedTimeout,
                    fiscal_address: $val('prof-fiscal-address').trim(),
                    city_state: $val('prof-city-state').trim()
                });

                if (!res.success) {
                    notify?.('danger', res.error || 'Error al validar datos del perfil.', 4000);
                } else {
                    clearDirty?.('general');
                    notify?.('success', 'Identidad general actualizada en Supabase.', 3500);
                    onSaved?.(res.data);
                }
            } catch (err) {
                notify?.('danger', err.message || 'Error al actualizar perfil.', 4000);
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
