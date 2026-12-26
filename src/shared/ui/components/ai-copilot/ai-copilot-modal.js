/**
 * @fileoverview AICopilotModal - Asistente BUCA AI sobre ModalServiceV2 (nav-left).
 * @module shared/ui/components/ai-copilot/ai-copilot-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { sessionState } from '@/core/state/session.js';
import { AdvisorService } from '@/core/services/AdvisorService.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';

const QUICK_PROMPTS = [
    {
        id: 'audit-rls',
        icon: 'bi-shield-lock',
        tone: 'primary',
        title: 'Auditar aislamiento RLS & Sesión',
        desc: 'Verifica tenant activo, nivel AAL y estado de sesión.',
        text: 'Verifica mi sesión actual, tenant y estado de seguridad RLS.'
    },
    {
        id: 'bene-status',
        icon: 'bi-cpu',
        tone: 'info',
        title: 'Inspeccionar Motor Gráfico BENE',
        desc: 'Revisa perfil activo L0–L3 y estado de conectividad.',
        text: 'Muestra el perfil gráfico BENE y conectividad del entorno.'
    },
    {
        id: 'advisors-summary',
        icon: 'bi-lightbulb',
        tone: 'warning',
        title: 'Resumen de Asesores Activos',
        desc: 'Consulta hallazgos y alertas pendientes en vivo.',
        text: 'Resume las alertas activas en el Centro de Asesores.'
    }
];

function renderChatView(userEmail, tenant) {
    const sendBtn = renderButton({
        id: 'btn-ai-send',
        type: 'submit',
        variant: 'primary',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-arrow-up',
        label: 'Enviar',
        attrs: { 'data-tooltip': 'Enviar consulta (Enter)' }
    });

    return `
        <div class="ai-copilot-shell">
            <div class="audit-log-card">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <i class="bi bi-shield-check text-primary flex-shrink-0" aria-hidden="true"></i>
                    <div class="min-w-0">
                        <strong class="d-block small text-main">Contexto conectado en tiempo real</strong>
                        <span class="x-small text-muted text-truncate d-block">${escapeHTML(userEmail)} · Tenant: ${escapeHTML(tenant)}</span>
                    </div>
                </div>
                <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-1 x-small flex-shrink-0">RLS ENFORCED</span>
            </div>

            <div class="ai-copilot-stream" id="ai-conversation-stream" role="log" aria-live="polite">
                <div class="text-center py-3" id="ai-welcome-hero">
                    <div class="d-inline-flex p-2 rounded-circle bg-primary-subtle text-primary mb-2">
                        <i class="bi bi-stars fs-4" aria-hidden="true"></i>
                    </div>
                    <h3 class="h6 fw-bold text-main mb-1">Chat con tu Negocio</h3>
                    <p class="x-small text-muted mb-0">Consulta tu sesión, perfil BENE o alertas activas del Centro de Asesores.</p>
                </div>
            </div>

            <form id="ai-copilot-form" class="ai-copilot-composer">
                <textarea id="ai-copilot-input" class="form-control border-0 p-1 shadow-none bg-transparent small text-main ai-copilot-input" rows="2" placeholder="Escribe una consulta (Enter para enviar, Shift+Enter salto)..."></textarea>
                <div class="d-flex align-items-center justify-content-between pt-2 mt-1 border-top">
                    <span class="x-small text-muted d-inline-flex align-items-center gap-1">
                        <i class="bi bi-cpu text-primary" aria-hidden="true"></i>Asistente Local BENE (Vista Previa)
                    </span>
                    ${sendBtn}
                </div>
            </form>
        </div>
    `;
}

function renderPromptsView() {
    return `
        <div class="d-flex flex-column gap-2">
            <div class="pb-2 border-bottom">
                <h3 class="h6 mb-1 fw-bold text-main">Prompts Rápidos</h3>
                <p class="x-small text-muted mb-0">Selecciona una consulta para ejecutarla directamente en el chat</p>
            </div>
            ${QUICK_PROMPTS.map((p) => `
                <div class="audit-log-card">
                    <div class="d-flex align-items-start gap-2 min-w-0">
                        <span class="badge bg-${p.tone}-subtle text-${p.tone} border border-${p.tone}-subtle rounded-3 p-2 flex-shrink-0">
                            <i class="bi ${p.icon}" aria-hidden="true"></i>
                        </span>
                        <div class="min-w-0">
                            <strong class="d-block small text-main">${p.title}</strong>
                            <span class="x-small text-muted">${p.desc}</span>
                        </div>
                    </div>
                    ${renderButton({ variant: 'outline', size: 'xs', pill: true, label: 'Ejecutar', attrs: { 'data-ai-prompt': p.id } })}
                </div>
            `).join('')}
        </div>
    `;
}

export const AICopilotModal = {
    show(initialView = 'chat') {
        const sess = sessionState.get() || {};
        const userEmail = sess.user?.email || 'operador@buca.ai';
        const tenant = sess.tenantId || 'personal';
        const timers = new Set();
        let modalCtx = null;

        const buildReply = (prompt) => {
            const p = prompt.toLowerCase();
            if (p.includes('rls') || p.includes('sesión') || p.includes('tenant')) {
                return `Sesión activa para <strong>${escapeHTML(userEmail)}</strong> en tenant <code>${escapeHTML(tenant)}</code> (Rol: ${escapeHTML(sess.role || 'user')}).`;
            }
            if (p.includes('bene') || p.includes('gráfico') || p.includes('conectividad')) {
                const lvl = document.documentElement.getAttribute('data-bne-perf') || 'L2';
                return `Motor gráfico BENE en nivel <strong>${escapeHTML(lvl)}</strong> · Red: <strong>${navigator.onLine ? 'Online' : 'Offline'}</strong>.`;
            }
            if (p.includes('asesor') || p.includes('alerta')) {
                const count = AdvisorService.getNotifications().length;
                return `Existen <strong>${count}</strong> notificación(es) activas en el Centro de Asesores para tu contexto.`;
            }
            return `Consulta registrada: <em>"${escapeHTML(prompt)}"</em>. Usa los prompts rápidos para inspeccionar sesión, BENE o Asesores en vivo.`;
        };

        const sendMessage = (rawText) => {
            const text = String(rawText || '').trim();
            if (!text) return;
            const stream = $id('ai-conversation-stream');
            const hero = $id('ai-welcome-hero');
            if (!stream) return;
            if (hero) hero.hidden = true;

            const userEl = document.createElement('div');
            userEl.className = 'ai-msg-user small';
            userEl.textContent = text;
            stream.appendChild(userEl);
            stream.scrollTop = stream.scrollHeight;

            const input = $id('ai-copilot-input');
            if (input) input.value = '';

            const tId = setTimeout(() => {
                timers.delete(tId);
                if (!modalServiceV2.isOpen('ai-copilot-modal')) return;
                const botEl = document.createElement('div');
                botEl.className = 'ai-msg-bot small';
                $mount(botEl, `<div class="d-flex align-items-center gap-1 mb-1 text-primary x-small fw-semibold"><i class="bi bi-stars" aria-hidden="true"></i>BUCA Copilot</div><div>${buildReply(text)}</div>`);
                stream.appendChild(botEl);
                stream.scrollTop = stream.scrollHeight;
            }, 180);
            timers.add(tId);
        };

        modalServiceV2.showModal({
            id: 'ai-copilot-modal',
            scope: 'global',
            size: 'lg',
            layout: 'nav-left',
            mobileMode: 'fullscreen',
            header: {
                left: { icon: 'bi-stars', title: 'BUCA AI Copilot', subtitle: 'Asistente operativo contextual', badge: { text: 'PREVIEW', tone: 'primary' } },
                right: { showGlobalControls: { ai: false, help: true, resize: true, more: false } }
            },
            body: {
                activeView: ['chat', 'prompts'].includes(initialView) ? initialView : 'chat',
                preserveState: true,
                navTitle: 'AI Copilot',
                navSectionLabel: 'Asistente',
                navCards: [
                    { id: 'ai-docs', badge: 'GUÍA', badgeTone: 'info', title: 'Consultas en Vivo', desc: 'Inspecciona sesión RLS, perfil BENE y alertas sin salir del chat.', actionLabel: 'Ver guía', targetView: 'docs' }
                ],
                whatsNew: {
                    label: 'Novedades',
                    tooltip: 'Novedades de AI Copilot',
                    render: () => '<div class="audit-log-card"><div><strong class="d-block small text-main">Copilot sobre ModalServiceV2</strong><span class="x-small text-muted">Navegación lateral, limpieza automática de temporizadores y consultas reales de entorno.</span></div></div>'
                },
                docs: {
                    label: 'Documentación',
                    tooltip: 'Documentación de AI Copilot',
                    render: () => '<div class="audit-log-card"><div><strong class="d-block small text-main">Modo Vista Previa</strong><span class="x-small text-muted">Responde con datos reales de sesión, nivel BENE y Centro de Asesores. Próximamente conexión LLM externa.</span></div></div>'
                },
                views: [
                    { id: 'chat', label: 'Chat Inteligente', icon: 'bi-chat-dots', render: () => renderChatView(userEmail, tenant) },
                    { id: 'prompts', label: 'Prompts Rápidos', icon: 'bi-lightning-charge', render: renderPromptsView }
                ]
            },
            footer: {
                left: '<span class="x-small text-muted"><i class="bi bi-shield-lock me-1" aria-hidden="true"></i>Contexto aislado por tenant</span>',
                right: renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' })
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Enter para enviar · Shift+Enter nueva línea · Esc cerrar', 3500),
            onOpen: (ctx) => {
                modalCtx = ctx;
                ctx.signal.addEventListener('abort', () => {
                    timers.forEach((id) => clearTimeout(id));
                    timers.clear();
                }, { once: true });

                $on(ctx.contentEl, 'submit', (e) => {
                    if (e.target.id !== 'ai-copilot-form') return;
                    e.preventDefault();
                    sendMessage($id('ai-copilot-input')?.value);
                }, { signal: ctx.signal });

                $on(ctx.contentEl, 'keydown', (e) => {
                    if (e.target.id === 'ai-copilot-input' && e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(e.target.value);
                    }
                }, { signal: ctx.signal });

                $on(ctx.contentEl, 'click', (e) => {
                    const btn = e.target.closest('[data-ai-prompt]');
                    if (!btn) return;
                    const found = QUICK_PROMPTS.find((p) => p.id === btn.dataset.aiPrompt);
                    if (!found) return;
                    ctx.setView('chat');
                    sendMessage(found.text);
                }, { signal: ctx.signal });
            }
        });
    }
};

export default AICopilotModal;
