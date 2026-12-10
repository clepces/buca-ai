
import { $id, $, $mount, $on, $onReady, $addClass, $removeClass, $create, $appendTo } from '@/shared/utils/dom.js';
import { $onWindow, $offWindow } from '@/core/utils/index.js';
import { LocalDriver } from '@/core/storage/drivers/LocalDriver.js';
import { escapeHTML } from '@/shared/utils/security.js';

const VALID_POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const VALID_TYPES = ['info', 'success', 'warning', 'error'];

/**
 * HUD Feedback Manager
 * 
 * Reemplaza al antiguo NotificationManager.
 * Emite alertas en formato HUD y responde a estados de Pánico Térmico
 * del BENE (Balanced Effect Neural Engine).
 */
class HUDFeedbackManager {
    constructor() {
        this.toastQueue = [];
        this.isProcessing = false;
        this.container = null;
        this.position = 'bottom-right';
        this._storage = new LocalDriver();
        this._cleanups = [];
        this._destroyed = false;
        this._boundNotification = null;
        this._boundLegacy = null;
        this.init();
    }

    init() {
        this._destroyed = false;
        this._loadPosition();
        $onReady(() => this.setupContainer());

        // BNE Event — cachear referencia para poder desubscribir
        this._boundNotification = (e) => this.pushFeedback(e.detail);
        $onWindow('buca:notification', this._boundNotification);
        
        // Centralized EventBus Integration
        import('@/core/eventBus/index.js').then(({ eventBus }) => {
            if (this._destroyed) return;
            this._cleanups.push(
                eventBus.on('ui:notification_hud', (data) => this.pushFeedback(data)),
                eventBus.on('ui:hud_position_changed', (payload) => {
                    const pos = typeof payload === 'string' ? payload : payload?.position;
                    this.setPosition(pos, payload?.preview !== false);
                })
            );
        });

        // Legacy Modular Event (Bridge)
        this._boundLegacy = (e) => this.pushFeedback(e.detail);
        $onWindow('UI:NOTIFICATION_PUSH', this._boundLegacy);
    }

    async _loadPosition() {
        try {
            const saved = await this._storage.get('buca_hud_position');
            if (VALID_POSITIONS.includes(saved)) {
                this.position = saved;
                this._applyPositionClass();
            }
        } catch { /* absorb */ }
    }

    async setPosition(pos, showPreview = true) {
        if (!VALID_POSITIONS.includes(pos)) return;
        this.position = pos;
        this._applyPositionClass();
        try {
            await this._storage.set('buca_hud_position', pos);
        } catch { /* absorb */ }
        if (showPreview) {
            this.pushFeedback({
                title: 'Posición actualizada',
                message: 'Las alertas flotantes aparecerán en esta esquina.',
                type: 'success',
                duration: 2500
            });
        }
    }

    _applyPositionClass() {
        if (!this.container) return;
        VALID_POSITIONS.forEach(p => $removeClass(this.container, `hud-pos--${p}`));
        $addClass(this.container, `hud-pos--${this.position}`);
    }

    setupContainer() {
        this.container = $id('buca-hud-feedback-container');
        if (!this.container) {
            this.container = $create('div', {
                id: 'buca-hud-feedback-container',
                className: `hud-feedback-container hud-pos--${this.position}`
            });
            $appendTo(document.body, this.container);
        } else {
            this._applyPositionClass();
        }
    }

    pushFeedback(data) {
        const options = typeof data === 'string' 
            ? { message: data, type: 'info', duration: 4000 } 
            : data;

        this.toastQueue.push(options);
        if (!this.isProcessing) {
            this.processQueue();
        }
    }

    async processQueue() {
        if (this.toastQueue.length === 0) {
            this.isProcessing = false;
            return;
        }

        this.isProcessing = true;
        const currentToast = this.toastQueue.shift();
        
        await this.renderToast(currentToast);
        
        // Efecto Spring de separación (Staggering)
        setTimeout(() => {
            this.processQueue();
        }, 150);
    }

    renderToast(options) {
        return new Promise((resolve) => {
            if (!this.container) this.setupContainer();

            // ¿El motor está en pánico?
            const safeType = VALID_TYPES.includes(options.type) ? options.type : 'info';
            const isThermalThrottle = document.documentElement.classList.contains('buca-thermal-throttle');
            const toast = $create('div', {
                className: `hud-toast hud-toast--${safeType} ${isThermalThrottle ? 'hud-toast--eco' : 'hud-toast--glass'}`
            });

            $mount(toast, `
                <div class="hud-toast-icon">
                    ${this.getIconForType(safeType)}
                </div>
                <div class="hud-toast-content">
                    ${options.title ? `<strong class="hud-toast-title">${escapeHTML(options.title)}</strong>` : ''}
                    <span class="hud-toast-message">${escapeHTML(options.message || '')}</span>
                </div>
                <button class="hud-toast-close" title="Cerrar">&times;</button>
            `);

            $appendTo(this.container, toast);

            // Animate In (Reflow forzado para transición segura)
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    $addClass(toast, 'show');
                });
            });

            const duration = options.duration || 4000;
            let timeout;

            const removeToast = () => {
                clearTimeout(timeout);
                $removeClass(toast, 'show');
                setTimeout(() => {
                    if (toast.parentNode) toast.parentNode.removeChild(toast);
                    resolve();
                }, 300); // 300ms de transición CSS
            };

            const closeBtn = $('.hud-toast-close', toast);
            if (closeBtn) {
                $on(closeBtn, 'click', removeToast);
            }

            timeout = setTimeout(removeToast, duration);
        });
    }

    getIconForType(type) {
        switch(type) {
        case 'success': return '<i class="bi bi-check2-circle"></i>';
        case 'warning': return '<i class="bi bi-exclamation-triangle"></i>';
        case 'error': return '<i class="bi bi-x-octagon"></i>';
        default: return '<i class="bi bi-info-circle"></i>';
        }
    }

    /**
     * Libera recursos: remueve listeners globales y vacía la cola de toasts.
     */
    destroy() {
        this._destroyed = true;
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        if (this._boundNotification) {
            $offWindow('buca:notification', this._boundNotification);
            this._boundNotification = null;
        }
        if (this._boundLegacy) {
            $offWindow('UI:NOTIFICATION_PUSH', this._boundLegacy);
            this._boundLegacy = null;
        }
        this.toastQueue = [];
        this.isProcessing = false;
    }
}

export default new HUDFeedbackManager();
