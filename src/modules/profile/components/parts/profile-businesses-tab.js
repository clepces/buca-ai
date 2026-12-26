/**
 * @fileoverview profile-businesses-tab - Lista de solo lectura de comercios vinculados y rol asignado.
 * @module modules/profile/components/parts/profile-businesses-tab
 */
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';

export function ProfileBusinessesTab() {
    return `
        <div id="tab-profile-businesses" class="d-flex flex-column gap-3">
            ${renderSectionCard({
                icon: 'bi-buildings',
                title: 'Unidades Asignadas',
                description: 'Permisos y rol asignado en cada comercio.',
                badge: { text: 'Solo lectura', tone: 'neutral' },
                content: `
                    <div class="alert alert-info border-0 bg-info-subtle text-main p-2.5 rounded-3 mb-3 x-small d-flex align-items-start gap-2">
                        <i class="bi bi-shield-lock-fill text-info flex-shrink-0 mt-0.5" aria-hidden="true"></i>
                        <div>Los permisos operativos se asignan desde el panel de personal de cada comercio.</div>
                    </div>
                    <div id="profile-businesses-list" class="d-flex flex-column gap-2">
                        <div class="text-center text-muted small py-4">Cargando comercios vinculados...</div>
                    </div>
                `
            })}
        </div>
    `;
}

export default ProfileBusinessesTab;
