/**
 * @fileoverview FeaturePreviewsModal - Previsualizaciones de funciones estilo Supabase.
 * @module shared/ui/components/features/feature-previews-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';
import { Logger } from '@/shared/utils/logger.js';

const STORAGE_KEY = 'buca_feature_previews_v1';

const FEATURE_LIST = [
    {
        id: 'commandPaletteMosaic',
        title: 'Paleta de Comandos en Modo Mosaico',
        desc: 'Alterna entre vista lista y cuadrícula adaptable en Ctrl + K.',
        status: 'beta',
        badge: 'BETA',
        tone: 'primary'
    },
    {
        id: 'beneShellLive',
        title: 'Shell BENE Interactiva (CLI)',
        desc: 'Inspección de perfil gráfico, sesión, almacenamiento y bitácora desde Ctrl + L.',
        status: 'active',
        badge: 'ACTIVO',
        tone: 'success'
    },
    {
        id: 'aiAutoAudit',
        title: 'Auditoría Predictiva con IA',
        desc: 'Detección proactiva de anomalías en tasas, inventario y políticas RLS.',
        status: 'dev',
        badge: 'EN DESARROLLO',
        tone: 'secondary'
    },
    {
        id: 'voiceOps',
        title: 'Comandos Operativos por Voz',
        desc: 'Dictado de consultas rápidas sobre ventas y tasas del día.',
        status: 'dev',
        badge: 'EN DESARROLLO',
        tone: 'secondary'
    }
];

function readFlags() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : { commandPaletteMosaic: true, beneShellLive: true };
    } catch (err) {
        Logger.warn('FeaturePreviewsModal', 'No se pudieron leer flags locales', err);
        return { commandPaletteMosaic: true, beneShellLive: true };
    }
}

function saveFlags(flags) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(flags));
    } catch (err) {
        Logger.warn('FeaturePreviewsModal', 'No se pudieron guardar flags locales', err);
    }
}

export const FeaturePreviewsModal = {
    show() {
        let query = '';
        let flags = readFlags();
        let modalCtx = null;

        const renderBody = (container) => {
            const q = query.trim().toLowerCase();
            const items = FEATURE_LIST.filter((f) => !q || `${f.title} ${f.desc}`.toLowerCase().includes(q));
            if (items.length === 0) {
                $mount(container, '<div class="ui-modal__state"><i class="bi bi-sliders ui-modal__state-icon"></i><h3 class="ui-modal__state-title">Sin funciones coincidentes</h3><p class="ui-modal__state-sub">Prueba con otro término.</p></div>');
                return;
            }
            const html = items.map((f) => {
                const isDev = f.status === 'dev';
                const enabled = !isDev && Boolean(flags[f.id]);
                const toggleBtn = renderButton({
                    variant: enabled ? 'primary' : 'outline',
                    size: 'xs',
                    pill: true,
                    disabled: isDev,
                    iconLeft: isDev ? 'bi-lock' : (enabled ? 'bi-toggle-on' : 'bi-toggle-off'),
                    label: isDev ? 'Próximamente' : (enabled ? 'Habilitado' : 'Habilitar'),
                    attrs: { 'data-feature-toggle': f.id, 'aria-pressed': String(enabled) }
                });
                return `
                    <div class="audit-log-card ${isDev ? 'opacity-75' : ''}">
                        <div class="min-w-0">
                            <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                                <strong class="small text-main">${escapeHTML(f.title)}</strong>
                                <span class="badge bg-${f.tone}-subtle text-${f.tone} border border-${f.tone}-subtle rounded-pill px-2 py-1 x-small">${f.badge}</span>
                            </div>
                            <span class="x-small text-muted d-block">${escapeHTML(f.desc)}</span>
                        </div>
                        <div class="flex-shrink-0">${toggleBtn}</div>
                    </div>
                `;
            }).join('');
            $mount(container, `<div class="d-flex flex-column gap-2">${html}</div>`);
        };

        const searchHtml = renderField({
            id: 'features-header-search',
            type: 'search',
            placeholder: 'Buscar función...',
            icon: 'bi-search',
            kbd: '/',
            className: 'mb-0'
        });

        modalServiceV2.showModal({
            id: 'features-modal',
            scope: 'global',
            size: 'lg',
            header: {
                left: {
                    icon: 'bi-stars',
                    title: 'Previsualizaciones de Funciones',
                    subtitle: 'Acceso anticipado a capacidades experimentales de BUCA AI',
                    badge: { text: 'PREVIEW', tone: 'primary' }
                },
                center: { html: searchHtml },
                right: { showGlobalControls: { ai: false, help: true, resize: true, more: false } }
            },
            body: { html: '<div id="feature-previews-list"></div>' },
            footer: {
                left: '<span class="x-small text-muted"><i class="bi bi-hdd me-1"></i>Preferencias guardadas localmente</span>',
                right: `${renderButton({ variant: 'ghost', size: 'sm', pill: true, iconLeft: 'bi-book', label: 'Documentación', action: 'ui:open_docs' })}${renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' })}`
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Activa funciones Beta localmente. Las marcadas En Desarrollo aún no están habilitadas.', 4000),
            onOpen: (ctx) => {
                modalCtx = ctx;
                const listEl = $id('feature-previews-list');
                if (listEl) renderBody(listEl);

                const searchInput = $id('features-header-search');
                if (searchInput) {
                    $on(searchInput, 'input', () => {
                        query = searchInput.value;
                        if (listEl) renderBody(listEl);
                    }, { signal: ctx.signal });
                }

                $on(ctx.contentEl, 'click', (e) => {
                    const btn = e.target.closest('[data-feature-toggle]');
                    if (!btn || btn.disabled) return;
                    const id = btn.dataset.featureToggle;
                    flags = { ...flags, [id]: !flags[id] };
                    saveFlags(flags);
                    if (listEl) renderBody(listEl);
                    ctx.notifyHeader('success', 'Preferencia actualizada.', 1800);
                }, { signal: ctx.signal });

                $on(ctx.modalEl, 'keydown', (e) => {
                    const tag = document.activeElement?.tagName;
                    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
                    if (e.key === '/') { e.preventDefault(); searchInput?.focus(); }
                }, { signal: ctx.signal });
            }
        });
    }
};

export default FeaturePreviewsModal;
