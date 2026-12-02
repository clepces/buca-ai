/**
 * @fileoverview KeyboardShortcuts - Gestor centralizado y seguro de atajos de teclado.
 * Evita conflictos con inputs editables, composición IME y atajos reservados del navegador/SO.
 * @module core/services/KeyboardShortcuts
 */
import { eventBus } from '@/core/eventBus/index.js';
import { $on } from '@/shared/utils/dom.js';
import { DrilldownMenu } from '@/shared/ui/components/drilldown-menu/drilldown-menu.js';
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';

const RESERVED_CTRL_KEYS = new Set(['t', 'w', 'n', 'r', 'l', 'p', 's', 'f', 'h', 'j', 'u', 'tab']);

export function isEditableTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(target.isContentEditable || target.closest('[contenteditable="true"]'));
}

export function isBrowserReserved(e) {
    if (e.isComposing || e.keyCode === 229) return true;
    if ((e.ctrlKey || e.metaKey) && RESERVED_CTRL_KEYS.has(String(e.key || '').toLowerCase()) && String(e.key || '').toLowerCase() !== 'k') {
        return true;
    }
    return e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight');
}

export const KeyboardShortcuts = {
    _shortcuts: [],
    _unlisten: null,

    init() {
        if (this._unlisten) return;
        this._unlisten = $on(document, 'keydown', (e) => {
            if (isBrowserReserved(e)) return;

            if (e.key === 'Escape' && !e.defaultPrevented) {
                if (DrilldownMenu.isOpen()) {
                    DrilldownMenu.close(true);
                    e.preventDefault();
                    return;
                }
                if (!modalServiceV2.isOpen()) {
                    eventBus.emit('header:close_all_panels');
                }
                return;
            }

            if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
                if (modalServiceV2.isShortcutLocked()) return;
                e.preventDefault();
                eventBus.emit('ui:open_search_palette');
                return;
            }

            if (isEditableTarget(e.target)) return;

            this._shortcuts.forEach((s) => {
                if (s.key === e.key && (!s.ctrl || e.ctrlKey || e.metaKey)) {
                    s.action(e);
                }
            });
        });
    },

    destroy() {
        if (typeof this._unlisten === 'function') {
            this._unlisten();
            this._unlisten = null;
        }
        this._shortcuts = [];
    },

    register(key, action, ctrl = false) {
        if (!key || typeof action !== 'function') return;
        const idx = this._shortcuts.findIndex((s) => s.key === key && s.ctrl === Boolean(ctrl));
        if (idx >= 0) this._shortcuts[idx] = { key, action, ctrl: Boolean(ctrl) };
        else this._shortcuts.push({ key, action, ctrl: Boolean(ctrl) });
    },

    /**
     * Registra atajos dentro de un ámbito (modal/panel) con limpieza por AbortSignal.
     * Soporta teclas simples (ej. '1', 'r', '/') y combinaciones explícitas ('ctrl+s').
     */
    bindScope(targetEl, bindings = {}, { signal } = {}) {
        if (!targetEl) return () => {};
        return $on(targetEl, 'keydown', (e) => {
            if (e.isComposing || e.keyCode === 229) return;
            const key = String(e.key || '').toLowerCase();

            if (e.ctrlKey || e.metaKey) {
                const comboHandler = bindings[`ctrl+${key}`];
                if (typeof comboHandler === 'function') {
                    e.preventDefault();
                    comboHandler(e);
                }
                return;
            }

            if (e.altKey || isEditableTarget(document.activeElement) || isEditableTarget(e.target)) return;
            const handler = bindings[e.key] || bindings[key];
            if (typeof handler === 'function') handler(e);
        }, { signal });
    }
};

export default KeyboardShortcuts;
