/**
 * @fileoverview profile-modal-payload - Payload, ayuda contextual, píldoras de estado y footer para ProfileModal.
 * @module modules/profile/logic/profile-modal-payload
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { sessionState } from '@/core/state/session.js';
import { $id, $mount, $on, $className } from '@/shared/utils/dom.js';

export const VIEW_HELP = {
    'get-started': 'Inicio: Acceso rápido a todas las secciones de tu cuenta personal.',
    general: 'Mi Identidad: Mantén actualizados tu alias, nombre, cédula y teléfono.',
    addresses: 'Domicilio: Registra tu dirección residencial personal y datos opcionales para recibos.',
    worker: 'Talento & Experiencia: Define tu ocupación, años de experiencia, habilidades y fichas laborales.',
    businesses: 'Mis Comercios: Consulta los comercios donde participas y el rol asignado en cada uno.',
    billing: 'Facturación: Gestión de métodos de pago y comprobantes personales (En desarrollo).',
    security: 'Seguridad: Configura tu PIN operativo, verificación en 2 pasos (2FA), contraseña y bloqueo.',
    devices: 'Sesiones & Equipos: Administra sesiones abiertas en otros navegadores y dispositivos confiables.',
    activity: 'Mi Actividad: Revisa el historial de accesos y cambios de seguridad de tu cuenta.',
    personalization: 'Preferencias: Personaliza notificaciones en pantalla, tema visual, densidad e idioma.',
    'avatar-options': 'Opciones de Avatar: Personalización de foto de perfil (En desarrollo).'
};

export const VIEW_SUBMIT_BTN = {
    general: renderButton({ id: 'btn-save-profile-general', type: 'submit', form: 'form-profile-general', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Identidad', className: 'fw-bold ms-2' }),
    addresses: renderButton({ id: 'btn-save-profile-addresses', type: 'submit', form: 'form-profile-addresses', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Domicilio', className: 'fw-bold ms-2' }),
    worker: renderButton({ id: 'btn-save-profile-worker', type: 'submit', form: 'form-profile-worker', variant: 'primary', pill: true, iconLeft: 'bi-cloud-arrow-up-fill', label: 'Guardar Talento', className: 'fw-bold ms-2' }),
    security: renderButton({ id: 'btn-save-profile-password', type: 'submit', form: 'form-profile-password', variant: 'warning', pill: true, iconLeft: 'bi-shield-lock-fill', label: 'Actualizar Contraseña', className: 'fw-bold ms-2' })
};

export function makeProfileFooter(dirtyTabs, viewId = '') {
    const isDirty = dirtyTabs.size > 0;
    const left = isDirty
        ? '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-2.5 py-1 x-small"><i class="bi bi-dot me-1" aria-hidden="true"></i>Cambios sin guardar</span>'
        : '<span class="text-muted x-small"><i class="bi bi-check2-all me-1 text-success" aria-hidden="true"></i>Sincronizado</span>';
    const closeBtn = renderButton({ variant: 'ghost', pill: true, label: 'Cerrar', action: 'ui:close_modal' });
    const rightBtn = VIEW_SUBMIT_BTN[viewId] || '';
    return { scope: 'view', left, right: `${closeBtn}${rightBtn}` };
}

export function buildHeaderStatusPills(payload) {
    if (!payload) return [];
    const pct = payload.completenessPct ?? 0;
    const pills = [
        {
            label: `Identidad ${pct}%`,
            tone: pct === 100 ? 'success' : 'warning',
            icon: pct === 100 ? 'bi-person-check-fill' : 'bi-person-exclamation',
            targetView: 'general'
        }
    ];
    if (!payload.generalData?.phone) {
        pills.push({ label: 'Falta teléfono → Mi Identidad', tone: 'warning', icon: 'bi-telephone-plus', targetView: 'general' });
    }
    pills.push(payload.securityData?.twoFactor
        ? { label: '2FA Activo', tone: 'success', icon: 'bi-shield-check', targetView: 'security' }
        : { label: 'Activa 2FA → Seguridad', tone: 'warning', icon: 'bi-shield-exclamation', targetView: 'security' });
    pills.push(payload.securityData?.hasPinConfigured
        ? { label: 'PIN Activo', tone: 'success', icon: 'bi-key-fill', targetView: 'security' }
        : { label: 'Configura tu PIN → Seguridad', tone: 'warning', icon: 'bi-key', targetView: 'security' });
    return pills;
}

export function renderHeaderPill(pill) {
    if (!pill) return '';
    const cls = pill.tone === 'success'
        ? 'bg-success-subtle text-success border-success-subtle'
        : 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
    return `<i class="bi ${escapeHTML(pill.icon)} me-1 flex-shrink-0" aria-hidden="true"></i><span>${escapeHTML(pill.label)}</span><!--tone:${cls}-->`;
}

export function buildProfileTabPayload(userData, mfaVerified, hasPin, extra = {}) {
    const p = userData.profile || {};
    const w = userData.worker_profile || {};
    const firstName = p.first_name || p.firstName || '';
    const lastName = p.last_name || p.lastName || '';
    const email = p.email || p.mail || '';
    const username = p.username || (email ? email.split('@')[0] : '');
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || username || 'Usuario';
    const initials = (firstName && lastName)
        ? `${firstName[0]}${lastName[0]}`.toUpperCase()
        : (username ? username.substring(0, 2).toUpperCase() : 'ID');

    const createdAt = userData.created_at
        ? new Date(userData.created_at).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
        : '-';

    const completedFields = [username, firstName, lastName, p.phone, p.tax_id].filter(Boolean).length;
    const completenessPct = Math.round((completedFields / 5) * 100);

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
            twoFactor: mfaVerified,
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
            yearsExperience: w.years_experience ?? '',
            availStatus: w.availability_status || 'available',
            bio: w.bio || '',
            skillsList: Array.isArray(w.skills) ? w.skills : [],
            experienceCards: Array.isArray(w.experience_cards) ? w.experience_cards : []
        },
        securityData: {
            twoFactor: mfaVerified,
            recoveryMail: p.recovery_email || email,
            hasPinConfigured: hasPin,
            pinUpdatedAt: p.pin_updated_at || extra.pinUpdatedAt || null,
            sessionTimeoutMins: extra.sessionTimeoutMins ?? p.session_timeout_mins ?? 30
        },
        devicesData: {
            lastSignInAt: sessionState.get().user?.last_sign_in_at || null,
            trustedDevices: Array.isArray(p.trusted_devices) ? p.trusted_devices : []
        },
        prefsData: {
            hudPosition: extra.hudPosition || 'bottom-right',
            hudDuration: extra.hudDuration || 4000,
            theme: extra.theme || 'light',
            density: extra.density || 'standard',
            timezone: p.timezone || 'America/Caracas',
            preferred_currency: p.preferred_currency || 'VES_BCV',
            language: extra.language || p.language || 'es_VE'
        }
    };
}

export function bindProfileHeaderControls(ctx, { pills, payload, notify, onRefresh }) {
    const pillBtn = $id('btn-header-completeness');
    const prevBtn = $id('btn-header-pill-prev');
    const nextBtn = $id('btn-header-pill-next');
    let pillIdx = 0;

    const renderPill = () => {
        const p = pills[pillIdx];
        if (!pillBtn || !p) return;
        const cls = p.tone === 'success'
            ? 'bg-success-subtle text-success border-success-subtle'
            : 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
        $className(pillBtn, `badge ${cls} border rounded-pill px-2.5 py-1 x-small profile-header-carousel__pill d-inline-flex align-items-center gap-1`);
        $mount(pillBtn, `<i class="bi ${escapeHTML(p.icon)} flex-shrink-0" aria-hidden="true"></i><span>${escapeHTML(p.label)}</span>`);
    };

    if (pillBtn) $on(pillBtn, 'click', () => pills[pillIdx]?.targetView && ctx.setView(pills[pillIdx].targetView), { signal: ctx.signal });
    if (prevBtn && pills.length > 1) $on(prevBtn, 'click', () => { pillIdx = (pillIdx - 1 + pills.length) % pills.length; renderPill(); }, { signal: ctx.signal });
    if (nextBtn && pills.length > 1) $on(nextBtn, 'click', () => { pillIdx = (pillIdx + 1) % pills.length; renderPill(); }, { signal: ctx.signal });

    const copyAliasBtn = $id('btn-copy-alias');
    if (copyAliasBtn && payload?.username) {
        $on(copyAliasBtn, 'click', async () => {
            try {
                await navigator.clipboard.writeText(`@${payload.username}`);
                notify('success', `Alias @${payload.username} copiado.`, 2200);
            } catch {
                notify('info', `Tu alias es @${payload.username}`, 2500);
            }
        }, { signal: ctx.signal });
    }

    const shortcutsBtn = $id('btn-profile-shortcuts');
    if (shortcutsBtn) {
        $on(shortcutsBtn, 'click', () => notify('info', 'Atajos: Ctrl+S para guardar · Ctrl+1..8 para cambiar de vista · Esc para cerrar.', 4500), { signal: ctx.signal });
    }

    const refBtn = $id('btn-profile-refresh');
    if (refBtn) {
        $on(refBtn, 'click', () => {
            $mount(refBtn, '<span class="spinner-border spinner-border-sm"></span>');
            onRefresh?.();
        }, { signal: ctx.signal });
    }
}
