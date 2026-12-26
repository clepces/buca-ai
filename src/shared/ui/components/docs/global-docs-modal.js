/**
 * @fileoverview GlobalDocsModal - Centro Global de Documentación y Arquitectura BUCA AI.
 * @module shared/ui/components/docs/global-docs-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { ENV } from '@/core/config/environment.js';

const DOC_SECTIONS = [
    {
        id: 'bene',
        label: 'Arquitectura BENE',
        icon: 'bi-cpu',
        title: 'Motor Gráfico BENE (Balanced Effect Neural Engine)',
        subtitle: 'Calibración dinámica de GPU y perfiles L0–L3',
        badge: { text: 'CORE v5', tone: 'primary' },
        cards: [
            { title: 'Niveles L0–L3', desc: 'L0 Eco desactiva blur y animaciones en hardware limitado usando var(--surface-solid); L2/L3 habilitan glassmorphism.' },
            { title: 'Clean Core Vanilla JS', desc: 'Arquitectura modular en 3 capas (Core, Modules, Shared) sin frameworks ni Virtual DOM.' }
        ]
    },
    {
        id: 'security',
        label: 'Seguridad & RLS',
        icon: 'bi-shield-lock',
        title: 'Aislamiento Multi-Tenant & AAL2',
        subtitle: 'Row Level Security O(1) y cifrado operativo',
        badge: { text: 'ISO / RLS', tone: 'success' },
        cards: [
            { title: 'Políticas RLS O(1)', desc: 'Todas las tablas operativas evalúan aislamiento por tenant mediante (SELECT auth.uid()).' },
            { title: 'MFA TOTP & PIN Cifrado', desc: 'Autenticación AAL2 RFC 6238 en Supabase Auth y PIN derivado con PBKDF2-SHA256 (100,000 iteraciones).' }
        ]
    },
    {
        id: 'console',
        label: 'Consola & Atajos',
        icon: 'bi-terminal',
        title: 'Consola de Auditoría & Paleta Global',
        subtitle: 'Trazabilidad inmutable y productividad por teclado',
        badge: { text: 'PRODUCTIVIDAD', tone: 'info' },
        cards: [
            { title: 'Atajos Globales', desc: 'Ctrl + K abre la Paleta de Comandos; Ctrl + L abre la Consola de Auditoría (public.activity_log).' },
            { title: 'Shell BENE', desc: 'Comandos interactivos (help, bene, session, logs, storage, clear) con historial ↑/↓ y copia rápida.' }
        ]
    },
    {
        id: 'advisors',
        label: 'Asesores',
        icon: 'bi-lightbulb',
        title: 'Centro de Asesores en Vivo',
        subtitle: 'Diagnóstico continuo de salud, seguridad y rendimiento',
        badge: { text: 'EN VIVO', tone: 'warning' },
        cards: [
            { title: 'Fuentes Reales', desc: 'Combina hallazgos del entorno actual (AAL, Tenant, BENE) con notificaciones remotas de Supabase.' },
            { title: 'Atajos en Asesores', desc: 'Usa 1 (Errores), 2 (Advertencias), 3 (Información), / (Buscar) y R (Actualizar).' }
        ]
    },
    {
        id: 'modal-template',
        label: 'Plantilla Modales',
        icon: 'bi-window-sidebar',
        title: 'Plantilla Universal de Modales (ModalServiceV2)',
        subtitle: 'Modos Nav (Izq/Der), Top, Carrusel, Perfil y Telemetría',
        badge: { text: 'UI v2', tone: 'primary' },
        cards: [
            { title: 'Modos y Estados de Menú', desc: 'Soporta layout nav-left, nav-right, nav-top y plain. En nav lateral colapsa a iconos con tooltip; en nav-top oculta el título y compacta avatar/carrusel.' },
            { title: 'Slots Estandarizados', desc: 'Incluye Header (título + botón colapsar), Perfil (navAvatar), Carrusel (navCards auto/manual), Apoyo (whatsNew/docs), Sección (navSectionLabel) y Grupos de vistas.' },
            { title: 'Ciclo de Vida Seguro', desc: 'Usa AbortSignal (ctx.signal) para limpiar listeners y suscripciones automáticamente al cerrar o cambiar de vista.' }
        ]
    }
];

function renderDocSection(sec) {
    return `
        <div class="d-flex flex-column gap-3">
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-2 border-bottom">
                <div>
                    <h3 class="h6 mb-1 fw-bold text-main">${sec.title}</h3>
                    <p class="x-small text-muted mb-0">${sec.subtitle}</p>
                </div>
                <span class="badge bg-${sec.badge.tone}-subtle text-${sec.badge.tone} border border-${sec.badge.tone}-subtle rounded-pill px-2 py-1 x-small">${sec.badge.text}</span>
            </div>
            ${sec.cards.map((c) => `
                <div class="audit-log-card">
                    <div>
                        <strong class="d-block small text-main mb-1">${c.title}</strong>
                        <span class="x-small text-muted lh-base">${c.desc}</span>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

export const GlobalDocsModal = {
    show(initialSection = 'bene') {
        let modalCtx = null;
        const activeView = DOC_SECTIONS.some((s) => s.id === initialSection) ? initialSection : 'bene';

        modalServiceV2.showModal({
            id: 'docs-modal',
            scope: 'global',
            size: 'lg',
            layout: 'nav-left',
            mobileMode: 'sheet',
            header: {
                left: {
                    icon: 'bi-book',
                    title: 'Documentación Global BUCA AI',
                    subtitle: 'Arquitectura BENE, Seguridad RLS y Guías Operativas',
                    badge: { text: `v${ENV.APP_VERSION}`, tone: 'primary' }
                },
                right: { showGlobalControls: { ai: true, help: true, resize: true, more: false } }
            },
            body: {
                activeView,
                preserveState: false,
                navTitle: 'Documentación',
                navSectionLabel: 'Guías',
                navCards: [
                    {
                        id: 'docs-changelog',
                        badge: 'NOVEDADES',
                        badgeTone: 'info',
                        title: `Versión v${ENV.APP_VERSION}`,
                        desc: 'Consulta los últimos cambios de seguridad, modales y rendimiento.',
                        actionLabel: 'Ver cambios',
                        targetView: 'whats-new'
                    }
                ],
                whatsNew: {
                    label: 'Novedades',
                    tooltip: 'Últimos cambios de la plataforma',
                    render: () => `
                        <div class="d-flex flex-column gap-3">
                            <div class="pb-2 border-bottom">
                                <h3 class="h6 mb-1 fw-bold text-main">Novedades v${ENV.APP_VERSION}</h3>
                                <p class="x-small text-muted mb-0">Actualizaciones recientes de la plataforma</p>
                            </div>
                            <div class="audit-log-card"><div><strong class="d-block small text-main">ModalServiceV2 &amp; Tarjetas Rotativas</strong><span class="x-small text-muted">Soporte global de Novedades, Documentación y Shell BENE adaptable a tema claro/oscuro.</span></div></div>
                            <div class="audit-log-card"><div><strong class="d-block small text-main">Hardening AAL2 &amp; RLS</strong><span class="x-small text-muted">Recuperación de contraseña endurecida y políticas O(1) en todas las tablas operativas.</span></div></div>
                        </div>
                    `
                },
                views: DOC_SECTIONS.map((sec) => ({
                    id: sec.id,
                    label: sec.label,
                    icon: sec.icon,
                    render: () => renderDocSection(sec)
                }))
            },
            footer: {
                left: '<span class="x-small text-muted">Atajos: <kbd class="cmd-kbd">1</kbd>–<kbd class="cmd-kbd">5</kbd> secciones · <kbd class="cmd-kbd">Esc</kbd> cerrar</span>',
                right: `${renderButton({ variant: 'ghost', size: 'sm', pill: true, iconLeft: 'bi-terminal', label: 'Consola', action: 'ui:open_activity_log' })}${renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Entendido', action: 'ui:close_modal' })}`
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Usa las teclas 1–5 para cambiar de guía o Esc para cerrar.', 3500),
            onOpen: (ctx) => {
                modalCtx = ctx;
                KeyboardShortcuts.bindScope(ctx.modalEl, {
                    1: () => ctx.setView(DOC_SECTIONS[0].id),
                    2: () => ctx.setView(DOC_SECTIONS[1].id),
                    3: () => ctx.setView(DOC_SECTIONS[2].id),
                    4: () => ctx.setView(DOC_SECTIONS[3].id),
                    5: () => ctx.setView(DOC_SECTIONS[4].id)
                }, { signal: ctx.signal });
            }
        });
    }
};

export default GlobalDocsModal;
