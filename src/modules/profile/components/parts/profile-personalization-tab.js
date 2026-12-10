/**
 * @fileoverview profile-personalization-tab - Pestaña de Personalización UI/HUD del Perfil
 * @module modules/profile/components/parts/profile-personalization-tab
 */

const POSITIONS = [
    { id: 'top-left', label: 'Superior Izquierda', icon: 'bi-arrow-up-left-square' },
    { id: 'top-right', label: 'Superior Derecha', icon: 'bi-arrow-up-right-square' },
    { id: 'bottom-left', label: 'Inferior Izquierda', icon: 'bi-arrow-down-left-square' },
    { id: 'bottom-right', label: 'Inferior Derecha', icon: 'bi-arrow-down-right-square' }
];

export function ProfilePersonalizationTab(currentPosition = 'bottom-right') {
    return `
        <div class="p-3 p-md-4">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                    <h6 class="fw-bold mb-1 d-flex align-items-center gap-2">
                        <i class="bi bi-sliders text-primary"></i>
                        <span>Personalización de Notificaciones HUD</span>
                    </h6>
                    <p class="text-muted x-small mb-0">Elige en qué esquina de la pantalla aparecerán las alertas flotantes en vivo.</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3" id="btn-test-hud-toast">
                    <i class="bi bi-bell-fill me-1"></i> Probar Push Flotante
                </button>
            </div>

            <div class="row g-3" id="hud-position-grid">
                ${POSITIONS.map(pos => {
                    const active = pos.id === currentPosition;
                    return `
                        <div class="col-12 col-sm-6">
                            <button type="button"
                                class="w-100 text-start p-3 rounded-3 border transition-all d-flex align-items-center justify-content-between ${active ? 'border-primary bg-primary-subtle text-primary fw-bold' : 'bg-body-tertiary text-body'}"
                                data-hud-pos="${pos.id}">
                                <span class="d-flex align-items-center gap-2">
                                    <i class="bi ${pos.icon} fs-5"></i>
                                    <span class="small">${pos.label}</span>
                                </span>
                                <i class="bi ${active ? 'bi-check-circle-fill text-primary' : 'bi-circle text-muted'}"></i>
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

export default ProfilePersonalizationTab;
