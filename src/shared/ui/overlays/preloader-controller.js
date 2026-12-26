/**
 * @fileoverview Controlador del Preloader y Badges de Estado
 * @module shared/ui/overlays/preloader-controller
 * @description Gestiona de forma segura y sin fugas las fases de carga, iconos SVG,
 * sub-estados con animación vertical (↑↓) vía Web Animations API, colores semánticos y acciones.
 */

import {
    $id, $text, $attr, $addClass, $removeClass, $mount,
    $styleVar, $create, $appendTo, $empty, $on
} from '@/shared/utils/dom.js';
import { isBrowser } from '@/core/utils/system-helper.js';
import { STATE_CLASSES, SVG_ICONS, LEAVE_MS, ENTER_MS, HOLD_MS, DEBUG_HOLD_MS } from './preloader-assets.js';

class PreloaderController {
    constructor() {
        this._currentPhase = 'boot';
        this._currentState = 'boot';
        this._isAnimating = false;
        this._isDisposed = false;
        this._activeAnims = [];
        this._holdTimer = null;
        this._queue = [];
        this._idleResolvers = [];
        this._actionsController = null;
        this._debugSlowMode = isBrowser() && window.location.search.includes('debug_preloader=1');
    }

    _isDebugSlowMode() {
        if (!this._debugSlowMode && isBrowser() && window.location.search.includes('debug_preloader=1')) {
            this._debugSlowMode = true;
        }
        return this._debugSlowMode;
    }

    getPerfTier() {
        if (!isBrowser()) return 'L0';
        const root = document.documentElement;
        return $attr(root, 'data-bne-perf') || 'L0';
    }

    setProgress(percent) {
        const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
        const bar = $id('splash-progress');
        if (bar) $styleVar(bar, '--buca-progress', `${clamped}%`);

        const pct = $id('splash-percentage');
        if (pct) $text(pct, `${clamped}%`);
    }

    updateStatus(payload = {}) {
        const preloader = $id('global-preloader');
        if (!preloader || preloader._isExiting) return;

        this._isDisposed = false;

        // En arranque normal, solo fusionar sub-estados de la misma fase si ya está en cola,
        // conservando siempre todas las fases distintas (nunca saltar de 20% a 85%).
        if (!this._isDebugSlowMode()) {
            const samePhaseIdx = this._queue.findIndex((item) => item?.phaseId === payload.phaseId);
            if (samePhaseIdx !== -1) {
                this._queue[samePhaseIdx] = payload;
                return;
            }
        }

        this._queue.push(payload);
        if (!this._isAnimating) {
            this._processNext();
        }
    }

    whenIdle() {
        if (!this._isAnimating && this._queue.length === 0) {
            return Promise.resolve();
        }
        const maxWait = this._isDebugSlowMode() ? 12000 : 5000;
        return new Promise((resolve) => {
            const fallback = setTimeout(resolve, maxWait);
            this._idleResolvers.push(() => {
                clearTimeout(fallback);
                resolve();
            });
        });
    }

    clearState() {
        const preloader = $id('global-preloader');
        if (!preloader) return;
        $removeClass(preloader, ...STATE_CLASSES);
        $addClass(preloader, 'preloader--boot');
        $attr(preloader, 'data-preloader-state', 'boot');
        this._renderActions([]);
    }

    destroy() {
        this._isDisposed = true;
        this._queue = [];
        this._isAnimating = false;
        this._cancelActiveAnims();
        if (this._holdTimer) {
            clearTimeout(this._holdTimer);
            this._holdTimer = null;
        }
        if (this._actionsController) {
            this._actionsController.abort();
            this._actionsController = null;
        }
        this._flushIdle();
    }

    _cancelActiveAnims() {
        while (this._activeAnims.length > 0) {
            const anim = this._activeAnims.pop();
            try { anim.cancel(); } catch { /* noop */ }
        }
    }

    async _animateParts(parts, keyframes, duration, easing, staggerMs, fill) {
        const anims = parts
            .filter(Boolean)
            .map((el, idx) => {
                const anim = el.animate(keyframes, {
                    duration,
                    delay: idx * staggerMs,
                    easing,
                    fill
                });
                this._activeAnims.push(anim);
                return anim;
            });
        await Promise.all(anims.map((a) => a.finished));
        this._cancelActiveAnims();
    }

