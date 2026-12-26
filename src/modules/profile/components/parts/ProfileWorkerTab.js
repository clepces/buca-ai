/**
 * @fileoverview ProfileWorkerTab - Talento & Experiencia con sub-tabs a la izquierda y telemetría a la derecha.
 * @module modules/profile/components/parts/ProfileWorkerTab
 */
import { renderSubtabs } from '@/shared/ui/templates/ui-subtabs.js';
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderFichaCardHtml } from './worker/ficha-card.js';
import { renderWorkerOccupationPanel, renderWorkerSkillsPanel } from './worker/worker-skills-panel.js';

export { renderFichaCardHtml };

export const ProfileWorkerTab = (data = {}) => {
    const {
        jobTitle = '',
        yearsExperience = '',
        availStatus = 'available',
        bio = '',
        skillsList = [],
        experienceCards = []
    } = data;

    const formattedSkills = Array.isArray(skillsList)
        ? skillsList.map((item) => (typeof item === 'string'
            ? { name: item, icon: 'bi-check2-circle', pts: '0 Pts' }
            : { name: item.name || 'Habilidad Comercial', icon: item.icon || 'bi-stars', pts: item.pts || '0 Pts' }))
        : [];
    const expCards = Array.isArray(experienceCards) ? experienceCards : [];

    const fichasPanelHtml = renderSectionCard({
        icon: 'bi-journal-bookmark-fill',
        title: 'Fichas Laborales',
        description: 'Historial de empresas y comercios donde has prestado servicio.',
        headerActions: `
            <div class="d-flex align-items-center gap-1.5">
                <div class="ui-subtabs__list d-inline-flex gap-1" role="group" aria-label="Modo de vista">
                    <button type="button" id="btn-ficha-view-list" class="ui-subtabs__tab is-active py-1 px-2" title="Vista Lista" aria-label="Vista Lista"><i class="bi bi-list-ul" aria-hidden="true"></i></button>
                    <button type="button" id="btn-ficha-view-grid" class="ui-subtabs__tab py-1 px-2" title="Vista Mosaico" aria-label="Vista Mosaico"><i class="bi bi-grid" aria-hidden="true"></i></button>
                </div>
                ${renderButton({
                    id: 'btn-add-experience-card',
                    variant: 'outline',
                    size: 'xs',
                    pill: true,
                    iconLeft: 'bi-plus-lg',
                    label: 'Agregar Ficha',
                    className: 'fw-bold'
                })}
            </div>
        `,
        content: `
            <div class="buca-scroll-area buca-scroll-area--md d-flex flex-column gap-3" id="experience-cards-list">
                ${expCards.length > 0
                    ? expCards.map((card, idx) => renderFichaCardHtml(card, idx)).join('')
                    : `
                        <div class="p-4 text-center border rounded-4 bg-body-tertiary" id="ficha-empty-state">
                            <i class="bi bi-journal-x fs-2 text-muted mb-2 d-block" aria-hidden="true"></i>
                            <div class="fw-bold text-main small mb-1">Sin fichas laborales registradas</div>
                            <div class="text-muted profile-subtext-micro">Haz clic en "Agregar Ficha" para registrar experiencia previa.</div>
                        </div>
                    `
                }
            </div>

            <dialog id="ficha-edit-dialog" class="ui-ficha-dialog" aria-labelledby="ficha-dialog-title">
                <div class="p-3 p-md-4 d-flex flex-column gap-3">
                    <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                        <h6 id="ficha-dialog-title" class="fw-bold mb-0 text-main d-flex align-items-center gap-2">
                            <i class="bi bi-building-add text-primary" aria-hidden="true"></i>
                            <span>Nueva Ficha Laboral</span>
                        </h6>
                        <button type="button" id="btn-close-ficha-dialog" class="btn-close" aria-label="Cerrar"></button>
                    </div>
                    <div class="row g-3">
                        <div class="col-12">${renderField({ id: 'ficha-in-company', label: 'Comercio o Empresa', required: true, placeholder: 'Ej. Distribuidora Central', className: 'mb-0' })}</div>
                        <div class="col-12">${renderField({ id: 'ficha-in-role', label: 'Puesto o Cargo', placeholder: 'Ej. Cajero / Vendedor', className: 'mb-0' })}</div>
                        <div class="col-12 col-sm-6">${renderField({ id: 'ficha-in-schedule', label: 'Horario', placeholder: '08:00 - 17:00', className: 'mb-0' })}</div>
                        <div class="col-12 col-sm-6">${renderField({ id: 'ficha-in-days', label: 'Días', placeholder: 'Lun a Vie', className: 'mb-0' })}</div>
                    </div>
                    <div class="d-flex justify-content-end gap-2 pt-2 border-top">
                        ${renderButton({ id: 'btn-cancel-ficha', variant: 'ghost', size: 'sm', pill: true, label: 'Cancelar' })}
                        ${renderButton({ id: 'btn-save-inline-ficha', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-check2-circle', label: 'Guardar Ficha', className: 'fw-bold' })}
                    </div>
                </div>
            </dialog>

            <dialog id="ficha-delete-dialog" class="ui-ficha-dialog" aria-labelledby="ficha-delete-title">
                <div class="p-3 p-md-4 d-flex flex-column gap-3">
                    <div class="d-flex align-items-center justify-content-between pb-2 border-bottom">
                        <h6 id="ficha-delete-title" class="fw-bold mb-0 text-danger d-flex align-items-center gap-2">
                            <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
                            <span>Eliminar Ficha Laboral</span>
                        </h6>
                        <button type="button" id="btn-close-ficha-delete" class="btn-close" aria-label="Cerrar"></button>
                    </div>
                    <p class="small text-muted mb-0">
                        ¿Seguro que deseas eliminar la ficha de <strong id="ficha-delete-company" class="text-main">este comercio</strong>? Recuerda guardar los cambios del perfil para confirmar.
                    </p>
                    <div class="d-flex justify-content-end gap-2 pt-2 border-top">
                        ${renderButton({ id: 'btn-cancel-ficha-delete', variant: 'ghost', size: 'sm', pill: true, label: 'Cancelar' })}
                        ${renderButton({ id: 'btn-confirm-ficha-delete', variant: 'danger', size: 'sm', pill: true, iconLeft: 'bi-trash3', label: 'Eliminar', className: 'fw-bold' })}
                    </div>
                </div>
            </dialog>
        `
    });

    const certificationsHtml = renderSectionCard({
        icon: 'bi-patch-check',
        title: 'Certificaciones & Licencias',
        disabled: true,
        className: 'bg-surface shadow-xs',
        content: `
            <p class="x-small text-muted mb-3">Próximamente podrás adjuntar constancias de cursos, licencias sanitarias o certificados técnicos verificados.</p>
            ${renderButton({ variant: 'outline', size: 'sm', pill: true, iconLeft: 'bi-upload', label: 'Adjuntar Certificado', disabled: true })}
        `
    });

    const rightSidebarHtml = `
        <div class="d-flex flex-column gap-3">
            ${renderSectionCard({
                icon: 'bi-compass',
                title: 'Buenas Prácticas',
                content: '<p class="x-small text-muted mb-0">Mantén actualizada tu ocupación y habilidades reales para facilitar tu asignación en turnos y cajas de comercios.</p>'
            })}
            ${renderSectionCard({
                icon: 'bi-activity',
                title: 'Estado Operativo',
                description: 'Visible para comercios afiliados.',
                content: renderField({
                    id: 'worker-avail-status',
                    type: 'select',
                    customSelect: true,
                    value: availStatus,
                    className: 'mb-0',
                    options: [
                        { value: 'available', label: 'Disponible en Turno', iconLeft: 'bi-circle-fill text-success' },
                        { value: 'busy', label: 'Ocupado en Arqueo', iconLeft: 'bi-clock-fill text-warning' },
                        { value: 'on_leave', label: 'Guardia / Supervisión', iconLeft: 'bi-shield-check text-info' },
                        { value: 'offline', label: 'Fuera de Servicio', iconLeft: 'bi-dash-circle text-secondary' }
                    ]
                })
            })}
            <div id="worker-telemetry-slot" data-rep-score="${Number(data.repScore || 0)}" data-shifts-count="${Number(data.shiftsCount || 0)}" data-skills-count="${formattedSkills.length}"></div>
        </div>
    `;

    return `
        <div id="tab-profile-worker" class="d-flex flex-column gap-3">
            <form id="form-profile-worker" novalidate>
                <div class="row g-3 align-items-start">
                    <div class="col-12 col-xl-8">
                        ${renderSubtabs({
                            id: 'worker-subtabs',
                            tabs: [
                                { id: 'occupation', label: 'Ocupación', icon: 'bi-briefcase', html: renderWorkerOccupationPanel({ jobTitle, yearsExperience, bio }) },
                                { id: 'skills', label: 'Habilidades', icon: 'bi-award', cornerBadge: formattedSkills.length ? { text: String(formattedSkills.length), tone: 'primary' } : null, html: renderWorkerSkillsPanel({ formattedSkills }) },
                                { id: 'fichas', label: 'Fichas Laborales', icon: 'bi-journal-bookmark', cornerBadge: expCards.length ? { text: String(expCards.length), tone: 'primary' } : null, html: fichasPanelHtml },
                                { id: 'certifications', label: 'Certificaciones', icon: 'bi-patch-check', cornerBadge: { text: 'Pronto', tone: 'neutral' }, html: certificationsHtml }
                            ]
                        })}
                    </div>
                    <div class="col-12 col-xl-4">
                        ${rightSidebarHtml}
                    </div>
                </div>
            </form>
        </div>
    `;
};

export default ProfileWorkerTab;
