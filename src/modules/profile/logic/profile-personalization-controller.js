/**
 * @fileoverview profile-personalization-controller - Controlador de Personalización UI/HUD
 * @module modules/profile/logic/profile-personalization-controller
 */
import { eventBus } from '@/core/eventBus/index.js';
import { $id, $$, $on } from '@/shared/utils/dom.js';
import HUDFeedbackManager from '@/core/engine/services/HUDFeedbackManager.js';

export const ProfilePersonalizationController = {
    bind({ signal } = {}) {
        const grid = $id('hud-position-grid');
        const testBtn = $id('btn-test-hud-toast');

        const syncUI = (activePos) => {
            if (!grid) return;
            $$('[data-hud-pos]', grid).forEach(btn => {
                const isMatch = btn.getAttribute('data-hud-pos') === activePos;
                btn.classList.toggle('border-primary', isMatch);
                btn.classList.toggle('bg-primary-subtle', isMatch);
                btn.classList.toggle('text-primary', isMatch);
                btn.classList.toggle('fw-bold', isMatch);
                btn.classList.toggle('bg-body-tertiary', !isMatch);
                const checkIcon = btn.querySelector('i:last-child');
                if (checkIcon) {
                    checkIcon.className = `bi ${isMatch ? 'bi-check-circle-fill text-primary' : 'bi-circle text-muted'}`;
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

        if (testBtn) {
            $on(testBtn, 'click', () => {
                eventBus.emit('ui:notification_hud', {
                    title: 'Vista previa HUD',
                    message: 'Así se mostrarán las notificaciones en vivo.',
                    type: 'info',
                    duration: 3000
                });
            }, { signal });
        }
    }
};

export default ProfilePersonalizationController;
