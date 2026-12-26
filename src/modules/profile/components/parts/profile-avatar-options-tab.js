/**
 * @fileoverview profile-avatar-options-tab - Vista de opciones de foto/perfil en desarrollo.
 * @module modules/profile/components/parts/profile-avatar-options-tab
 */
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

export function ProfileAvatarOptionsTab() {
    return `
        <div id="tab-profile-avatar-options" class="d-flex flex-column gap-3">
            ${renderSectionCard({
                icon: 'bi-person-circle',
                title: 'Foto de Perfil',
                description: 'Personaliza tu imagen visible en el menú lateral y comercios.',
                disabled: true,
                content: `
                    <div class="profile-cover-preview p-4 text-center d-flex flex-column align-items-center gap-2">
                        <div class="rounded-circle bg-secondary-subtle text-secondary d-inline-flex align-items-center justify-content-center border" style="width:72px;height:72px;">
                            <i class="bi bi-image fs-3" aria-hidden="true"></i>
                        </div>
                        <div class="fw-bold small text-main">Haz clic o arrastra tu imagen</div>
                        <div class="x-small text-muted">SVG, PNG o JPG (máx. 800×400 px)</div>
                        <div class="mt-1">
                            ${renderButton({ variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-upload', label: 'Seleccionar imagen', disabled: true })}
                        </div>
                    </div>
                `
            })}
        </div>
    `;
}

export default ProfileAvatarOptionsTab;
