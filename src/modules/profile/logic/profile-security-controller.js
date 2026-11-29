/**
 * @fileoverview profile-security-controller - Controlador real de Seguridad, MFA TOTP, PIN SHA-256 y Contraseña
 * @module modules/profile/logic/profile-security-controller
 */
import { AuthService } from '@/modules/auth/services/AuthService.js';
import { SupabaseProvider } from '@/modules/auth/services/SupabaseProvider.js';
import { SupabaseDriver } from '@/core/storage/drivers/SupabaseDriver.js';
import { sessionState } from '@/core/state/session.js';
import { MFAEnrollmentModal } from '../components/MFAEnrollmentModal.js';
import { eventBus } from '@/core/eventBus/index.js';
import { $id, $$, $on, $val, $mount, $text, $className, setButtonLoading } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { Logger } from '@/shared/utils/logger.js';

async function hashPinPbkdf2(pin) {
    const saltBytes = crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(pin),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
        keyMaterial,
        256
    );
    const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    return { hash: toHex(derivedBits), salt: toHex(saltBytes), algo: 'PBKDF2-SHA256', iterations: 100000 };
}

function updateReqNode(id, passed) {
    const el = $id(id);
    if (!el) return;
    const icon = el.querySelector('i');
    if (icon) icon.className = passed ? 'bi bi-check-circle-fill text-success' : 'bi bi-circle text-muted';
    el.classList.toggle('text-success', passed);
    el.classList.toggle('fw-semibold', passed);
}

export const ProfileSecurityController = {
    bind({ signal, notify }) {
        this._bindPin(signal, notify);
        this._bindMfa(signal, notify);
        this._bindPasswordForm(signal, notify);
    },

    _bindPin(signal, notify) {
        const pinInput = $id('prof-pin-code');
        const toggleBtn = $id('btn-toggle-pin');
        const savePinBtn = $id('btn-save-pin');
        const pinBadge = $id('pin-status-badge');

        if (toggleBtn && pinInput) {
            $on(toggleBtn, 'click', () => {
                const isPwd = pinInput.type === 'password';
                pinInput.type = isPwd ? 'text' : 'password';
                $mount(toggleBtn, `<i class="bi bi-eye${isPwd ? '-slash' : ''}-fill"></i>`);
            }, { signal });
        }

        if (savePinBtn && pinInput) {
            $on(savePinBtn, 'click', async () => {
                const rawPin = pinInput.value.trim();
                if (!/^\d{4,6}$/.test(rawPin)) {
                    notify?.('warning', 'El PIN debe contener entre 4 y 6 dígitos numéricos.', 3500);
                    pinInput.focus();
                    return;
                }
                const uid = sessionState.get().user?.uid;
                if (!uid) return;

                savePinBtn.disabled = true;
                setButtonLoading(savePinBtn, true, 'Cifrando...');
                try {
                    const pinPayload = await hashPinPbkdf2(rawPin);
                    const saved = await new SupabaseDriver().set(`operator_pin_${uid}`, { ...pinPayload, updated_at: new Date().toISOString() });
                    if (!saved) throw new Error('No se pudo guardar el PIN.');
                    pinInput.value = '';
                    pinInput.placeholder = '•••• (configurado)';
                    if (pinBadge) {
                        $className(pinBadge, 'badge bg-success-subtle text-success border border-success-subtle fw-bold profile-badge-micro');
                        $text(pinBadge, 'Configurado');
                    }
                    notify?.('success', 'PIN Universal cifrado y guardado correctamente.', 3500);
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

                if (badgeEl) {
                    const active = totpList.length > 0;
                    $className(badgeEl, `badge ${active ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary'} border fw-bold profile-badge-micro`);
                    $text(badgeEl, active ? 'AAL2 Activo' : 'Sin TOTP');
                }
                const headerBadge = $id('ui-modal-badge');
                if (headerBadge) {
                    const active = totpList.length > 0;
                    $className(headerBadge, `badge badge--${active ? 'success' : 'warning'} ui-modal__badge`);
                    $text(headerBadge, active ? 'AAL2' : 'AAL1');
                }

                if (totpList.length === 0) {
                    $mount(listEl, '<div class="small text-muted">No hay autenticadores TOTP vinculados actualmente.</div>');
                    return;
                }

                const html = totpList.map((f) => `
                    <div class="d-flex align-items-center justify-content-between p-2 rounded-3 bg-body border">
                        <div class="min-w-0">
                            <div class="small fw-semibold text-main text-truncate"><i class="bi bi-shield-check text-success me-1"></i>${escapeHTML(f.friendly_name || 'Google Authenticator')}</div>
                            <div class="profile-subtext-micro text-muted">Verificado &bull; ${escapeHTML(f.id.slice(0, 8))}...</div>
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-0.5 profile-badge-micro btn-unenroll-mfa" data-factor-id="${escapeHTML(f.id)}" data-confirm="0">Desvincular</button>
                    </div>
                `).join('');
                $mount(listEl, html);
            } catch (err) {
                Logger.warn({ layer: 'UI', role: 'CLASS', target: 'ProfileSecurityController', message: 'Error consultando MFA.', data: err?.message });
                $mount(listEl, '<div class="small text-muted">No se pudo verificar el estado 2FA.</div>');
            }
        };

        if (listEl) {
            $on(listEl, 'click', async (e) => {
                const btn = e.target.closest('.btn-unenroll-mfa');
                if (!btn) return;
                if (btn.getAttribute('data-confirm') !== '1') {
                    btn.setAttribute('data-confirm', '1');
                    $text(btn, 'Confirmar');
                    notify?.('warning', 'Pulsa Confirmar para desvincular este autenticador 2FA.', 3000);
                    return;
                }
                const factorId = btn.getAttribute('data-factor-id');
                btn.disabled = true;
                try {
                    const res = await SupabaseProvider.mfaUnenroll(factorId);
                    if (res?.error) throw res.error;
                    notify?.('success', 'Factor TOTP desvinculado.', 3000);
                    await refreshFactors();
                } catch (err) {
                    notify?.('danger', err?.message || 'Error al desvincular MFA.', 4000);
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
                $mount(btn, `<i class="bi bi-eye${isPwd ? '-slash' : ''}"></i>`);
            }, { signal });
        });

        const checkComplexity = (val) => ({
            len: val.length >= 8,
            upper: /[A-Z]/.test(val),
            num: /[0-9]/.test(val),
            spec: /[^A-Za-z0-9]/.test(val)
        });

        if (pwdNew) {
            $on(pwdNew, 'input', () => {
                const r = checkComplexity(pwdNew.value);
                updateReqNode('req-len', r.len);
                updateReqNode('req-upper', r.upper);
                updateReqNode('req-num', r.num);
                updateReqNode('req-spec', r.spec);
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
            const r = checkComplexity(newPwd);
            if (!r.len || !r.upper || !r.num || !r.spec) {
                notify?.('warning', 'La nueva contraseña no cumple todos los requisitos de complejidad.', 3500);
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
                notify?.('success', 'Contraseña maestra actualizada correctamente.', 4000);
            } catch (err) {
                notify?.('danger', err.message || 'Contraseña actual incorrecta o error al actualizar.', 4000);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    setButtonLoading(submitBtn, false);
                }
            }
        }, { signal });
    }
};

export default ProfileSecurityController;
