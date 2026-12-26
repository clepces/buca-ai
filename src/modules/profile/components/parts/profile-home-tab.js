/**
 * @fileoverview profile-home-tab - Vista inicial (get-started) en mosaico para Mi Cuenta.
 * @module modules/profile/components/parts/profile-home-tab
 */
import { escapeHTML } from '@/shared/utils/security.js';

const HOME_CARDS = [
    { id: 'general', icon: 'bi-person-vcard', title: 'Información personal', desc: 'Actualiza tu alias, nombre, documento y teléfono de contacto.' },
    { id: 'addresses', icon: 'bi-geo-alt', title: 'Domicilio', desc: 'Gestiona tu dirección residencial y datos para recibos personales.' },
    { id: 'worker', icon: 'bi-briefcase', title: 'Talento & Experiencia', desc: 'Define tu ocupación, años de experiencia, habilidades y fichas.' },
    { id: 'businesses', icon: 'bi-buildings', title: 'Mis Comercios', desc: 'Consulta los comercios vinculados y tu rol operativo en cada uno.' },
    { id: 'security', icon: 'bi-shield-lock', title: 'Inicio de sesión y seguridad', desc: 'Configura tu PIN operativo, verificación en 2 pasos (2FA) y clave.' },
    { id: 'devices', icon: 'bi-laptop', title: 'Sesiones & Equipos', desc: 'Administra tus navegadores activos y dispositivos confiables.' },
    { id: 'activity', icon: 'bi-clock-history', title: 'Actividad de cuenta', desc: 'Revisa los últimos inicios de sesión y eventos de seguridad.' },
    { id: 'personalization', icon: 'bi-palette', title: 'Preferencias y apariencia', desc: 'Ajusta el tema visual, densidad, avisos en pantalla e idioma.' },
    { id: 'billing', icon: 'bi-credit-card', title: 'Facturación y pagos', desc: 'Métodos de pago personales y suscripciones de la plataforma.', badge: 'En desarrollo' },
    { id: 'integrations', icon: 'bi-plug', title: 'Integraciones & Claves API', desc: 'Conecta servicios externos y administra accesos de programación.', disabled: true, badge: 'En desarrollo' }
];

export function ProfileHomeTab() {
    return `
        <div id="tab-profile-home" class="d-flex flex-column gap-3">
            <div class="row g-3">
                ${HOME_CARDS.map((c) => `
                    <div class="col-12 col-md-6 col-xl-4">
                        <button type="button"
                            class="w-100 h-100 text-start p-3 rounded-4 border bg-body d-flex flex-column gap-2 transition-all ${c.disabled ? 'profile-grayscale-block' : ''}"
                            ${c.disabled ? 'disabled aria-disabled="true"' : `data-nav-target="${escapeHTML(c.id)}"`}>
                            <div class="d-flex align-items-center justify-content-between w-100">
                                <span class="rounded-3 bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center" style="width:36px;height:36px;">
                                    <i class="bi ${escapeHTML(c.icon)} fs-5 flex-shrink-0" aria-hidden="true"></i>
                                </span>
                                ${c.badge
                                    ? `<span class="badge bg-secondary-subtle text-secondary border rounded-pill x-small">${escapeHTML(c.badge)}</span>`
                                    : '<i class="bi bi-arrow-right text-muted small" aria-hidden="true"></i>'}
                            </div>
                            <div class="fw-bold small text-main">${escapeHTML(c.title)}</div>
                            <div class="x-small text-muted">${escapeHTML(c.desc)}</div>
                        </button>
                    </div>
                `).join('')}
            </div>

            <div class="text-center pt-1">
                <button type="button" class="btn btn-sm btn-link text-decoration-none" data-nav-target="personalization">
                    Más opciones de cuenta
                </button>
            </div>
        </div>
    `;
}

export default ProfileHomeTab;
