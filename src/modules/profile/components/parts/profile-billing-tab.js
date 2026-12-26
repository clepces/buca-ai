/**
 * @fileoverview profile-billing-tab - Vista de Facturación y Pagos (En desarrollo).
 * @module modules/profile/components/parts/profile-billing-tab
 */
import { renderModalEmptyState } from '@/shared/ui/templates/modals/modal-empty-state.js';

export function ProfileBillingTab() {
    return `
        <div id="tab-profile-billing" class="d-flex flex-column gap-3">
            <div class="profile-grayscale-block" aria-disabled="true">
                ${renderModalEmptyState({
                    icon: 'bi-credit-card',
                    title: 'Módulo de Facturación en desarrollo',
                    description: 'Próximamente podrás administrar métodos de pago personales, historial de recibos y planes activos desde aquí.'
                })}
            </div>
        </div>
    `;
}

export default ProfileBillingTab;
