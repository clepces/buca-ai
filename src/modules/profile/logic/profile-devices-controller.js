/**
 * @fileoverview profile-devices-controller - Sesiones activas (signOut others) y dispositivos confiables.
 * @module modules/profile/logic/profile-devices-controller
 */
import { getSupabase, supabase } from '@/core/config/supabase.js';
import { sessionState } from '@/core/state/session.js';
import { bindSubtabs } from '@/shared/ui/templates/ui-subtabs.js';
import { renderModalEmptyState } from '@/shared/ui/templates/modals/modal-empty-state.js';
import { $id, $on, $mount, setButtonLoading } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';

function getCurrentDeviceMeta() {
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const os = /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /Linux/i.test(ua) ? 'Linux' : 'Dispositivo';
    const browser = /Edg\//i.test(ua) ? 'Edge' : /Chrome\//i.test(ua) ? 'Chrome' : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'Navegador';
    return { id: `${browser}-${os}`.toLowerCase(), label: `${browser} en ${os}`, added_at: new Date().toISOString() };
}

function renderTrustedRows(list) {
    if (!list.length) {
        return renderModalEmptyState({
            icon: 'bi-laptop',
            title: 'Sin dispositivos confiables guardados',
            description: 'Los equipos que marques como confiables al iniciar sesión aparecerán aquí.'
        });
    }
    return list.map((dev, idx) => `
        <div class="p-3 rounded-3 border bg-body-tertiary d-flex align-items-center justify-content-between gap-3" data-trusted-idx="${idx}">
            <div class="min-w-0">
                <div class="fw-semibold small text-main text-truncate">${escapeHTML(dev.label || dev.name || 'Equipo autorizado')}</div>
                <div class="x-small text-muted">${escapeHTML(dev.added_at ? new Date(dev.added_at).toLocaleDateString() : 'Autorizado')}</div>
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3 flex-shrink-0 btn-revoke-trusted" data-device-idx="${idx}">
                Revocar confianza
            </button>
        </div>
    `).join('');
}

export const ProfileDevicesController = {
    bind({ signal, notify, trustedDevices = [] }) {
        bindSubtabs($id('devices-subtabs'), { signal });
        let currentList = Array.isArray(trustedDevices) ? [...trustedDevices] : [];
        const trustedList = $id('trusted-devices-list');

        const btnTrust = $id('btn-trust-current-device');
        if (btnTrust) {
            $on(btnTrust, 'click', async () => {
                const uid = sessionState.get().user?.uid;
                if (!uid) return;
                const dev = getCurrentDeviceMeta();
                if (currentList.some((d) => d.id === dev.id || d.label === dev.label)) {
                    notify?.('info', 'Este dispositivo ya está registrado como confiable.', 3000);
                    return;
                }
                btnTrust.disabled = true;
                const nextList = [dev, ...currentList];
                try {
                    const client = getSupabase() || supabase;
                    const { error } = await client
                        .from('profiles')
                        .update({ trusted_devices: nextList, updated_at: new Date().toISOString() })
                        .eq('id', uid);
                    if (error) throw error;
                    currentList = nextList;
                    if (trustedList) $mount(trustedList, renderTrustedRows(currentList));
                    notify?.('success', 'Dispositivo guardado como confiable.', 3000);
                } catch (err) {
                    notify?.('danger', err?.message || 'No se pudo registrar el dispositivo.', 3500);
                } finally {
                    btnTrust.disabled = false;
                }
            }, { signal });
        }

        const btnRevokeAll = $id('btn-revoke-all-sessions');
        if (btnRevokeAll) {
            $on(btnRevokeAll, 'click', async () => {
                const step = btnRevokeAll.getAttribute('data-confirm-step');
                if (step !== '1') {
                    btnRevokeAll.setAttribute('data-confirm-step', '1');
                    $mount(btnRevokeAll, '<i class="bi bi-exclamation-triangle-fill me-1 flex-shrink-0" aria-hidden="true"></i><span>Confirmar cierre</span>');
                    notify?.('warning', 'Pulsa nuevamente para cerrar todas las demás sesiones activas.', 3500);
                    return;
                }

                btnRevokeAll.disabled = true;
                setButtonLoading(btnRevokeAll, true, 'Cerrando...');
                try {
                    const client = getSupabase() || supabase;
                    const { error } = await client.auth.signOut({ scope: 'others' });
                    if (error) throw error;
                    notify?.('success', 'Todas las demás sesiones fueron cerradas.', 3500);
                } catch (err) {
                    notify?.('danger', err.message || 'No se pudieron cerrar las demás sesiones.', 4000);
                } finally {
                    btnRevokeAll.setAttribute('data-confirm-step', '0');
                    btnRevokeAll.disabled = false;
                    setButtonLoading(btnRevokeAll, false);
                }
            }, { signal });
        }

        if (trustedList) {
            $on(trustedList, 'click', async (e) => {
                const btn = e.target.closest('.btn-revoke-trusted');
                if (!btn) return;
                const idx = parseInt(btn.getAttribute('data-device-idx'), 10);
                const uid = sessionState.get().user?.uid;
                if (Number.isNaN(idx) || !uid) return;

                btn.disabled = true;
                const nextList = currentList.filter((_, i) => i !== idx);
                try {
                    const client = getSupabase() || supabase;
                    const { error } = await client
                        .from('profiles')
                        .update({ trusted_devices: nextList, updated_at: new Date().toISOString() })
                        .eq('id', uid);
                    if (error) throw error;
                    currentList = nextList;
                    btn.closest('[data-trusted-idx]')?.remove();
                    if (currentList.length === 0) {
                        $mount(trustedList, renderModalEmptyState({
                            icon: 'bi-laptop',
                            title: 'Sin dispositivos confiables guardados',
                            description: 'Los equipos que marques como confiables al iniciar sesión aparecerán aquí.'
                        }));
                    }
                    notify?.('success', 'Confianza del dispositivo revocada.', 3000);
                } catch (err) {
                    btn.disabled = false;
                    notify?.('danger', err?.message || 'No se pudo revocar el dispositivo.', 3500);
                }
            }, { signal });
        }
    }
};

export default ProfileDevicesController;
