/**
 * ProfileModal - Orquestador v2 con ModalServiceV2 (layout nav-left, header.center, footer dinámico)
 * @module modules/profile/components/profile-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { sessionState } from '@/core/state/session.js';
import { userService } from '@/modules/auth/services/UserService.js';
import { SupabaseProvider } from '@/modules/auth/services/SupabaseProvider.js';
import { SupabaseDriver } from '@/core/storage/drivers/SupabaseDriver.js';
import { $id, $mount, $on, $text } from '@/shared/utils/dom.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { ProfileGeneralTab } from './parts/ProfileGeneralTab.js';
import { ProfileWorkerTab } from './parts/ProfileWorkerTab.js';
import { ProfileSecurityTab } from './parts/ProfileSecurityTab.js';
import { ProfileDevicesTab } from './parts/ProfileDevicesTab.js';
import { ProfilePersonalizationTab } from './parts/profile-personalization-tab.js';
import HUDFeedbackManager from '@/core/engine/services/HUDFeedbackManager.js';
import { ProfileGeneralController } from '../logic/profile-general-controller.js';
import { ProfileWorkerController } from '../logic/profile-worker-controller.js';
import { ProfileSecurityController } from '../logic/profile-security-controller.js';
import { ProfileDevicesController } from '../logic/profile-devices-controller.js';
import { ProfilePersonalizationController } from '../logic/profile-personalization-controller.js';

const VIEW_HELP = {
    general: 'Identidad General: Alias, nombres y preferencias son obligatorios; RIF y dirección fiscal solo se exigen al facturar.',
    worker: 'Talento & Ficha: Define tu oficio, disponibilidad y habilidades. Puedes guardar sin tener un comercio asignado.',
    security: 'Seguridad: El PIN Universal se deriva con PBKDF2 (100k iteraciones). 2FA TOTP se valida en vivo contra Supabase Auth.',
    devices: 'Dispositivos & Sesiones: Revoca sesiones en otros equipos y audita eventos reales de tu cuenta.',
    personalization: 'Personalización: Configura la esquina de pantalla para las notificaciones push flotantes en vivo.'
};

function buildTabPayload(userData, mfaVerified, hasPin) {
    const p = userData.profile || {};
    const w = userData.worker_profile || {};
    const firstName = p.first_name || p.firstName || '';
    const lastName = p.last_name || p.lastName || '';
    const email = p.email || p.mail || '';
    const username = p.username || (email ? email.split('@')[0] : '');
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || username || 'Operador';
    const initials = (firstName && lastName)
        ? `${firstName[0]}${lastName[0]}`.toUpperCase()
        : (username ? username.substring(0, 2).toUpperCase() : 'ID');

    const createdAt = userData.created_at
        ? new Date(userData.created_at).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
        : '-';

    const completedFields = [username, firstName, lastName, p.phone, p.tax_id, p.fiscal_address].filter(Boolean).length;
    const completenessPct = Math.round((completedFields / 6) * 100);

    return {
        fullName,
        username,
        email,
        completenessPct,
        generalData: {
            ...p,
            username,
            email,
            firstName,
            lastName,
            heroData: {
                fullName,
                platformRole: (p.platform_role || 'user').toUpperCase(),
                username,
                email,
                initials,
                activeMode: p.active_mode || 'owner',
                uid: userData.uid || '',
                avatarUrl: p.avatar_url || '',
                createdAt
            }
        },
        workerData: {
            repScore: w.reputation_score || 0,
            shiftsCount: w.total_shifts_completed || 0,
            jobTitle: w.job_title || '',
            availStatus: w.availability_status || 'available',
            bio: w.bio || '',
            skillsList: Array.isArray(w.skills) ? w.skills : [],
            experienceCards: Array.isArray(w.experience_cards) ? w.experience_cards : []
        },
        securityData: {
            twoFactor: mfaVerified,
            recoveryMail: email,
            hasPinConfigured: hasPin
        },
        devicesData: {
            lastSignInAt: sessionState.get().user?.last_sign_in_at || null
        }
    };
}

const VIEW_SUBMIT_BTN = {
    general: renderButton({ id: 'btn-save-profile-general', type: 'submit', form: 'form-profile-general', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Identidad', className: 'fw-bold ms-2' }),
    worker: renderButton({ id: 'btn-save-profile-worker', type: 'submit', form: 'form-profile-worker', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Talento', className: 'fw-bold ms-2' }),
    security: renderButton({ id: 'btn-save-profile-password', type: 'submit', form: 'form-profile-password', variant: 'warning', pill: true, iconLeft: 'bi-shield-lock-fill', label: 'Actualizar Contraseña', className: 'fw-bold ms-2' })
};

function makeFooter(dirtyTabs, viewId = '') {
    const isDirty = dirtyTabs.size > 0;
    const left = isDirty
        ? '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-2.5 py-1 x-small"><i class="bi bi-dot me-1"></i>Cambios sin guardar</span>'
        : '<span class="text-muted x-small"><i class="bi bi-check2-all me-1 text-success"></i>Sincronizado</span>';
    const closeBtn = renderButton({ variant: 'ghost', pill: true, label: 'Cerrar', action: 'ui:close_modal' });
    const rightBtn = VIEW_SUBMIT_BTN[viewId] || '';
    return { scope: 'view', left, right: `${closeBtn}${rightBtn}` };
}

export const ProfileModal = {
    async show(initialTab = 'general') {
        const sessionUser = sessionState.get().user || {};
        const uid = sessionUser.uid || '';
        const dirtyTabs = new Set();
        let warnDiscardOnce = false;
        let activeViewId = ['general', 'worker', 'security', 'devices', 'personalization'].includes(initialTab) ? initialTab : 'general';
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
                size: 'xl',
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
