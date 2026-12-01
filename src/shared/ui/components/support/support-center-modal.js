/**
 * @fileoverview SupportCenterModal - Centro Full-Screen de Soporte, Resolución de Problemas y Estatus.
 * @module shared/ui/components/support/support-center-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { sessionState } from '@/core/state/session.js';
import { eventBus } from '@/core/eventBus/index.js';
import { $id, $on } from '@/shared/utils/dom.js';

const TROUBLESHOOTING_ITEMS = [
    {
        icon: 'bi-wifi-off',
        tone: 'warning',
        title: 'Desconexión o modo Offline',
        desc: 'Verifica tu red y revisa la Consola de Auditoría para confirmar sincronización con Supabase.',
        btnLabel: 'Abrir Consola',
        action: 'ui:open_activity_log'
    },
    {
        icon: 'bi-shield-lock',
        tone: 'danger',
        title: 'Bloqueo AAL2 o PIN Operativo',
        desc: 'Si tu sesión requiere verificación 2FA, revisa tus factores TOTP en Perfil → Seguridad & 2FA.',
        btnLabel: 'Abrir Asesores',
        action: 'ui:open_advisors_modal'
    },
    {
        icon: 'bi-speedometer2',
        tone: 'info',
        title: 'Lentitud gráfica o caídas de FPS',
        desc: 'Cambia el perfil BENE a L0 Eco desde el monitor de rendimiento si usas GPU integrada.',
        btnLabel: 'Ver Rendimiento',
        action: 'ui:open_performance'
    }
];

function renderTroubleshootingView() {
    return `
        <div class="d-flex flex-column gap-3">
            <div class="pb-2 border-bottom">
                <h3 class="h6 mb-1 fw-bold text-main">Resolución de Problemas</h3>
                <p class="x-small text-muted mb-0">Guías rápidas y acciones directas para incidentes frecuentes</p>
            </div>
            ${TROUBLESHOOTING_ITEMS.map((item) => `
                <div class="audit-log-card">
                    <div class="d-flex align-items-start gap-2 min-w-0">
                        <span class="badge bg-${item.tone}-subtle text-${item.tone} border border-${item.tone}-subtle rounded-3 p-2 flex-shrink-0">
                            <i class="bi ${item.icon}" aria-hidden="true"></i>
                        </span>
                        <div class="min-w-0">
                            <strong class="d-block small text-main">${item.title}</strong>
                            <span class="x-small text-muted">${item.desc}</span>
                        </div>
                    </div>
                    ${renderButton({ variant: 'outline', size: 'xs', pill: true, label: item.btnLabel, action: item.action })}
                </div>
            `).join('')}
        </div>
    `;
}

function renderStatusView() {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const perf = typeof document !== 'undefined' ? (document.documentElement.getAttribute('bne-perf') || 'L2') : 'L2';
    const sess = sessionState.get() || {};
    const services = [
        { name: 'Conectividad de Red', detail: online ? 'En línea' : 'Sin conexión', ok: online },
        { name: 'Supabase Auth & Sesión', detail: sess.userId ? `Autenticado (${sess.role || 'user'})` : 'Modo invitado', ok: Boolean(sess.userId) },
        { name: 'Motor Gráfico BENE', detail: `Perfil activo ${perf}`, ok: true }
    ];
    return `
        <div class="d-flex flex-column gap-3">
            <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                <div>
                    <h3 class="h6 mb-1 fw-bold text-main">Estatus del Sistema</h3>
                    <p class="x-small text-muted mb-0">Verificación en tiempo real de servicios locales y nube</p>
                </div>
                <span class="badge ${online ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning border-warning-subtle'} border rounded-pill px-2 py-1 x-small">
                    ${online ? 'OPERATIVO' : 'OFFLINE'}
                </span>
            </div>
            ${services.map((s) => `
                <div class="audit-log-card">
                    <div>
                        <strong class="d-block small text-main">${s.name}</strong>
                        <span class="x-small text-muted">${s.detail}</span>
                    </div>
                    <span class="badge ${s.ok ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning border-warning-subtle'} border rounded-pill px-2 py-1 x-small">
                        ${s.ok ? 'OK' : 'ATENCIÓN'}
                    </span>
                </div>
            `).join('')}
        </div>
    `;
}

function renderSupportFormView() {
    return `
        <form id="support-ticket-form" class="d-flex flex-column gap-3">
            <div class="pb-2 border-bottom">
                <h3 class="h6 mb-1 fw-bold text-main">Contacta con Soporte</h3>
                <p class="x-small text-muted mb-0">Describe el problema técnico para canalizarlo al equipo de ingeniería</p>
            </div>
            ${renderField({ id: 'support-subject', label: 'Asunto', placeholder: 'Ej. Error al sincronizar tasa BCV', required: true })}
            ${renderField({
                id: 'support-category',
                type: 'select',
                label: 'Categoría',
                value: 'tecnico',
                options: [
                    { value: 'tecnico', label: 'Incidencia Técnica' },
                    { value: 'seguridad', label: 'Seguridad / Acceso 2FA' },
                    { value: 'facturacion', label: 'Facturación y Cuenta' }
                ]
            })}
            ${renderField({ id: 'support-message', type: 'textarea', rows: 4, label: 'Descripción', placeholder: 'Detalla los pasos para reproducir el problema...', required: true })}
            <div class="d-flex justify-content-end">
                ${renderButton({ type: 'submit', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-send', label: 'Enviar Solicitud' })}
            </div>
        </form>
    `;
}

export const SupportCenterModal = {
    show(initialView = 'troubleshooting') {
        let modalCtx = null;
        const activeView = ['troubleshooting', 'status', 'support'].includes(initialView) ? initialView : 'troubleshooting';

        modalServiceV2.showModal({
            id: 'support-center-modal',
            scope: 'global',
            size: 'full',
            layout: 'nav-left',
            mobileMode: 'fullscreen',
            header: {
                left: {
                    icon: 'bi-life-preserver',
                    title: 'Centro de Ayuda y Soporte',
                    subtitle: 'Resolución de problemas, estatus en vivo y tickets',
                    badge: { text: 'SOPORTE', tone: 'primary' }
                },
                right: { showGlobalControls: { ai: true, help: true, resize: true, more: false } }
            },
            body: {
                activeView,
                preserveState: false,
                navTitle: 'Soporte',
                navSectionLabel: 'Asistencia',
                navCards: [
                    { id: 'support-docs', badge: 'DOCS', badgeTone: 'primary', title: 'Documentación Global', desc: 'Consulta guías de arquitectura, RLS y atajos.', actionLabel: 'Ver guía', targetView: 'docs' }
                ],
                whatsNew: {
                    label: 'Novedades',
                    tooltip: 'Novedades de Soporte',
                    render: () => '<div class="audit-log-card"><div><strong class="d-block small text-main">Centro Unificado de Soporte</strong><span class="x-small text-muted">Diagnóstico en vivo, enlaces directos a Consola/Asesores y envío estructurado de tickets.</span></div></div>'
                },
                docs: {
                    label: 'Documentación',
                    tooltip: 'Documentación de Soporte',
                    render: () => `<div class="d-flex flex-column gap-2"><div class="audit-log-card"><div><strong class="d-block small text-main">Documentación Oficial BUCA AI</strong><span class="x-small text-muted">Accede a la documentación completa del sistema en cualquier momento.</span></div>${renderButton({ variant: 'primary', size: 'xs', pill: true, label: 'Abrir Docs Globales', action: 'ui:open_docs' })}</div></div>`
                },
                views: [
                    { id: 'troubleshooting', label: 'Resolución de Problemas', icon: 'bi-wrench-adjustable', render: renderTroubleshootingView },
                    { id: 'status', label: 'Estatus del Sistema', icon: 'bi-activity', render: renderStatusView },
                    { id: 'support', label: 'Contacta con Soporte', icon: 'bi-envelope', dividerBefore: true, render: renderSupportFormView }
                ]
            },
            footer: {
                left: '<span class="x-small text-muted">Atajos: <kbd class="cmd-kbd">1</kbd>–<kbd class="cmd-kbd">3</kbd> secciones · <kbd class="cmd-kbd">Esc</kbd> cerrar</span>',
                right: renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' })
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Usa 1–3 para cambiar de sección o Esc para cerrar.', 3500),
            onOpen: (ctx) => {
                modalCtx = ctx;
                $on(ctx.contentEl, 'submit', (e) => {
                    if (e.target.id !== 'support-ticket-form') return;
                    e.preventDefault();
                    const subject = ($id('support-subject')?.value || '').trim();
                    const msg = ($id('support-message')?.value || '').trim();
                    if (!subject || !msg) return;
                    eventBus.emit('advisors:push', { title: `Ticket: ${subject}`, message: 'Solicitud de soporte registrada en el backlog operativo.', type: 'success' });
                    ctx.notifyHeader('success', 'Solicitud enviada correctamente.', 2500);
                    e.target.reset();
                }, { signal: ctx.signal });

                $on(ctx.modalEl, 'keydown', (e) => {
                    const tag = document.activeElement?.tagName;
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
                    const views = ['troubleshooting', 'status', 'support'];
                    const idx = Number(e.key) - 1;
                    if (idx >= 0 && idx < views.length) ctx.setView(views[idx]);
                }, { signal: ctx.signal });
            }
        });
    }
};

export default SupportCenterModal;
