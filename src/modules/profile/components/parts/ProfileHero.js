/**
 * ProfileHero - Cabecera compacta de identidad sin avatar duplicado ni jerga técnica.
 * @module modules/profile/components/parts/ProfileHero
 */
import { escapeHTML } from '@/shared/utils/security.js';

const ROLE_LABELS = {
    SUPER_ADMIN: 'Administrador Principal',
    ADMIN: 'Administrador',
    USER: 'Usuario'
};

export const ProfileHero = (data = {}) => {
    const { fullName, platformRole, username, email, uid, createdAt } = data;
    const shortUid = uid ? (uid.length > 12 ? `${uid.substring(0, 10)}...` : uid) : '-';
    const roleLabel = ROLE_LABELS[String(platformRole || 'USER').toUpperCase()] || 'Usuario';

    return `
        <div class="profile-hero-banner rounded-4 shadow-xs position-relative overflow-hidden">
            <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                <div class="flex-grow-1 min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-2 mb-1.5">
                        <h4 class="fw-bold mb-0 text-main text-truncate profile-hero-title">${escapeHTML(fullName || 'Usuario')}</h4>
                        <span class="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold px-2.5 py-0.5 rounded-pill profile-badge-micro d-inline-flex align-items-center gap-1">
                            <i class="bi bi-person-badge flex-shrink-0" aria-hidden="true"></i>
                            <span>${escapeHTML(roleLabel)}</span>
                        </span>
                    </div>

                    <div class="d-flex flex-wrap align-items-center gap-1.5">
                        ${username ? `
                            <span class="badge bg-body-tertiary text-primary border font-monospace px-2 py-0.5 profile-badge-sm d-inline-flex align-items-center gap-1">
                                <i class="bi bi-at flex-shrink-0" aria-hidden="true"></i>
                                <span>${escapeHTML(username)}</span>
                            </span>
                        ` : ''}

                        ${email ? `
                            <span class="badge bg-body-tertiary text-main border fw-medium px-2 py-0.5 profile-badge-sm d-inline-flex align-items-center gap-1 min-w-0">
                                <i class="bi bi-envelope-fill text-muted flex-shrink-0" aria-hidden="true"></i>
                                <span class="text-truncate">${escapeHTML(email)}</span>
                            </span>
                        ` : ''}

                        <span class="badge bg-body-tertiary text-secondary border font-monospace px-2 py-0.5 profile-badge-sm d-inline-flex align-items-center gap-1" title="Identificador de cuenta: ${escapeHTML(uid || '')}">
                            <i class="bi bi-fingerprint text-primary flex-shrink-0" aria-hidden="true"></i>
                            <span>ID: ${escapeHTML(shortUid)}</span>
                        </span>

                        <span class="badge bg-body-tertiary text-muted border px-2 py-0.5 profile-badge-sm d-inline-flex align-items-center gap-1">
                            <i class="bi bi-calendar3 text-primary flex-shrink-0" aria-hidden="true"></i>
                            <span>Alta: ${escapeHTML(createdAt || '-')}</span>
                        </span>
                    </div>
                </div>

                <div class="flex-shrink-0 profile-status-widget">
                    <div class="p-2 px-3 rounded-3 bg-body-tertiary border shadow-xs">
                        <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                            <span class="fw-bold text-main profile-badge-sm">Estado de Cuenta</span>
                            <span class="badge bg-success text-white fw-bold rounded-pill profile-badge-micro">ACTIVA</span>
                        </div>
                        <div class="text-muted text-truncate profile-badge-micro d-flex align-items-center gap-1">
                            <i class="bi bi-check-circle-fill text-success flex-shrink-0" aria-hidden="true"></i>
                            <span>Cuenta verificada</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
};

export default ProfileHero;