    async _processNext() {
        const preloader = $id('global-preloader');
        if (this._isDisposed || !preloader || preloader._isExiting || this._queue.length === 0) {
            this._isAnimating = false;
            this._flushIdle();
            return;
        }

        this._isAnimating = true;
        const payload = this._queue.shift();
        const {
            phaseId = this._currentPhase,
            state = phaseId || 'boot',
            icon,
            title,
            description = '',
            progress,
            actions = []
        } = payload;

        const isSamePhase = phaseId === this._currentPhase;
        this._currentPhase = phaseId;
        this._currentState = state;

        const iconEl = $id('splash-badge-icon');
        const titleEl = $id('splash-badge-title');
        const textEl = $id('splash-status-text');
        const pillEl = $id('splash-badge-pill');
        const actionsEl = $id('splash-actions');

        if (!textEl) {
            this._processNext();
            return;
        }

        const applyContent = () => {
            if (typeof progress === 'number') this.setProgress(progress);
            this._applyStateClass(preloader, state, phaseId);
            this._renderActions(actions);
            if (iconEl) {
                const svg = icon || SVG_ICONS[state] || SVG_ICONS[phaseId] || SVG_ICONS.boot;
                $mount(iconEl, svg);
            }
            if (title !== undefined && titleEl) $text(titleEl, title);
            $text(textEl, description);
        };

        if (typeof textEl.animate !== 'function') {
            applyContent();
            this._processNext();
            return;
        }

        const animParts = isSamePhase ? [textEl] : [pillEl, textEl, actionsEl];
        const leaveFrames = [
            { opacity: 1, transform: 'translateY(0)' },
            { opacity: 0, transform: 'translateY(-16px)' }
        ];
        const enterFrames = [
            { opacity: 0, transform: 'translateY(16px)' },
            { opacity: 1, transform: 'translateY(0)' }
        ];

        const staggerLeave = isSamePhase ? 0 : 40;
        const staggerEnter = isSamePhase ? 0 : 50;

        try {
            await this._animateParts(animParts, leaveFrames, LEAVE_MS, 'cubic-bezier(0.4, 0, 0.2, 1)', staggerLeave, 'forwards');
            if (this._isDisposed || preloader._isExiting) return;

            applyContent();

            await this._animateParts(animParts, enterFrames, ENTER_MS, 'cubic-bezier(0.22, 1, 0.36, 1)', staggerEnter, 'both');

            const holdDuration = this._isDebugSlowMode() ? DEBUG_HOLD_MS : HOLD_MS;
            if (this._queue.length > 0 && !this._isDisposed && !preloader._isExiting) {
                await new Promise((resolve) => {
                    this._holdTimer = setTimeout(() => {
                        this._holdTimer = null;
                        resolve();
                    }, holdDuration);
                });
            }
        } catch {
            this._cancelActiveAnims();
            return;
        }

        this._processNext();
    }

    _flushIdle() {
        while (this._idleResolvers.length > 0) {
            const resolve = this._idleResolvers.shift();
            resolve();
        }
    }

    _applyStateClass(preloader, state, phaseId) {
        $removeClass(preloader, ...STATE_CLASSES);
        const normalized = state.startsWith('preloader--') ? state : `preloader--${state}`;
        $addClass(preloader, normalized);

        if (normalized === 'preloader--error' || normalized === 'preloader--500') {
            $addClass(preloader, 'is-error');
        } else if (normalized === 'preloader--warning' || normalized === 'preloader--503') {
            $addClass(preloader, 'is-warning');
        }

        $attr(preloader, 'data-preloader-phase', phaseId);
        $attr(preloader, 'data-preloader-state', state);
    }

    _renderActions(actions) {
        const container = $id('splash-actions');
        if (!container) return;

        if (this._actionsController) {
            this._actionsController.abort();
            this._actionsController = null;
        }

        $empty(container);
        if (!Array.isArray(actions) || actions.length === 0) return;

        this._actionsController = new AbortController();
        const { signal } = this._actionsController;

        actions.forEach((act) => {
            const variantClass = act.variant === 'secondary' ? 'splash-action-btn--secondary' : '';
            const btn = $create('button', {
                type: 'button',
                className: `splash-action-btn ${variantClass}`.trim()
            });
            $text(btn, act.label || 'Continuar');

            if (typeof act.onClick === 'function') {
                $on(btn, 'click', (e) => {
                    e.preventDefault();
                    act.onClick();
                }, { signal });
            }
            $appendTo(container, btn);
        });
    }
}

export const preloaderController = new PreloaderController();
export default preloaderController;
