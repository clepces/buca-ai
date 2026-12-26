/**
 * @fileoverview worker-skills-panel - Paneles separados de Ocupación/Bio y Habilidades Prácticas.
 * @module modules/profile/components/parts/worker/worker-skills-panel
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

export function renderWorkerOccupationPanel({ jobTitle = '', yearsExperience = '', bio = '' }) {
    return renderSectionCard({
        icon: 'bi-briefcase',
        title: 'Ocupación & Presentación',
        description: 'Define tu especialidad, años de experiencia y reseña profesional.',
        badge: { text: 'Perfil Personal', tone: 'primary' },
        content: `
            <div class="d-flex flex-column gap-3">
                <div class="row g-3">
                    <div class="col-12 col-md-8">
                        ${renderField({
                            id: 'worker-job-title',
                            label: 'Ocupación o Especialidad',
                            icon: 'bi-briefcase',
                            value: jobTitle,
                            required: true,
                            placeholder: 'Ej. Cajero, Vendedor, Administrador',
                            hint: 'Labor principal visible en comercios.',
                            className: 'mb-0'
                        })}
                    </div>
                    <div class="col-12 col-md-4">
                        ${renderField({
                            id: 'worker-years-exp',
                            type: 'number',
                            label: 'Años de Experiencia',
                            icon: 'bi-clock-history',
                            value: String(yearsExperience ?? ''),
                            placeholder: 'Ej. 3',
                            hint: 'Opcional (0 a 80).',
                            className: 'mb-0',
                            attrs: { min: '0', max: '80', step: '1' }
                        })}
                    </div>
                </div>
                ${renderField({
                    id: 'worker-bio',
                    type: 'textarea',
                    label: 'Presentación Personal / Biografía',
                    value: bio,
                    rows: 3,
                    placeholder: 'Resume tu experiencia y fortalezas laborales...',
                    className: 'mb-0'
                })}
            </div>
        `
    });
}

export function renderWorkerSkillsPanel({ formattedSkills = [] }) {
    return renderSectionCard({
        icon: 'bi-award-fill',
        title: 'Habilidades Prácticas',
        description: 'Competencias laborales visibles para los comercios donde colaboras.',
        content: `
            <div class="d-flex flex-column gap-3">
                <div class="input-group input-group-sm">
                    <input type="text" id="input-new-skill" class="form-control glass-input" maxlength="50" placeholder="Ej. Arqueo de Caja">
                    ${renderButton({ id: 'btn-add-skill', variant: 'outline', size: 'sm', iconLeft: 'bi-plus-lg', label: 'Agregar', className: 'fw-bold' })}
                </div>

                <div class="buca-scroll-area buca-scroll-area--md" id="skills-list-container">
                    <div class="row g-2" id="skills-cards-row">
                        ${formattedSkills.length > 0
                            ? formattedSkills.map((sk, idx) => `
                                <div class="col-12 col-sm-6 skill-card-wrapper" data-skill-index="${idx}">
                                    <div class="p-2.5 rounded-3 skill-card-item d-flex align-items-center justify-content-between gap-2 shadow-xs">
                                        <div class="d-flex align-items-center gap-2 min-w-0">
                                            <i class="bi ${escapeHTML(sk.icon)} text-primary fs-6 flex-shrink-0" aria-hidden="true"></i>
                                            <span class="fw-semibold small text-main text-truncate skill-name-label">${escapeHTML(sk.name)}</span>
                                        </div>
                                        <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
                                            <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle font-monospace profile-badge-micro skill-pts-badge">${escapeHTML(sk.pts)}</span>
                                            <button type="button" class="btn btn-sm text-danger p-0 border-0 btn-delete-skill" title="Quitar habilidad" aria-label="Quitar habilidad">
                                                <i class="bi bi-x-circle-fill fs-6" aria-hidden="true"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            `).join('')
                            : `
                                <div class="col-12">
                                    <div class="p-3 text-center border rounded-3 bg-body-tertiary">
                                        <i class="bi bi-award text-muted fs-3 d-block mb-1" aria-hidden="true"></i>
                                        <span class="small fw-semibold text-main d-block">Sin habilidades registradas</span>
                                        <span class="profile-subtext-micro text-muted">Escribe una competencia arriba y pulsa "Agregar".</span>
                                    </div>
                                </div>
                            `
                        }
                    </div>
                </div>
            </div>
        `
    });
}
