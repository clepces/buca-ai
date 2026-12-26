/**
 * @fileoverview profile-activity-tab - Historial personal de eventos y seguridad (public.activity_log).
 * @module modules/profile/components/parts/profile-activity-tab
 */
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

export function ProfileActivityTab() {
    const actionsHtml = `
        <div class="d-flex flex-wrap align-items-center gap-2">
            <div class="ui-subtabs__list d-inline-flex gap-1" role="group" aria-label="Filtrar actividad">
                <button type="button" class="ui-subtabs__tab is-active" data-activity-filter="all">Todos</button>
                <button type="button" class="ui-subtabs__tab" data-activity-filter="security">Seguridad</button>
            </div>
            ${renderButton({ id: 'btn-refresh-audit', variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-arrow-clockwise', label: 'Actualizar' })}
        </div>
    `;

    return `
        <div id="tab-profile-activity" class="d-flex flex-column gap-3">
            ${renderSectionCard({
                icon: 'bi-clock-history',
                title: 'Actividad Reciente de Cuenta',
                description: 'Registro personal de inicios de sesión y cambios de seguridad.',
                headerActions: actionsHtml,
                content: `
                    <div class="border rounded-3 overflow-hidden bg-body-tertiary">
                        <div class="table-responsive">
                            <table class="table table-hover align-middle mb-0 profile-table">
                                <thead>
                                    <tr>
                                        <th class="fw-bold text-muted x-small text-uppercase px-3 py-2">Evento</th>
                                        <th class="fw-bold text-muted x-small text-uppercase px-3 py-2">Categoría</th>
                                        <th class="fw-bold text-muted x-small text-uppercase text-end px-3 py-2">Fecha &amp; Hora</th>
                                    </tr>
                                </thead>
                                <tbody id="security-audit-table-body">
                                    <tr>
                                        <td colspan="3" class="text-center text-muted small py-4">Cargando historial de actividad...</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2 border-top">
                        <span class="text-muted x-small font-monospace" id="audit-page-info">—</span>
                        <div class="d-flex align-items-center gap-1.5">
                            ${renderButton({ id: 'btn-audit-prev', variant: 'outline', size: 'xs', pill: true, iconLeft: 'bi-chevron-left', label: 'Anterior', disabled: true })}
                            ${renderButton({ id: 'btn-audit-next', variant: 'outline', size: 'xs', pill: true, iconRight: 'bi-chevron-right', label: 'Siguiente', disabled: true })}
                        </div>
                    </div>
                `
            })}
        </div>
    `;
}

export default ProfileActivityTab;
