/**
 * @fileoverview profile-modal-payload - Construcción de payload, textos de ayuda y footer para ProfileModal.
 * @module modules/profile/logic/profile-modal-payload
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { sessionState } from '@/core/state/session.js';

export const VIEW_HELP = {
    general: 'Identidad General: Alias, nombres y preferencias son obligatorios; RIF y dirección fiscal solo se exigen al facturar.',
    addresses: 'Direcciones: Separa tu domicilio personal de tu dirección fiscal de facturación.',
    worker: 'Talento & Ficha: Define tu oficio, disponibilidad y habilidades. Puedes guardar sin tener un comercio asignado.',
    security: 'Seguridad: El PIN Universal se deriva con PBKDF2 (100k iteraciones). 2FA TOTP se valida en vivo contra Supabase Auth.',
    devices: 'Dispositivos & Sesiones: Revoca sesiones en otros equipos y audita eventos reales de tu cuenta.',
    personalization: 'Personalización: Configura la esquina de pantalla para las notificaciones push flotantes en vivo.'
};

export const VIEW_SUBMIT_BTN = {
    general: renderButton({ id: 'btn-save-profile-general', type: 'submit', form: 'form-profile-general', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Identidad', className: 'fw-bold ms-2' }),
    addresses: renderButton({ id: 'btn-save-profile-addresses', type: 'submit', form: 'form-profile-addresses', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Direcciones', className: 'fw-bold ms-2' }),
    worker: renderButton({ id: 'btn-save-profile-worker', type: 'submit', form: 'form-profile-worker', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Talento', className: 'fw-bold ms-2' }),
    security: renderButton({ id: 'btn-save-profile-password', type: 'submit', form: 'form-profile-password', variant: 'warning', pill: true, iconLeft: 'bi-shield-lock-fill', label: 'Actualizar Contraseña', className: 'fw-bold ms-2' })
};

export function makeProfileFooter(dirtyTabs, viewId = '') {
    const isDirty = dirtyTabs.size > 0;
    const left = isDirty
        ? '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-2.5 py-1 x-small"><i class="bi bi-dot me-1"></i>Cambios sin guardar</span>'
        : '<span class="text-muted x-small"><i class="bi bi-check2-all me-1 text-success"></i>Sincronizado</span>';
    const closeBtn = renderButton({ variant: 'ghost', pill: true, label: 'Cerrar', action: 'ui:close_modal' });
    const rightBtn = VIEW_SUBMIT_BTN[viewId] || '';
    return { scope: 'view', left, right: `${closeBtn}${rightBtn}` };
}

export function buildProfileTabPayload(userData, mfaVerified, hasPin) {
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
            recoveryMail: p.recovery_email || email,
            hasPinConfigured: hasPin
        },
        devicesData: {
            lastSignInAt: sessionState.get().user?.last_sign_in_at || null
        }
    };
}
