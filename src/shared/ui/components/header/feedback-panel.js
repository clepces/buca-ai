/**
 * @fileoverview feedback-panel - Panel Desplegable de Feedback e Ideas estilo Supabase.
 * @module shared/ui/components/header/feedback-panel
 */
import { eventBus } from '@/core/eventBus/index.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { $id, $mount } from '@/shared/utils/dom.js';

const ISSUE_LINKS = [
    { icon: 'bi-stars', color: 'text-primary', title: 'BUCA Assistant', desc: 'Obtén ayuda guiada con tu ERP.', action: 'ui:open_ai_assistant' },
    { icon: 'bi-book', color: 'text-success', title: 'Documentación Oficial', desc: 'Guías, arquitectura y RLS.', action: 'ui:open_docs' },
    { icon: 'bi-wrench-adjustable', color: 'text-warning', title: 'Resolución de Problemas', desc: 'Soluciones a errores frecuentes.', action: 'ui:open_troubleshooting' },
    { icon: 'bi-activity', color: 'text-info', title: 'Estatus del Sistema', desc: 'Disponibilidad de red y Supabase.', action: 'ui:open_status' },
    { icon: 'bi-envelope', color: 'text-primary', title: 'Contacta con Soporte', desc: 'Enviar solicitud técnica.', action: 'ui:open_support' }
];

export const FeedbackPanel = {
    _mode: 'choose',
    _eventsBound: false,
    _cleanups: [],

    _initEvents() {
        if (this._eventsBound) return;
        this._eventsBound = true;
        this._cleanups.push(
            eventBus.on('feedback:submit_idea', () => {
                const input = $id('feedback-idea-input');
                const text = (input?.value || '').trim();
                if (!text) {
                    input?.focus();
                    eventBus.emit('ui:notification_hud', {
                        title: 'Campo requerido',
                        message: 'Escribe tu idea antes de enviarla.',
                        type: 'warning'
                    });
                    return;
                }
                eventBus.emit('header:close_all_panels');
                eventBus.emit('advisors:push', {
                    title: 'Idea Registrada',
                    message: 'Tu sugerencia fue canalizada al Roadmap de BUCA AI.',
                    type: 'success'
                });
                this._mode = 'choose';
            }),
            eventBus.on('header:close_all_panels', () => {
                this._mode = 'choose';
                this.refresh();
            })
        );
    },

    destroy() {
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        this._eventsBound = false;
    },

    setMode(type) {
        this._mode = type === 'issue' ? 'issue' : (type === 'idea' ? 'idea' : 'choose');
        this.refresh();
        if (this._mode === 'idea') $id('feedback-idea-input')?.focus();
    },

    refresh() {
        const panel = $id('panel-feedback');
        if (panel) $mount(panel, this._renderInner());
    },

    _renderChoose() {
        const options = [
            { id: 'issue', icon: 'bi-exclamation-triangle', colorClass: 'text-danger', title: 'Incidencia', desc: 'Problema técnico con mi unidad o datos' },
            { id: 'idea', icon: 'bi-lightbulb', colorClass: 'text-warning', title: 'Idea', desc: 'Sugerencia para mejorar BUCA AI' }
        ];
        return `
            <div class="feedback-grid-container p-3">
                <div class="row g-3">
                    ${options.map(opt => `
                        <div class="col-6">
                            <button type="button" class="feedback-card-btn w-100 p-3 rounded-3 text-center border transition-all h-100 d-flex flex-column align-items-center justify-content-center"
                                    data-action="feedback:select_type"
                                    data-type="${opt.id}">
                                <div class="feedback-icon-box mb-2 ${opt.colorClass}">
                                    <i class="bi ${opt.icon} fs-2"></i>
                                </div>
                                <span class="d-block fw-bold text-main small mb-1">${escapeHTML(opt.title)}</span>
                                <span class="d-block text-muted x-small lh-sm px-1">${escapeHTML(opt.desc)}</span>
                            </button>
                        </div>
                    `).join('')}
                </div>
            </div>
            <div class="px-3 py-2 bg-subtle border-top text-center">
                <span class="x-small text-muted d-block lh-base">Tus comentarios alimentan el Roadmap de BUCA AI</span>
            </div>
        `;
    },

    _renderIssueList() {
        return `
            <div class="p-2 buca-scroll-area max-h-350">
                ${ISSUE_LINKS.map(item => `
                    <button type="button" class="help-item-btn w-100 p-2 rounded-3 d-flex align-items-center gap-2 border-0 bg-transparent text-start mb-1" data-action="${item.action}">
                        <i class="bi ${item.icon} ${item.color} fs-6 flex-shrink-0"></i>
                        <div class="flex-grow-1 min-w-0">
                            <span class="d-block fw-bold text-main small text-truncate">${escapeHTML(item.title)}</span>
                            <span class="d-block text-muted x-small lh-sm">${escapeHTML(item.desc)}</span>
                        </div>
                        <i class="bi bi-chevron-right text-muted x-small"></i>
                    </button>
                `).join('')}
            </div>
            <div class="px-3 py-2 bg-subtle border-top d-flex align-items-center justify-content-between">
                ${renderButton({ variant: 'outline', size: 'xs', label: 'Enviar una idea en su lugar', action: 'feedback:select_type', attrs: { 'data-type': 'idea' } })}
            </div>
        `;
    },

    _renderIdeaForm() {
        return `
            <div class="p-3 d-flex flex-column gap-2">
                ${renderField({
                    id: 'feedback-idea-input',
                    type: 'textarea',
                    rows: 4,
                    placeholder: 'Mi idea para mejorar BUCA AI es...',
                    className: 'mb-0'
                })}
            </div>
            <div class="px-3 py-2 bg-subtle border-top d-flex align-items-center justify-content-between gap-2">
                ${renderButton({ variant: 'outline', size: 'xs', label: 'Obtener ayuda en su lugar', action: 'feedback:select_type', attrs: { 'data-type': 'issue' } })}
                ${renderButton({ variant: 'primary', size: 'xs', iconLeft: 'bi-send', label: 'Enviar', action: 'feedback:submit_idea' })}
            </div>
        `;
    },

    _renderInner() {
        const title = this._mode === 'issue' ? 'Soporte y Ayuda' : (this._mode === 'idea' ? 'Compartir Idea' : '¿Qué te gustaría compartir?');
        const bodyHtml = this._mode === 'issue'
            ? this._renderIssueList()
            : (this._mode === 'idea' ? this._renderIdeaForm() : this._renderChoose());

        return `
            <div class="px-3 py-2 border-bottom d-flex align-items-center justify-content-between">
                <div class="d-flex align-items-center gap-2">
                    ${this._mode !== 'choose' ? renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-chevron-left', action: 'feedback:select_type', ariaLabel: 'Volver', className: 'p-1', attrs: { 'data-type': 'choose' } }) : ''}
                    <span class="fw-bold small text-main">${title}</span>
                </div>
                ${renderButton({ variant: 'ghost', size: 'xs', iconLeft: 'bi-x-lg', action: 'header:close_all_panels', ariaLabel: 'Cerrar panel', className: 'btn-close-panel p-1' })}
            </div>
            ${bodyHtml}
        `;
    },

    render() {
        this._initEvents();
        return `<div id="panel-feedback" class="glass-panel solid-dropdown-panel feedback-dropdown-panel">${this._renderInner()}</div>`;
    }
};

export default FeedbackPanel;
