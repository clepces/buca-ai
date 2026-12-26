/**
 * @fileoverview profile-personalization-controller - Controlador de Preferencias (HUD, Tema, Densidad, Regionalización).
 * @module modules/profile/logic/profile-personalization-controller
 */
import { eventBus } from '@/core/eventBus/index.js';
import { ThemeManager } from '@/core/services/ThemeManager.js';
import { LocalDriver } from '@/core/storage/drivers/LocalDriver.js';
import { sessionState } from '@/core/state/session.js';
import { getSupabase, supabase } from '@/core/config/supabase.js';
import { $id, $$, $on, $val, setButtonLoading } from '@/shared/utils/dom.js';
import { bindRichSelects } from '@/shared/ui/primitives/ui-field.js';
import HUDFeedbackManager from '@/shared/ui/services/HUDFeedbackManager.js';

export const ProfilePersonalizationController = {
    bind({ signal, notify } = {}) {
        const root = $id('tab-profile-personalization');
        bindRichSelects(root, { signal });
        const grid = $id('hud-position-grid');
        const testBtn = $id('btn-test-hud-toast');
        const durationSel = $id('pref-hud-duration');
        const themeSel = $id('pref-theme');
        const densitySel = $id('pref-density');
        const saveRegBtn = $id('btn-save-regional');

        const syncUI = (activePos) => {
            if (!grid) return;
            $$('[data-hud-pos]', grid).forEach((btn) => {
                const isMatch = btn.getAttribute('data-hud-pos') === activePos;
                btn.classList.toggle('border-primary', isMatch);
                btn.classList.toggle('bg-primary-subtle', isMatch);
                btn.classList.toggle('text-primary', isMatch);
                btn.classList.toggle('fw-bold', isMatch);
                btn.classList.toggle('bg-body-tertiary', !isMatch);
                const checkIcon = btn.querySelector('i:last-child');
                if (checkIcon) {
                    checkIcon.className = `bi ${isMatch ? 'bi-check-circle-fill text-primary' : 'bi-circle text-muted'} flex-shrink-0`;
                }
            });
        };

        syncUI(HUDFeedbackManager.position || 'bottom-right');

        if (grid) {
            $on(grid, 'click', (e) => {
                const btn = e.target.closest('[data-hud-pos]');
                if (!btn) return;
                const pos = btn.getAttribute('data-hud-pos');
                syncUI(pos);
                eventBus.emit('ui:hud_position_changed', { position: pos, preview: true });
            }, { signal });
        }

        if (durationSel) {
            $on(durationSel, 'change', async () => {
                const duration = parseInt(durationSel.value, 10) || 4000;
                const uid = sessionState.get().user?.uid || 'anon';
                const driver = new LocalDriver();
                const current = (await driver.get(`user_prefs_${uid}`)) || {};
                await driver.set(`user_prefs_${uid}`, { ...current, hudDuration: duration });
                notify?.('info', 'Duración de avisos actualizada.', 2000);
            }, { signal });
        }

        if (testBtn) {
            $on(testBtn, 'click', () => {
                const duration = parseInt($val('pref-hud-duration'), 10) || 4000;
                eventBus.emit('ui:notification_hud', {
                    title: 'Vista previa de aviso',
                    message: 'Así se mostrarán las notificaciones en vivo.',
                    type: 'info',
                    duration
                });
            }, { signal });
        }

        if (themeSel) {
            $on(themeSel, 'change', async () => {
                const mode = themeSel.value;
                const resolved = mode === 'system'
                    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
                    : mode;
                await ThemeManager.setTheme(resolved);
                const uid = sessionState.get().user?.uid || 'anon';
                const driver = new LocalDriver();
                const current = (await driver.get(`user_prefs_${uid}`)) || {};
                await driver.set(`user_prefs_${uid}`, { ...current, themeMode: mode });
                notify?.('success', 'Tema visual aplicado.', 2000);
            }, { signal });
        }

        if (densitySel) {
            $on(densitySel, 'change', async () => {
                const density = densitySel.value || 'standard';
                document.documentElement.dataset.uiDensity = density;
                const uid = sessionState.get().user?.uid || 'anon';
                const driver = new LocalDriver();
                const current = (await driver.get(`user_prefs_${uid}`)) || {};
                await driver.set(`user_prefs_${uid}`, { ...current, uiDensity: density });
                notify?.('success', 'Densidad de interfaz actualizada.', 2000);
            }, { signal });
        }

        if (saveRegBtn) {
            $on(saveRegBtn, 'click', async () => {
                const uid = sessionState.get().user?.uid;
                if (!uid) return;
                const timezone = $val('pref-timezone') || 'America/Caracas';
                const preferred_currency = $val('pref-currency') || 'VES_BCV';
                const language = $val('pref-language') || 'es_VE';
                setButtonLoading(saveRegBtn, true, 'Guardando...');
                try {
                    const client = getSupabase() || supabase;
                    const { error } = await client
                        .from('profiles')
                        .update({ timezone, preferred_currency, language, updated_at: new Date().toISOString() })
                        .eq('id', uid);
                    if (error) throw error;
                    const driver = new LocalDriver();
                    const current = (await driver.get(`user_prefs_${uid}`)) || {};
                    await driver.set(`user_prefs_${uid}`, { ...current, language });
                    notify?.('success', 'Regionalización guardada correctamente.', 2500);
                } catch (err) {
                    notify?.('danger', err?.message || 'No se pudo guardar la regionalización.', 3500);
                } finally {
                    setButtonLoading(saveRegBtn, false);
                }
            }, { signal });
        }
    }
};

export default ProfilePersonalizationController;
