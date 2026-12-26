/**
 * @fileoverview profile-modal-views - Constructor de vistas de ProfileModal.
 * @module modules/profile/components/profile-modal-views
 */
import { $id, $text } from '@/shared/utils/dom.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { makeProfileFooter as makeFooter } from '../logic/profile-modal-payload.js';
import { ProfileHomeTab } from './parts/profile-home-tab.js';
import { ProfileGeneralTab } from './parts/ProfileGeneralTab.js';
import { ProfileAddressesTab } from './parts/profile-addresses-tab.js';
import { ProfileWorkerTab } from './parts/ProfileWorkerTab.js';
import { ProfileBusinessesTab } from './parts/profile-businesses-tab.js';
import { ProfileBillingTab } from './parts/profile-billing-tab.js';
import { ProfileAvatarOptionsTab } from './parts/profile-avatar-options-tab.js';
import { ProfileSecurityTab } from './parts/ProfileSecurityTab.js';
import { ProfileDevicesTab } from './parts/ProfileDevicesTab.js';
import { ProfileActivityTab } from './parts/profile-activity-tab.js';
import { ProfilePersonalizationTab } from './parts/profile-personalization-tab.js';
import { ProfileGeneralController } from '../logic/profile-general-controller.js';
import { ProfileAddressesController } from '../logic/profile-addresses-controller.js';
import { ProfileWorkerController } from '../logic/profile-worker-controller.js';
import { ProfileBusinessesController } from '../logic/profile-businesses-controller.js';
import { ProfileSecurityController } from '../logic/profile-security-controller.js';
import { ProfileDevicesController } from '../logic/profile-devices-controller.js';
import { ProfileActivityController } from '../logic/profile-activity-controller.js';
import { ProfilePersonalizationController } from '../logic/profile-personalization-controller.js';

