/**
 * ProfileModal - Orquestador v2 con 8 vistas, carrusel de estado, atajos Ctrl+1..8 y manejo de errores.
 * @module modules/profile/components/profile-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { sessionState } from '@/core/state/session.js';
import { userService } from '@/modules/auth/services/UserService.js';
import { SupabaseProvider } from '@/modules/auth/services/SupabaseProvider.js';
import { SupabaseDriver } from '@/core/storage/drivers/SupabaseDriver.js';
import { LocalDriver } from '@/core/storage/drivers/LocalDriver.js';
import { $id, $$, $on } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { renderModalEmptyState } from '@/shared/ui/templates/modals/modal-empty-state.js';
import HUDFeedbackManager from '@/shared/ui/services/HUDFeedbackManager.js';
import {
    VIEW_HELP,
    makeProfileFooter as makeFooter,
    buildProfileTabPayload as buildTabPayload,
    buildHeaderStatusPills,
    bindProfileHeaderControls
} from '../logic/profile-modal-payload.js';
import { buildProfileViews } from './profile-modal-views.js';

const NAV_VIEW_IDS = ['general', 'addresses', 'worker', 'businesses', 'billing', 'security', 'devices', 'activity', 'personalization'];
const ALL_VIEW_IDS = ['get-started', ...NAV_VIEW_IDS, 'avatar-options'];

export const ProfileModal = {
    async show(initialTab = 'get-started') {
        const sessionUser = sessionState.get().user || {};
        const uid = sessionUser.uid || '';
        const dirtyTabs = new Set();
        let warnDiscardOnce = false;
        let activeViewId = ALL_VIEW_IDS.includes(initialTab) ? initialTab : 'get-started';
        let modalCtx = null;

        const openShell = (payload = null, loadError = false) => {
            const name = payload?.fullName || sessionUser.displayName || 'Mi Cuenta';
            const sub = payload ? `@${payload.username} · ${payload.email}` : (sessionUser.email || 'Cargando perfil...');
            const aalTone = payload?.securityData?.twoFactor ? 'success' : 'warning';
            const aalText = payload?.securityData?.twoFactor ? '2FA Activo' : '2FA Pendiente';

            const pills = buildHeaderStatusPills(payload);
            const firstPill = pills[0];
            const firstToneCls = firstPill?.tone === 'success'
                ? 'bg-success-subtle text-success border-success-subtle'
                : 'bg-warning-subtle text-warning-emphasis border-warning-subtle';

            const centerHtml = payload && firstPill ? `
                <div class="profile-header-carousel">
                    <button type="button" class="ui-modal__icon-btn" id="btn-header-pill-prev" aria-label="Estado anterior" title="Anterior">
                        <i class="bi bi-chevron-left" aria-hidden="true"></i>
                    </button>
                    <button type="button" id="btn-header-completeness" class="badge ${firstToneCls} border rounded-pill px-2.5 py-1 x-small profile-header-carousel__pill d-inline-flex align-items-center gap-1" title="Ir a resolver o revisar">
                        <i class="bi ${escapeHTML(firstPill.icon)} flex-shrink-0" aria-hidden="true"></i>
                        <span>${escapeHTML(firstPill.label)}</span>
                    </button>
                    <button type="button" class="ui-modal__icon-btn" id="btn-header-pill-next" aria-label="Siguiente estado" title="Siguiente">
                        <i class="bi bi-chevron-right" aria-hidden="true"></i>
                    </button>
                </div>
            ` : '';

            const rightHtml = `
                <button type="button" class="ui-modal__icon-btn" id="btn-copy-alias" title="Copiar mi @alias" aria-label="Copiar mi alias">
                    <i class="bi bi-at" aria-hidden="true"></i>
                </button>
                <button type="button" class="ui-modal__icon-btn" id="btn-profile-shortcuts" title="Atajos de teclado" aria-label="Ver atajos de teclado">
                    <i class="bi bi-keyboard" aria-hidden="true"></i>
                </button>
                <button type="button" class="ui-modal__icon-btn" id="btn-profile-refresh" title="Actualizar datos" aria-label="Actualizar datos">
                    <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                </button>
            `;

            const syncDirtyNavDots = () => {
                if (!modalCtx?.modalEl) return;
                $$('.ui-modal__nav-item[data-modal-view-id]', modalCtx.modalEl).forEach((btn) => {
                    const id = btn.getAttribute('data-modal-view-id');
                    btn.setAttribute('data-dirty', dirtyTabs.has(id) ? 'true' : 'false');
                });
            };

            const updateFooter = () => {
                if (!modalCtx) return;
                modalCtx.setFooter(makeFooter(dirtyTabs, activeViewId));
                syncDirtyNavDots();
            };

            const notify = (t, m, ms) => modalCtx?.notifyHeader(t, m, ms);
            const markDirty = (tab) => { dirtyTabs.add(tab); warnDiscardOnce = false; updateFooter(); };
            const clearDirty = (tab) => { dirtyTabs.delete(tab); warnDiscardOnce = false; updateFooter(); };

            const errorHtml = loadError ? `
                <div class="p-4">
                    ${renderModalEmptyState({
                        icon: 'bi-wifi-off',
                        title: 'No pudimos cargar tu perfil',
                        description: 'Ocurrió un problema de conexión al consultar tus datos. Intenta nuevamente.',
                        action: { id: 'btn-retry-profile-load', label: 'Reintentar', icon: 'bi-arrow-clockwise', variant: 'primary' }
                    })}
                </div>
            ` : '';

            const views = buildProfileViews({ payload, dirtyTabs, notify, markDirty, clearDirty });
            const navItems = views.filter((v) => NAV_VIEW_IDS.includes(v.id));

            modalServiceV2.showModal({
                id: 'profile-modal',
                scope: 'module',
                size: 'full',
                layout: loadError ? 'plain' : 'nav-left',
                mobileMode: 'sheet',
                loading: !payload && !loadError,
                header: {
                    left: { icon: 'bi-person-badge', title: name, subtitle: sub, badge: { text: aalText, tone: aalTone } },
                    center: { html: centerHtml },
                    right: { html: rightHtml, showGlobalControls: { ai: true, help: true, resize: true, more: false } }
                },
                body: {
                    navTitle: 'Mi Cuenta',
                    navWidth: '236px',
                    activeView: activeViewId,
                    preserveState: true,
                    html: errorHtml,
                    navAvatar: payload ? {
                        src: payload.generalData.avatar_url || '',
                        name: payload.fullName,
                        username: payload.username,
                        subtitle: payload.username ? `@${payload.username}` : (payload.generalData?.email || ''),
                        initials: payload.generalData.heroData.initials,
                        cornerBadge: payload.generalData?.heroData?.completeness ? `${payload.generalData.heroData.completeness}%` : 'Activo',
                        online: true,
                        grayscale: false,
                        targetView: 'get-started',
                        moreView: 'avatar-options'
                    } : null,
                    whatsNew: {
                        label: 'Novedades',
                        tooltip: 'Mejoras recientes de Mi Cuenta',
                        render: () => '<div class="p-3 d-flex flex-column gap-2"><h6 class="fw-bold mb-1">Novedades de Mi Cuenta</h6><p class="small text-muted mb-0">Ahora puedes navegar desde la vista inicial en mosaico, consultar tus comercios vinculados, historial de actividad, densidad visual y estado de seguridad.</p></div>'
                    },
                    docs: {
                        label: 'Documentación',
                        shortLabel: 'Ayuda',
                        tooltip: 'Ayuda sobre tu cuenta',
                        render: () => `<div class="p-3 d-flex flex-column gap-2"><h6 class="fw-bold mb-1">Guía de Mi Cuenta</h6><p class="small text-muted mb-0">${escapeHTML(VIEW_HELP[activeViewId] || VIEW_HELP['get-started'])}</p></div>`
                    },
                    nav: navItems,
                    views
                },
                footer: makeFooter(dirtyTabs),
                onViewChange: ({ viewId }) => {
                    activeViewId = viewId;
                    updateFooter();
                },
                onHelp: () => notify('info', VIEW_HELP[activeViewId] || VIEW_HELP.general, 5000),
                beforeClose: () => {
                    if (dirtyTabs.size > 0 && !warnDiscardOnce) {
                        warnDiscardOnce = true;
                        notify('warning', 'Tienes cambios sin guardar. Pulsa Guardar o vuelve a cerrar para descartar.', 4000);
                        return false;
                    }
                    return true;
                },
                onOpen: (ctx) => {
                    modalCtx = ctx;
                    syncDirtyNavDots();

                    const retryBtn = $id('btn-retry-profile-load');
                    if (retryBtn) $on(retryBtn, 'click', () => this.show(activeViewId), { signal: ctx.signal });

                    $on(ctx.modalEl, 'click', (e) => {
                        const navBtn = e.target.closest('[data-nav-target]');
                        if (!navBtn || navBtn.disabled) return;
                        const targetId = navBtn.getAttribute('data-nav-target');
                        if (targetId) ctx.setView(targetId);
                    }, { signal: ctx.signal });

                    bindProfileHeaderControls(ctx, {
                        pills,
                        payload,
                        notify,
                        onRefresh: () => this.show(activeViewId)
                    });

                    const shortcutBindings = {
                        'ctrl+s': () => ctx.modalEl.querySelector('.ui-modal__footer button[type="submit"]')?.click()
                    };
                    NAV_VIEW_IDS.slice(0, 8).forEach((vId, idx) => {
                        shortcutBindings[`ctrl+${idx + 1}`] = () => ctx.setView(vId);
                    });
                    KeyboardShortcuts.bindScope(ctx.modalEl, shortcutBindings, { signal: ctx.signal });
                }
            });
        };

        openShell(null, false);

        const localDriver = new LocalDriver();
        const [profileRes, factors, pinRecord, localPrefs] = await Promise.all([
            userService.getUserFullProfile(uid).catch(() => ({ success: false })),
            SupabaseProvider.mfaListFactors().catch(() => null),
            uid ? new SupabaseDriver().get(`operator_pin_${uid}`).catch(() => null) : null,
            uid ? localDriver.get(`user_prefs_${uid}`).catch(() => ({})) : {}
        ]);

        if (!modalServiceV2.isOpen()) return;
        if (!profileRes?.success) {
            openShell(null, true);
            return;
        }

        const mfaVerified = (factors?.totp || factors?.all || []).some((f) => f.status === 'verified');
        const hasPin = Boolean(pinRecord?.hash);
        const prefs = localPrefs || {};
        openShell(buildTabPayload(profileRes.data, mfaVerified, hasPin, {
            pinUpdatedAt: pinRecord?.updated_at || null,
            sessionTimeoutMins: prefs.session_timeout_mins,
            language: prefs.language,
            hudPosition: HUDFeedbackManager.position || 'bottom-right',
            hudDuration: prefs.hudDuration || 4000,
            theme: prefs.themeMode || document.documentElement.getAttribute('data-theme') || 'light',
            density: prefs.uiDensity || document.documentElement.dataset.uiDensity || 'standard'
        }), false);
    }
};

export default ProfileModal;
