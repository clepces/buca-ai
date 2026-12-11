/**
 * SharedActions - Registro central de acciones UI transversales en shared/ui.
 * Desacopla modales y paneles globales del Kernel/ActionDispatcher.
 */
import { eventBus } from '@/core/eventBus/index.js';
import modalServiceV2 from '@/shared/ui/services/modal/modal-service-v2.js';
import { FeedbackPanel } from '@/shared/ui/components/header/feedback-panel.js';
import { $addClass, $removeClass } from '@/shared/utils/dom.js';
import { ENV } from '@/core/config/environment.js';

export const SharedActions = {
    _initialized: false,
    _cleanups: [],

    init() {
        if (this._initialized) return;
        this._initialized = true;

        this._cleanups.push(
            eventBus.on('settings:toggle_glass', ({ trigger } = {}) => {
                if (!trigger) return;
                if (trigger.checked) $removeClass(document.body, 'disable-glass');
                else $addClass(document.body, 'disable-glass');
            }),
            eventBus.on('ui:open_activity_log', async () => {
                const { AuditTerminalModal } = await import('@/shared/ui/components/audit/audit-terminal-modal.js');
                AuditTerminalModal.show();
            }),
            eventBus.on('ui:open_advisors_modal', async (payload = {}) => {
                eventBus.emit('header:close_all_panels');
                const { AdvisorsModal } = await import('@/shared/ui/components/advisors/advisors-modal.js');
                AdvisorsModal.show(payload?.view || 'all');
            }),
            eventBus.on('ui:open_search_palette', async () => {
                const { default: palette } = await import('@/shared/ui/components/header/command-palette-modal.js');
                palette.show();
            }),
            eventBus.on('ui:open_ai_assistant', async () => {
                eventBus.emit('header:close_all_panels');
                const { AICopilotModal } = await import('@/shared/ui/components/ai-copilot/ai-copilot-modal.js');
                AICopilotModal.show();
            }),
            eventBus.on('ui:open_docs', async (payload = {}) => {
                eventBus.emit('header:close_all_panels');
                const { GlobalDocsModal } = await import('@/shared/ui/components/docs/global-docs-modal.js');
                GlobalDocsModal.show(payload?.section || 'bene');
            }),
            eventBus.on('feedback:select_type', (payload = {}) => {
                FeedbackPanel.setMode(payload?.type);
            }),
            eventBus.on('ui:open_troubleshooting', async () => {
                eventBus.emit('header:close_all_panels');
                const { SupportCenterModal } = await import('@/shared/ui/components/support/support-center-modal.js');
                SupportCenterModal.show('troubleshooting');
            }),
            eventBus.on('ui:open_status', async () => {
                eventBus.emit('header:close_all_panels');
                const { SupportCenterModal } = await import('@/shared/ui/components/support/support-center-modal.js');
                SupportCenterModal.show('status');
            }),
            eventBus.on('ui:open_support', async () => {
                eventBus.emit('header:close_all_panels');
                const { SupportCenterModal } = await import('@/shared/ui/components/support/support-center-modal.js');
                SupportCenterModal.show('support');
            }),
            eventBus.on('ui:open_features_modal', async () => {
                eventBus.emit('header:close_all_panels');
                const { FeaturePreviewsModal } = await import('@/shared/ui/components/features/feature-previews-modal.js');
                FeaturePreviewsModal.show();
            }),
            eventBus.on('ui:open_changelog_modal', () => {
                modalServiceV2.showModal({
                    id: 'changelog-modal',
                    scope: 'global',
                    size: 'md',
                    header: {
                        left: {
                            icon: 'bi-clock-history',
                            title: 'Registro de Cambios',
                            subtitle: `Versión actual v${ENV.APP_VERSION}`,
                            badge: { text: `v${ENV.APP_VERSION}`, tone: 'primary' }
                        }
                    },
                    body: {
                        html: `<h6 class="fw-bold text-main">Novedades v${ENV.APP_VERSION}</h6><ul class="small text-muted mb-0 ps-3"><li>Hardening de recuperación de contraseña y step-up MFA AAL2.</li><li>Command Palette global Ctrl + K con navegación por teclado.</li><li>ModalServiceV2 base sólida con Focus Trap y Drill-down Menu.</li><li>Desacoplamiento Clean Core de ActionDispatcher.</li></ul>`
                    },
                    footer: { right: '<button type="button" class="btn btn-sm btn-primary rounded-pill px-3" data-action="ui:close_modal">Cerrar</button>' }
                });
            })
        );
    },

    destroy() {
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        this._initialized = false;
    }
};

export default SharedActions;
