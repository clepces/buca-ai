/**
 * ProfileModal - Orquestador v2 con ModalServiceV2 (layout nav-left, header.center, footer dinámico)
 * @module modules/profile/components/profile-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { sessionState } from '@/core/state/session.js';
import { userService } from '@/modules/auth/services/UserService.js';
import { SupabaseProvider } from '@/modules/auth/services/SupabaseProvider.js';
import { SupabaseDriver } from '@/core/storage/drivers/SupabaseDriver.js';
import { $id, $mount, $on, $text } from '@/shared/utils/dom.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { VIEW_HELP, makeProfileFooter as makeFooter, buildProfileTabPayload as buildTabPayload } from '../logic/profile-modal-payload.js';
import { ProfileGeneralTab } from './parts/ProfileGeneralTab.js';
import { ProfileAddressesTab } from './parts/profile-addresses-tab.js';
import { ProfileWorkerTab } from './parts/ProfileWorkerTab.js';
import { ProfileSecurityTab } from './parts/ProfileSecurityTab.js';
import { ProfileDevicesTab } from './parts/ProfileDevicesTab.js';
import { ProfilePersonalizationTab } from './parts/profile-personalization-tab.js';
import HUDFeedbackManager from '@/shared/ui/services/HUDFeedbackManager.js';
import { ProfileGeneralController } from '../logic/profile-general-controller.js';
import { ProfileAddressesController } from '../logic/profile-addresses-controller.js';
import { ProfileWorkerController } from '../logic/profile-worker-controller.js';
import { ProfileSecurityController } from '../logic/profile-security-controller.js';
import { ProfileDevicesController } from '../logic/profile-devices-controller.js';
import { ProfilePersonalizationController } from '../logic/profile-personalization-controller.js';

export const ProfileModal = {
    async show(initialTab = 'general') {
        const sessionUser = sessionState.get().user || {};
        const uid = sessionUser.uid || '';
        const dirtyTabs = new Set();
        let warnDiscardOnce = false;
        let activeViewId = ['general', 'addresses', 'worker', 'security', 'devices', 'personalization'].includes(initialTab) ? initialTab : 'general';
        let modalCtx = null;

        const openShell = (payload = null) => {
            const name = payload?.fullName || sessionUser.displayName || 'Perfil de Operador';
            const sub = payload ? `@${payload.username} · ${payload.email}` : (sessionUser.email || 'Cargando perfil...');
            const aalTone = payload?.securityData?.twoFactor ? 'success' : 'warning';
            const aalText = payload?.securityData?.twoFactor ? 'AAL2' : 'AAL1';
            const pct = payload?.completenessPct ?? 0;
            const centerHtml = payload
                ? `<button type="button" class="badge bg-${pct === 100 ? 'success' : 'warning'}-subtle text-${pct === 100 ? 'success' : 'warning-emphasis'} border rounded-pill px-2.5 py-1 x-small" id="btn-header-completeness" title="Ir a Identidad General">Perfil ${pct}%</button>`
                : '';

            const refreshBtn = '<button type="button" class="ui-modal__icon-btn" id="btn-profile-refresh" title="Sincronizar datos" aria-label="Sincronizar datos"><i class="bi bi-arrow-clockwise"></i></button>';

            const views = payload ? [
                {
                    id: 'general',
                    label: 'Identidad General',
                    icon: 'bi-person-vcard-fill',
                    footer: makeFooter(dirtyTabs, 'general'),
                    render: () => ProfileGeneralTab(payload.generalData),
                    onEnter: ({ signal }) => ProfileGeneralController.bind({
                        signal,
                        notify: (t, m, ms) => modalCtx?.notifyHeader(t, m, ms),
                        markDirty: (tab) => { dirtyTabs.add(tab); warnDiscardOnce = false; updateFooter(); },
                        clearDirty: (tab) => { dirtyTabs.delete(tab); warnDiscardOnce = false; updateFooter(); },
                        onSaved: (saved) => {
                            if (!saved) return;
                            const newName = `${saved.firstName || ''} ${saved.lastName || ''}`.trim() || saved.username;
                            const titleEl = $id('ui-modal-title');
                            const subEl = $id('ui-modal-subtitle');
                            const heroTitle = document.querySelector('.profile-hero-title');
                            const compEl = $id('btn-header-completeness');
                            if (titleEl && newName) $text(titleEl, newName);
                            if (subEl) $text(subEl, `@${saved.username} · ${saved.mail}`);
                            if (heroTitle && newName) $text(heroTitle, newName);
                            if (compEl) {
                                const filled = [saved.username, saved.firstName, saved.lastName, saved.phone, saved.tax_id, saved.fiscal_address].filter(Boolean).length;
                                $text(compEl, `Perfil ${Math.round((filled / 6) * 100)}%`);
                            }
                        }
                    })
                },
                {
                    id: 'addresses',
                    label: 'Direcciones',
                    icon: 'bi-geo-alt-fill',
                    footer: makeFooter(dirtyTabs, 'addresses'),
                    render: () => ProfileAddressesTab(payload.generalData),
                    onEnter: ({ signal }) => ProfileAddressesController.bind({
                        signal,
                        notify: (t, m, ms) => modalCtx?.notifyHeader(t, m, ms),
                        markDirty: (tab) => { dirtyTabs.add(tab); warnDiscardOnce = false; updateFooter(); },
                        clearDirty: (tab) => { dirtyTabs.delete(tab); warnDiscardOnce = false; updateFooter(); }
                    })
                },
                {
                    id: 'worker',
                    label: 'Talento & Ficha',
                    icon: 'bi-briefcase-fill',
                    footer: makeFooter(dirtyTabs, 'worker'),
                    render: () => ProfileWorkerTab(payload.workerData),
                    onEnter: ({ signal }) => ProfileWorkerController.bind({
                        signal,
                        notify: (t, m, ms) => modalCtx?.notifyHeader(t, m, ms),
                        markDirty: (tab) => { dirtyTabs.add(tab); warnDiscardOnce = false; updateFooter(); },
                        clearDirty: (tab) => { dirtyTabs.delete(tab); warnDiscardOnce = false; updateFooter(); }
                    })
                },
                {
                    id: 'security',
                    label: 'Seguridad & 2FA',
                    icon: 'bi-shield-lock-fill',
                    footer: makeFooter(dirtyTabs, 'security'),
                    render: () => ProfileSecurityTab(payload.securityData),
                    onEnter: ({ signal }) => ProfileSecurityController.bind({
                        signal,
                        notify: (t, m, ms) => modalCtx?.notifyHeader(t, m, ms)
                    })
                },
                {
                    id: 'devices',
                    label: 'Dispositivos & Sesiones',
                    icon: 'bi-laptop-fill',
                    footer: makeFooter(dirtyTabs, 'devices'),
                    render: () => ProfileDevicesTab(payload.devicesData),
                    onEnter: ({ signal }) => ProfileDevicesController.bind({
                        signal,
                        notify: (t, m, ms) => modalCtx?.notifyHeader(t, m, ms)
                    })
                },
                {
                    id: 'personalization',
                    label: 'Personalización',
                    icon: 'bi-sliders',
                    footer: makeFooter(dirtyTabs, 'personalization'),
                    render: () => ProfilePersonalizationTab(HUDFeedbackManager.position),
                    onEnter: ({ signal }) => ProfilePersonalizationController.bind({ signal })
                }
            ] : [];

            function updateFooter() {
                if (!modalCtx) return;
                modalCtx.setFooter(makeFooter(dirtyTabs, activeViewId));
            }

            modalServiceV2.showModal({
                id: 'profile-modal',
                scope: 'module',
                size: 'full',
                layout: 'nav-left',
                mobileMode: 'sheet',
                loading: !payload,
                header: {
                    left: {
                        icon: 'bi-person-badge',
                        title: name,
                        subtitle: sub,
                        badge: { text: aalText, tone: aalTone }
                    },
                    center: { html: centerHtml },
                    right: {
                        html: refreshBtn,
                        showGlobalControls: { ai: true, help: true, resize: true, more: false }
                    }
                },
                body: {
                    activeView: activeViewId,
                    preserveState: true,
                    navAvatar: payload ? {
                        src: payload.generalData.avatar_url || '',
                        name: payload.fullName,
                        initials: payload.generalData.heroData.initials,
                        badge: payload.generalData.heroData.platformRole
                    } : null,
                    views
                },
                footer: makeFooter(dirtyTabs),
                onViewChange: ({ viewId }) => {
                    activeViewId = viewId;
                    updateFooter();
                },
                onHelp: () => modalCtx?.notifyHeader('info', VIEW_HELP[activeViewId] || VIEW_HELP.general, 5000),
                beforeClose: () => {
                    if (dirtyTabs.size > 0 && !warnDiscardOnce) {
                        warnDiscardOnce = true;
                        modalCtx?.notifyHeader('warning', 'Tienes cambios sin guardar. Pulsa Guardar o vuelve a cerrar para descartar.', 4000);
                        return false;
                    }
                    return true;
                },
                onOpen: (ctx) => {
                    modalCtx = ctx;
                    const compBtn = $id('btn-header-completeness');
                    if (compBtn) $on(compBtn, 'click', () => ctx.setView('general'), { signal: ctx.signal });

                    const refBtn = $id('btn-profile-refresh');
                    if (refBtn) {
                        $on(refBtn, 'click', () => {
                            $mount(refBtn, '<span class="spinner-border spinner-border-sm"></span>');
                            this.show(activeViewId);
                        }, { signal: ctx.signal });
                    }

                    KeyboardShortcuts.bindScope(ctx.modalEl, {
                        'ctrl+s': () => {
                            const submitBtn = ctx.modalEl.querySelector('.ui-modal__footer button[type="submit"]');
                            submitBtn?.click();
                        }
                    }, { signal: ctx.signal });
                }
            });
        };

        openShell(null);

        const [profileRes, factors, pinRecord] = await Promise.all([
            userService.getUserFullProfile(uid),
            SupabaseProvider.mfaListFactors().catch(() => null),
            uid ? new SupabaseDriver().get(`operator_pin_${uid}`).catch(() => null) : null
        ]);

        if (!modalServiceV2.isOpen()) return;

        const userData = profileRes?.success
            ? profileRes.data
            : { uid, email: sessionUser.email || '', profile: {}, worker_profile: {} };
        const mfaVerified = (factors?.totp || factors?.all || []).some((f) => f.status === 'verified');
        const hasPin = Boolean(pinRecord?.hash);

        openShell(buildTabPayload(userData, mfaVerified, hasPin));
    }
};

export default ProfileModal;
