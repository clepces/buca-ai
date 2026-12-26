/**
 * @fileoverview profile-security-controller - Controlador de Seguridad, MFA 2FA, PIN, Contraseña y Bloqueo.
 * @module modules/profile/logic/profile-security-controller
 */
import { AuthService } from '@/modules/auth/services/AuthService.js';
import { SupabaseProvider } from '@/modules/auth/services/SupabaseProvider.js';
import { SupabaseDriver } from '@/core/storage/drivers/SupabaseDriver.js';
import { LocalDriver } from '@/core/storage/drivers/LocalDriver.js';
import { sessionState } from '@/core/state/session.js';
import { MFAEnrollmentModal } from '../components/MFAEnrollmentModal.js';
import { eventBus } from '@/core/eventBus/index.js';
import { bindSubtabs } from '@/shared/ui/templates/ui-subtabs.js';
import { bindRichSelects } from '@/shared/ui/primitives/ui-field.js';
import { $id, $$, $on, $val, $mount, $text, $className, setButtonLoading } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { Logger } from '@/shared/utils/logger.js';
import { hashPinPbkdf2, checkPasswordComplexity, updateReqNode, updateStrengthMeter } from './profile-security-helpers.js';

export const ProfileSecurityController = {
    bind({ signal, notify }) {
        bindSubtabs($id('security-subtabs'), { signal });
        bindRichSelects($id('tab-profile-security'), { signal });
        this._bindPin(signal, notify);
        this._bindMfa(signal, notify);
        this._bindPasswordForm(signal, notify);
        this._bindInactivityLock(signal, notify);
    },

    _bindPin(signal, notify) {
        const pinInput = $id('prof-pin-code');
        const errPin = $id('err-prof-pin');
        const toggleBtn = $id('btn-toggle-pin');
        const savePinBtn = $id('btn-save-pin');
        const pinBadge = $id('pin-status-badge');
        const pinDateEl = $id('pin-updated-at-label');

        const validatePin = () => {
            if (!pinInput || !errPin) return false;
            const raw = pinInput.value.trim();
            if (raw && !/^\d{4,6}$/.test(raw)) {
                pinInput.classList.add('is-invalid');
                $text(errPin, 'El PIN debe tener entre 4 y 6 dígitos numéricos.');
                errPin.classList.remove('d-none');
                return false;
            }
            pinInput.classList.remove('is-invalid');
            $text(errPin, '');
            errPin.classList.add('d-none');
            return true;
        };

        if (pinInput) {
            $on(pinInput, 'input', validatePin, { signal });
            $on(pinInput, 'blur', validatePin, { signal });
        }

        if (toggleBtn && pinInput) {
            $on(toggleBtn, 'click', () => {
                const isPwd = pinInput.type === 'password';
                pinInput.type = isPwd ? 'text' : 'password';
                $mount(toggleBtn, `<i class="bi bi-eye${isPwd ? '-slash' : ''}-fill" aria-hidden="true"></i>`);
            }, { signal });
        }

        if (savePinBtn && pinInput) {
            $on(savePinBtn, 'click', async () => {
                const rawPin = pinInput.value.trim();
                if (!/^\d{4,6}$/.test(rawPin)) {
                    validatePin();
                    notify?.('warning', 'El PIN debe contener entre 4 y 6 dígitos numéricos.', 3500);
                    pinInput.focus();
                    return;
                }
                const uid = sessionState.get().user?.uid;
                if (!uid) return;

                savePinBtn.disabled = true;
                setButtonLoading(savePinBtn, true, 'Guardando...');
                try {
                    const pinPayload = await hashPinPbkdf2(rawPin);
                    const nowIso = new Date().toISOString();
                    const saved = await new SupabaseDriver().set(`operator_pin_${uid}`, { ...pinPayload, updated_at: nowIso });
                    if (!saved) throw new Error('No se pudo guardar el PIN.');
                    pinInput.value = '';
                    pinInput.placeholder = '•••• (configurado)';
                    if (pinBadge) {
                        $className(pinBadge, 'badge bg-success-subtle text-success border border-success-subtle fw-bold profile-badge-micro');
                        $text(pinBadge, 'Configurado');
                    }
                    if (pinDateEl) {
                        $text(pinDateEl, new Date(nowIso).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }));
                    }
                    notify?.('success', 'PIN operativo guardado con seguridad.', 3500);
                } catch (err) {
                    notify?.('danger', err.message || 'Error guardando el PIN.', 4000);
                } finally {
                    savePinBtn.disabled = false;
                    setButtonLoading(savePinBtn, false);
                }
            }, { signal });
        }
    },

    _bindMfa(signal, notify) {
        const btnSetup = $id('btn-setup-totp');
        const listEl = $id('mfa-factors-list');
        const badgeEl = $id('mfa-status-badge');

        if (btnSetup) {
            $on(btnSetup, 'click', () => MFAEnrollmentModal.show(), { signal });
        }

        const refreshFactors = async () => {
            if (!listEl) return;
            try {
                const factors = await SupabaseProvider.mfaListFactors();
                const totpList = (factors?.totp || factors?.all || []).filter((f) => f.status === 'verified');
                const active = totpList.length > 0;

                if (badgeEl) {
                    $className(badgeEl, `badge ${active ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary'} border fw-bold profile-badge-micro`);
                    $text(badgeEl, active ? 'Verificación en 2 pasos activa' : 'Sin activar');
                }
                const headerBadge = $id('ui-modal-badge');
                if (headerBadge) {
                    $className(headerBadge, `badge badge--${active ? 'success' : 'warning'} ui-modal__badge`);
                    $text(headerBadge, active ? '2FA Activo' : '2FA Pendiente');
                }

                if (!active) {
                    $mount(listEl, '<div class="small text-muted">No hay aplicaciones autenticadoras vinculadas actualmente.</div>');
                    return;
                }

                const html = totpList.map((f) => `
                    <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 bg-body border">
                        <div class="min-w-0">
                            <div class="small fw-semibold text-main text-truncate d-flex align-items-center gap-1">
                                <i class="bi bi-shield-check text-success flex-shrink-0" aria-hidden="true"></i>
                                <span class="text-truncate">${escapeHTML(f.friendly_name || 'Autenticador 2FA')}</span>
                            </div>
                            <div class="profile-subtext-micro text-muted">Activo &bull; ${escapeHTML(f.id.slice(0, 8))}...</div>
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-0.5 profile-badge-micro btn-unenroll-mfa flex-shrink-0" data-factor-id="${escapeHTML(f.id)}" data-confirm="0">Desvincular</button>
                    </div>
                `).join('');
                $mount(listEl, html);
            } catch (err) {
                Logger.warn({ layer: 'UI', role: 'CLASS', target: 'ProfileSecurityController', message: 'Error consultando MFA.', data: err?.message });
                $mount(listEl, '<div class="small text-muted">No se pudo verificar el estado de doble factor.</div>');
            }
        };

        if (listEl) {
            $on(listEl, 'click', async (e) => {
                const btn = e.target.closest('.btn-unenroll-mfa');
                if (!btn) return;
                if (btn.getAttribute('data-confirm') !== '1') {
                    btn.setAttribute('data-confirm', '1');
                    $text(btn, 'Confirmar');
                    notify?.('warning', 'Pulsa Confirmar para desvincular este autenticador.', 3000);
                    return;
                }
                const factorId = btn.getAttribute('data-factor-id');
                btn.disabled = true;
                try {
                    const res = await SupabaseProvider.mfaUnenroll(factorId);
                    if (res?.error) throw res.error;
                    notify?.('success', 'Autenticador desvinculado.', 3000);
                    await refreshFactors();
                } catch (err) {
                    notify?.('danger', err?.message || 'Error al desvincular el autenticador.', 4000);
                    btn.disabled = false;
                }
            }, { signal });
        }

        const unsub = eventBus.on('profile:mfa-enrolled', refreshFactors);
        signal?.addEventListener('abort', () => {
            if (typeof unsub === 'function') unsub();
        }, { once: true });

        refreshFactors();
    },

    _bindPasswordForm(signal, notify) {
        const form = $id('form-profile-password');
        const pwdNew = $id('pwd-new');
        if (!form) return;

        $$('.btn-toggle-pwd', form).forEach((btn) => {
            $on(btn, 'click', () => {
                const target = $id(btn.getAttribute('data-target'));
                if (!target) return;
                const isPwd = target.type === 'password';
                target.type = isPwd ? 'text' : 'password';
                $mount(btn, `<i class="bi bi-eye${isPwd ? '-slash' : ''}" aria-hidden="true"></i>`);
            }, { signal });
        });

        if (pwdNew) {
            $on(pwdNew, 'input', () => {
                const r = checkPasswordComplexity(pwdNew.value);
                updateReqNode('req-len', r.len);
                updateReqNode('req-upper', r.upper);
                updateReqNode('req-num', r.num);
                updateReqNode('req-spec', r.spec);
                updateStrengthMeter(r);
            }, { signal });
        }

        $on(form, 'submit', async (e) => {
            e.preventDefault();
            const currentPwd = $val('pwd-current');
            const newPwd = $val('pwd-new');
            const confirmPwd = $val('pwd-confirm');
            const submitBtn = $id('btn-save-profile-password');

            if (!currentPwd || !newPwd || !confirmPwd) {
                notify?.('warning', 'Completa los tres campos de contraseña.', 3500);
                return;
            }
            if (newPwd !== confirmPwd) {
                notify?.('warning', 'La nueva contraseña y su confirmación no coinciden.', 3500);
                return;
            }
            const r = checkPasswordComplexity(newPwd);
            if (!r.len || !r.upper || !r.num || !r.spec) {
                notify?.('warning', 'La nueva contraseña no cumple todos los requisitos de seguridad.', 3500);
                return;
            }

            if (submitBtn) {
                submitBtn.disabled = true;
                setButtonLoading(submitBtn, true, 'Actualizando...');
            }

            try {
                const res = await AuthService.updatePassword(newPwd);
                if (!res?.success) throw new Error(res?.error || 'No se pudo actualizar la contraseña.');

                form.reset();
                ['req-len', 'req-upper', 'req-num', 'req-spec'].forEach((id) => updateReqNode(id, false));
                updateStrengthMeter({ len: false, upper: false, num: false, spec: false });
                notify?.('success', 'Contraseña actualizada correctamente.', 4000);
            } catch (err) {
                notify?.('danger', err.message || 'Contraseña actual incorrecta o error al actualizar.', 4000);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    setButtonLoading(submitBtn, false);
                }
            }
        }, { signal });
    },

    _bindInactivityLock(signal, notify) {
        const btn = $id('btn-save-inactivity-lock');
        const sel = $id('sec-session-timeout');
        if (!btn || !sel) return;

        $on(btn, 'click', async () => {
            const uid = sessionState.get().user?.uid;
            if (!uid) return;
            const mins = parseInt(sel.value, 10);
            const timeoutMins = Number.isNaN(mins) ? 30 : mins;
            setButtonLoading(btn, true, 'Guardando...');
            try {
                const driver = new LocalDriver();
                const current = (await driver.get(`user_prefs_${uid}`)) || {};
                await driver.set(`user_prefs_${uid}`, { ...current, session_timeout_mins: timeoutMins });
                notify?.('success', 'Tiempo de bloqueo por inactividad guardado.', 3000);
            } catch {
                notify?.('danger', 'No se pudo guardar la preferencia de bloqueo.', 3000);
            } finally {
                setButtonLoading(btn, false);
            }
        }, { signal });
    }
};

export default ProfileSecurityController;
