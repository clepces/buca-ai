/**
 * @fileoverview profile-personalization-tab - Preferencias HUD, Regionalización, Apariencia, Integraciones y Cuenta.
 * @module modules/profile/components/parts/profile-personalization-tab
 */
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';

const POSITIONS = [
    { id: 'top-left', label: 'Superior Izquierda', icon: 'bi-arrow-up-left-square' },
    { id: 'top-right', label: 'Superior Derecha', icon: 'bi-arrow-up-right-square' },
    { id: 'bottom-left', label: 'Inferior Izquierda', icon: 'bi-arrow-down-left-square' },
    { id: 'bottom-right', label: 'Inferior Derecha', icon: 'bi-arrow-down-right-square' }
];

export function ProfilePersonalizationTab(prefs = {}) {
    const currentPosition = typeof prefs === 'string' ? prefs : (prefs.hudPosition || 'bottom-right');
    const hudDuration = String(prefs?.hudDuration ?? 4000);
    const theme = prefs?.theme || 'light';
    const density = prefs?.density || 'standard';
    const timezone = prefs?.timezone || 'America/Caracas';
    const currency = prefs?.preferred_currency || 'VES_BCV';
    const language = prefs?.language || 'es_VE';

    const testBtn = renderButton({
        id: 'btn-test-hud-toast',
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-bell-fill',
        label: 'Probar aviso'
    });

    const hudContent = `
        <div class="d-flex flex-column gap-3">
            <div class="row g-2" id="hud-position-grid">
                ${POSITIONS.map((pos) => {
                    const active = pos.id === currentPosition;
                    return `
                        <div class="col-12 col-sm-6">
                            <button type="button"
                                class="w-100 text-start p-2.5 rounded-3 border transition-all d-flex align-items-center justify-content-between ${active ? 'border-primary bg-primary-subtle text-primary fw-bold' : 'bg-body-tertiary text-body'}"
                                data-hud-pos="${pos.id}">
                                <span class="d-flex align-items-center gap-2 min-w-0">
                                    <i class="bi ${pos.icon} fs-6 flex-shrink-0" aria-hidden="true"></i>
                                    <span class="x-small text-truncate">${pos.label}</span>
                                </span>
                                <i class="bi ${active ? 'bi-check-circle-fill text-primary' : 'bi-circle text-muted'} flex-shrink-0" aria-hidden="true"></i>
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>

            ${renderField({
                id: 'pref-hud-duration',
                type: 'select',
                customSelect: true,
                label: 'Duración visible',
                value: hudDuration,
                className: 'mb-0',
                options: [
                    { value: '2500', label: 'Rápida (2.5 segundos)', iconLeft: 'bi-lightning-charge' },
                    { value: '4000', label: 'Estándar (4 segundos)', iconLeft: 'bi-clock' },
                    { value: '6000', label: 'Extendida (6 segundos)', iconLeft: 'bi-hourglass-split' }
                ]
            })}

            <div class="p-2.5 rounded-3 border bg-body-tertiary profile-grayscale-block" aria-disabled="true">
                <div class="d-flex align-items-center justify-content-between mb-1">
                    <span class="x-small fw-bold text-main">Sonido y filtros por categoría</span>
                    <span class="badge bg-secondary-subtle text-secondary border rounded-pill x-small">En desarrollo</span>
                </div>
                ${renderField({
                    id: 'pref-hud-sound',
                    type: 'switch',
                    label: 'Reproducir sonido en alertas críticas',
                    disabled: true,
                    className: 'mb-0'
                })}
            </div>
        </div>
    `;

    const regionalContent = `
        <div class="d-flex flex-column gap-3">
            ${renderField({
                id: 'pref-timezone',
                type: 'select',
                customSelect: true,
                label: 'Zona Horaria',
                value: timezone,
                className: 'mb-0',
                options: [
                    { value: 'America/Caracas', label: 'Caracas (UTC-04:00)', iconLeft: 'bi-geo-alt' },
                    { value: 'America/Bogota', label: 'Bogotá / Lima (UTC-05:00)', iconLeft: 'bi-geo-alt' },
                    { value: 'America/New_York', label: 'Nueva York (UTC-05:00)', iconLeft: 'bi-geo-alt' },
                    { value: 'Europe/Madrid', label: 'Madrid (UTC+01:00)', iconLeft: 'bi-geo-alt' }
                ]
            })}
            ${renderField({
                id: 'pref-currency',
                type: 'select',
                customSelect: true,
                label: 'Moneda Visual de Referencia',
                value: currency,
                className: 'mb-0',
                options: [
                    { value: 'VES_BCV', label: 'Bolívares (Tasa Oficial BCV)', iconLeft: 'bi-currency-exchange' },
                    { value: 'USD', label: 'Dólares (USD)', iconLeft: 'bi-currency-dollar' },
                    { value: 'USDT', label: 'USDT (Referencia Digital)', iconLeft: 'bi-coin' }
                ]
            })}
            ${renderField({
                id: 'pref-language',
                type: 'select',
                customSelect: true,
                label: 'Idioma de Interfaz',
                value: language,
                className: 'mb-0',
                options: [
                    { value: 'es_VE', label: 'Español (Latinoamérica)', iconLeft: 'bi-translate' },
                    { value: 'en_US', label: 'English (United States)', iconLeft: 'bi-translate' }
                ]
            })}
            <div>
                ${renderButton({
                    id: 'btn-save-regional',
                    variant: 'primary',
                    size: 'sm',
                    pill: true,
                    iconLeft: 'bi-check2-circle',
                    label: 'Guardar regionalización'
                })}
            </div>
        </div>
    `;

    const appearanceContent = `
        <div class="d-flex flex-column gap-3">
            <div class="alert alert-info border-0 bg-info-subtle text-main p-2.5 rounded-3 mb-0 x-small d-flex align-items-start gap-2">
                <i class="bi bi-laptop text-info flex-shrink-0 mt-0.5" aria-hidden="true"></i>
                <div>Los ajustes visuales se guardan solo en este dispositivo.</div>
            </div>
            ${renderField({
                id: 'pref-theme',
                type: 'select',
                customSelect: true,
                label: 'Tema Visual',
                value: theme,
                className: 'mb-0',
                options: [
                    { value: 'light', label: 'Claro', iconLeft: 'bi-sun' },
                    { value: 'dark', label: 'Oscuro', iconLeft: 'bi-moon-stars' },
                    { value: 'system', label: 'Automático (Sistema)', iconLeft: 'bi-circle-half' }
                ]
            })}
            ${renderField({
                id: 'pref-density',
                type: 'select',
                customSelect: true,
                label: 'Densidad de Interfaz',
                value: density,
                className: 'mb-0',
                options: [
                    { value: 'compact', label: 'Compacta', iconLeft: 'bi-arrows-collapse' },
                    { value: 'standard', label: 'Estándar (Recomendada)', iconLeft: 'bi-layout-wtf' },
                    { value: 'comfortable', label: 'Confortable', iconLeft: 'bi-arrows-expand' }
                ]
            })}
        </div>
    `;

    const shortcutsApiContent = `
        <div class="d-flex flex-column gap-2.5">
            <div class="ui-shortcut-row">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <i class="bi bi-cloud-arrow-up text-primary flex-shrink-0" aria-hidden="true"></i>
                    <span class="x-small fw-semibold text-main text-truncate">Guardar cambios activos</span>
                </div>
                <span class="d-inline-flex align-items-center gap-1 flex-shrink-0"><kbd>Ctrl</kbd><span class="text-muted x-small">+</span><kbd>S</kbd></span>
            </div>
            <div class="ui-shortcut-row">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <i class="bi bi-layout-sidebar text-primary flex-shrink-0" aria-hidden="true"></i>
                    <span class="x-small fw-semibold text-main text-truncate">Cambiar entre secciones</span>
                </div>
                <span class="d-inline-flex align-items-center gap-1 flex-shrink-0"><kbd>Ctrl</kbd><span class="text-muted x-small">+</span><kbd>1..8</kbd></span>
            </div>
            <div class="ui-shortcut-row">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <i class="bi bi-x-circle text-muted flex-shrink-0" aria-hidden="true"></i>
                    <span class="x-small fw-semibold text-main text-truncate">Cerrar ventana de cuenta</span>
                </div>
                <span class="d-inline-flex align-items-center gap-1 flex-shrink-0"><kbd>Esc</kbd></span>
            </div>

            <div class="ui-shortcut-row">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <i class="bi bi-search text-primary flex-shrink-0" aria-hidden="true"></i>
                    <span class="x-small fw-semibold text-main text-truncate">Abrir buscador rápido global</span>
                </div>
                <span class="d-inline-flex align-items-center gap-1 flex-shrink-0"><kbd>Ctrl</kbd><span class="text-muted x-small">+</span><kbd>K</kbd></span>
            </div>
        </div>
    `;

    const deleteAccountContent = `
        <div class="d-flex flex-column gap-3">
            <div class="alert alert-danger border-0 bg-danger-subtle text-danger-emphasis p-2.5 rounded-3 mb-0 x-small d-flex align-items-start gap-2">
                <i class="bi bi-shield-exclamation flex-shrink-0 mt-0.5" aria-hidden="true"></i>
                <div>Por cumplimiento legal y auditoría comercial, los registros fiscales y movimientos vinculados a comercios se conservan bajo resguardo encriptado aunque desactives tu acceso.</div>
            </div>
            ${renderField({
                id: 'priv-confirm-delete',
                type: 'checkbox',
                label: 'Entiendo que el cierre de cuenta requiere verificación de seguridad y conservación legal de registros.',
                disabled: true,
                className: 'mb-0'
            })}
            <div class="d-flex flex-wrap justify-content-end gap-2">
                ${renderButton({ variant: 'outline', size: 'sm', pill: true, label: 'Desactivar en su lugar', disabled: true })}
                ${renderButton({ variant: 'danger', size: 'sm', pill: true, iconLeft: 'bi-person-x', label: 'Eliminar cuenta', disabled: true })}
            </div>
        </div>
    `;

    return `
        <div id="tab-profile-personalization" class="d-flex flex-column gap-3">
            <div class="row g-3">
                <div class="col-12 col-lg-6">
                    ${renderSectionCard({
                        icon: 'bi-bell-fill',
                        title: 'Notificaciones en Pantalla',
                        description: 'Posición y duración de los avisos flotantes.',
                        headerActions: testBtn,
                        className: 'h-100',
                        content: hudContent
                    })}
                </div>
                <div class="col-12 col-lg-6">
                    ${renderSectionCard({
                        icon: 'bi-globe-americas',
                        title: 'Regionalización',
                        description: 'Zona horaria, moneda de referencia e idioma.',
                        className: 'h-100',
                        content: regionalContent
                    })}
                </div>
                <div class="col-12 col-lg-6">
                    ${renderSectionCard({
                        icon: 'bi-palette-fill',
                        title: 'Apariencia & Densidad',
                        description: 'Personaliza el contraste y espaciado en este equipo.',
                        className: 'h-100',
                        content: appearanceContent
                    })}
                </div>
                <div class="col-12 col-lg-6">
                    ${renderSectionCard({
                        icon: 'bi-keyboard',
                        title: 'Atajos de Teclado',
                        description: 'Navegación rápida dentro de tu cuenta y espacio de trabajo.',
                        className: 'h-100',
                        content: shortcutsApiContent
                    })}
                </div>
                <div class="col-12">
                    ${renderSectionCard({
                        icon: 'bi-exclamation-octagon',
                        title: 'Eliminar o Desactivar Cuenta',
                        description: 'Gestión segura bajo cumplimiento legal y auditoría.',
                        disabled: true,
                        content: deleteAccountContent
                    })}
                </div>
            </div>
        </div>
    `;
}

export default ProfilePersonalizationTab;