export function buildProfileViews({ payload, dirtyTabs, notify, markDirty, clearDirty }) {
    if (!payload) return [];
    const homeBtn = renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-grid', label: 'Inicio', attrs: { 'data-nav-target': 'get-started' } });
    return [
        {
            id: 'get-started', label: 'Inicio', icon: 'bi-grid',
            header: {
                title: 'Mi Cuenta',
                description: `${payload.fullName} · ${payload.email}`,
                actionsHtml: renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-person-vcard', label: 'Información personal', attrs: { 'data-nav-target': 'general' } })
            },
            footer: makeFooter(dirtyTabs, 'get-started'),
            render: () => ProfileHomeTab()
        },
        {
            id: 'general', label: 'Mi Identidad', icon: 'bi-person-vcard',
            header: {
                title: 'Perfil de usuario',
                description: 'Centro de información personal y configuración básica',
                actionsHtml: `${homeBtn}${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-geo-alt', label: 'Domicilio', attrs: { 'data-nav-target': 'addresses' } })}`
            },
            footer: makeFooter(dirtyTabs, 'general'),
            render: () => ProfileGeneralTab(payload.generalData),
            onEnter: ({ signal }) => ProfileGeneralController.bind({
                signal, notify, markDirty, clearDirty,
                onSaved: (saved) => {
                    if (!saved) return;
                    const newName = `${saved.firstName || ''} ${saved.lastName || ''}`.trim() || saved.username;
                    const titleEl = $id('ui-modal-title');
                    const subEl = $id('ui-modal-subtitle');
                    if (titleEl && newName) $text(titleEl, newName);
                    if (subEl) $text(subEl, `@${saved.username} · ${saved.mail}`);
                }
            })
        },
        {
            id: 'addresses', label: 'Domicilio', icon: 'bi-geo-alt',
            header: {
                title: 'Domicilio y Recibos',
                description: 'Dirección residencial personal y datos para comprobantes',
                actionsHtml: `${homeBtn}${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-person-vcard', label: 'Identidad', attrs: { 'data-nav-target': 'general' } })}`
            },
            footer: makeFooter(dirtyTabs, 'addresses'),
            render: () => ProfileAddressesTab(payload.generalData),
            onEnter: ({ signal }) => ProfileAddressesController.bind({ signal, notify, markDirty, clearDirty })
        },
        {
            id: 'worker', label: 'Talento & Experiencia', icon: 'bi-briefcase',
            header: {
                title: 'Talento & Experiencia',
                description: 'Ocupación, habilidades prácticas y fichas laborales',
                actionsHtml: `${homeBtn}${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-buildings', label: 'Comercios', attrs: { 'data-nav-target': 'businesses' } })}`
            },
            footer: makeFooter(dirtyTabs, 'worker'),
            render: () => ProfileWorkerTab(payload.workerData),
            onEnter: ({ signal }) => ProfileWorkerController.bind({ signal, notify, markDirty, clearDirty })
        },
        {
            id: 'businesses', label: 'Mis Comercios', icon: 'bi-buildings',
            header: {
                title: 'Comercios Vinculados & Roles',
                description: 'Vista de solo lectura de tus comercios y rol asignado',
                actionsHtml: homeBtn
            },
            footer: makeFooter(dirtyTabs, 'businesses'),
            render: () => ProfileBusinessesTab(),
            onEnter: ({ signal }) => ProfileBusinessesController.bind({ signal, notify })
        },
        {
            id: 'billing', label: 'Facturación', icon: 'bi-credit-card',
            header: {
                title: 'Facturación y Pagos',
                description: 'Métodos de pago personales y comprobantes',
                actionsHtml: homeBtn
            },
            footer: makeFooter(dirtyTabs, 'billing'),
            render: () => ProfileBillingTab()
        },
        {
            id: 'security', label: 'Seguridad', icon: 'bi-shield-lock', dividerBefore: true,
            header: {
                title: 'Seguridad y Acceso',
                description: 'PIN operativo, verificación en 2 pasos, contraseña y bloqueo',
                actionsHtml: `${homeBtn}${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-laptop', label: 'Sesiones', attrs: { 'data-nav-target': 'devices' } })}`
            },
            footer: makeFooter(dirtyTabs, 'security'),
            render: () => ProfileSecurityTab(payload.securityData),
            onEnter: ({ signal }) => ProfileSecurityController.bind({ signal, notify })
        },
        {
            id: 'devices', label: 'Sesiones & Equipos', icon: 'bi-laptop',
            header: {
                title: 'Sesiones & Equipos',
                description: 'Control de sesiones activas y dispositivos confiables',
                actionsHtml: `${homeBtn}${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-shield-lock', label: 'Seguridad', attrs: { 'data-nav-target': 'security' } })}`
            },
            footer: makeFooter(dirtyTabs, 'devices'),
            render: () => ProfileDevicesTab(payload.devicesData),
            onEnter: ({ signal }) => ProfileDevicesController.bind({ signal, notify, trustedDevices: payload.devicesData.trustedDevices })
        },
        {
            id: 'activity', label: 'Mi Actividad', icon: 'bi-clock-history',
            header: {
                title: 'Actividad de Cuenta',
                description: 'Historial personal de inicios de sesión y cambios de seguridad',
                actionsHtml: homeBtn
            },
            footer: makeFooter(dirtyTabs, 'activity'),
            render: () => ProfileActivityTab(),
            onEnter: ({ signal }) => ProfileActivityController.bind({ signal })
        },
        {
            id: 'personalization', label: 'Preferencias', icon: 'bi-sliders', dividerBefore: true,
            header: {
                title: 'Preferencias',
                description: 'Ajustes de pantalla, regionalización, apariencia y privacidad',
                actionsHtml: `${homeBtn}${renderButton({ variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-shield-lock', label: 'Seguridad', attrs: { 'data-nav-target': 'security' } })}`
            },
            footer: makeFooter(dirtyTabs, 'personalization'),
            render: () => ProfilePersonalizationTab(payload.prefsData),
            onEnter: ({ signal }) => ProfilePersonalizationController.bind({ signal, notify })
        },
        {
            id: 'avatar-options', label: 'Avatar', icon: 'bi-person-circle',
            header: {
                title: 'Opciones de Avatar',
                description: 'Personalización de foto de perfil',
                actionsHtml: homeBtn
            },
            footer: makeFooter(dirtyTabs, 'avatar-options'),
            render: () => ProfileAvatarOptionsTab()
        }
    ];
}
