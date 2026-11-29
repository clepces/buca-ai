/**
 * @fileoverview ProfileWorkerController - Lógica interactiva para Talento & Ficha con AbortSignal limpio
 * @module modules/profile/logic/profile-worker-controller
 */
import userService from '@/modules/auth/services/UserService.js';
import { eventBus } from '@/core/eventBus/index.js';
import { $id, $, $$, $on, $val, $hide, $addClass, $text, $mount, $className, setButtonLoading } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { renderFichaCardHtml } from '../components/parts/worker/ficha-card.js';

const STATUS_BADGE_MAP = {
    available: { cls: 'badge bg-success-subtle text-success border border-success-subtle profile-badge-micro', label: 'En Línea' },
    busy: { cls: 'badge bg-warning-subtle text-warning-emphasis border border-warning-subtle profile-badge-micro', label: 'En Arqueo' },
    on_leave: { cls: 'badge bg-info-subtle text-info-emphasis border border-info-subtle profile-badge-micro', label: 'Guardia' },
    offline: { cls: 'badge bg-secondary-subtle text-secondary border profile-badge-micro', label: 'Offline' }
};

export const ProfileWorkerController = {
    bind(ctx = {}) {
        const { signal, notify, markDirty, clearDirty } = ctx;
        this._ctx = ctx;
        this._bindStatusSelect(signal, markDirty);
        this._bindSkills(signal, markDirty, notify);
        this._bindFichas(signal, markDirty, notify);
        this._bindForm(signal, notify, clearDirty);
    },

    _bindStatusSelect(signal, markDirty) {
        const selectEl = $id('worker-avail-status');
        const pillEl = $id('status-badge-pill');
        if (!selectEl) return;

        $on(selectEl, 'change', () => {
            const st = STATUS_BADGE_MAP[selectEl.value] || STATUS_BADGE_MAP.available;
            if (pillEl) {
                $className(pillEl, st.cls);
                $text(pillEl, st.label);
            }
            markDirty?.('worker');
        }, { signal });
    },

    _bindSkills(signal, markDirty, notify) {
        const btnAddSkill = $id('btn-add-skill');
        const inputSkill = $id('input-new-skill');
        const skillsRow = $id('skills-cards-row');
        if (!btnAddSkill || !skillsRow) return;

        const addSkill = () => {
            const raw = inputSkill?.value?.trim() || '';
            if (!raw) {
                notify?.('warning', 'Escribe el nombre de la habilidad antes de agregar.', 2500);
                inputSkill?.focus();
                return;
            }
            const emptyState = $('.col-12:not(.skill-card-wrapper)', skillsRow);
            if (emptyState) emptyState.remove();

            const safeName = escapeHTML(raw);
            const itemHtml = `
                <div class="col-12 col-sm-6 skill-card-wrapper">
                    <div class="p-2.5 rounded-3 skill-card-item d-flex align-items-center justify-content-between gap-2 shadow-xs">
                        <div class="d-flex align-items-center gap-2 min-w-0">
                            <i class="bi bi-patch-check-fill text-primary fs-6 flex-shrink-0"></i>
                            <span class="fw-semibold small text-main text-truncate skill-name-label">${safeName}</span>
                        </div>
                        <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
                            <span class="badge bg-secondary-subtle text-secondary border font-monospace profile-badge-micro skill-pts-badge">Personal</span>
                            <button type="button" class="btn btn-sm text-danger p-0 border-0 btn-delete-skill" title="Quitar habilidad">
                                <i class="bi bi-x-circle-fill fs-6"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
            skillsRow.insertAdjacentHTML('beforeend', itemHtml);
            if (inputSkill) inputSkill.value = '';
            markDirty?.('worker');
        };

        const syncSkillsCounter = () => {
            const count = $$('.skill-card-item', skillsRow).length;
            const countEl = $id('worker-comp-count');
            const badgeEl = $id('worker-comp-badge');
            if (countEl) $text(countEl, count > 0 ? `${count} hab.` : '—');
            if (badgeEl) {
                $mount(badgeEl, count > 0
                    ? '<span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill profile-badge-micro"><i class="bi bi-award me-1"></i>Perfil Activo</span>'
                    : '<span class="badge bg-secondary-subtle text-secondary border rounded-pill profile-badge-micro"><i class="bi bi-plus-circle me-1"></i>Agrega habilidades</span>'
                );
            }
        };

        $on(btnAddSkill, 'click', () => { addSkill(); syncSkillsCounter(); }, { signal });
        if (inputSkill) {
            $on(inputSkill, 'keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                    syncSkillsCounter();
                }
            }, { signal });
        }

        $on(skillsRow, 'click', (e) => {
            const removeBtn = e.target.closest('.btn-delete-skill, .btn-remove-skill');
            if (!removeBtn) return;
            const col = removeBtn.closest('.skill-card-wrapper, .skill-card-col');
            if (col) {
                col.remove();
                if ($$('.skill-card-item', skillsRow).length === 0) {
                    $mount(skillsRow, '<div class="col-12"><div class="p-3 text-center border rounded-3 bg-body-tertiary"><i class="bi bi-award text-muted fs-3 d-block mb-1"></i><span class="small fw-semibold text-main d-block">Sin habilidades registradas</span><span class="profile-subtext-micro text-muted">Aún no has agregado competencias laborales. Escribe una arriba y pulsa "Agregar".</span></div></div>');
                }
                syncSkillsCounter();
                markDirty?.('worker');
            }
        }, { signal });
    },

    _bindFichas(signal, markDirty, notify) {
        const cardsList = $id('experience-cards-list');
        const btnAddCard = $id('btn-add-experience-card');
        const inlineForm = $id('ficha-inline-form');
        const btnCancel = $id('btn-cancel-ficha');
        const btnSaveInline = $id('btn-save-inline-ficha');

        let editingCardEl = null;

        const resetInlineForm = () => {
            editingCardEl = null;
            ['ficha-in-company', 'ficha-in-role', 'ficha-in-schedule', 'ficha-in-days'].forEach((id) => {
                const el = $id(id);
                if (el) el.value = '';
            });
            $hide(inlineForm);
        };

        if (btnAddCard && inlineForm) {
            $on(btnAddCard, 'click', () => {
                editingCardEl = null;
                inlineForm.classList.toggle('d-none');
                $id('ficha-in-company')?.focus();
            }, { signal });
        }

        if (btnCancel && inlineForm) {
            $on(btnCancel, 'click', resetInlineForm, { signal });
        }

        if (btnSaveInline && inlineForm && cardsList) {
            $on(btnSaveInline, 'click', () => {
                const company = $val('ficha-in-company').trim();
                if (!company) {
                    notify?.('warning', 'El nombre del comercio o empresa es obligatorio.', 2500);
                    $id('ficha-in-company')?.focus();
                    return;
                }
                const role = $val('ficha-in-role').trim() || 'Operador Comercial ERP';
                const schedule = $val('ficha-in-schedule').trim() || '08:00 AM - 05:00 PM';
                const days = $val('ficha-in-days').trim() || 'Lunes a Viernes';

                const cardData = {
                    id: editingCardEl?.getAttribute('data-card-id') || `exp_${Date.now()}`,
                    company_name: company,
                    job_role: role,
                    date_range: 'Actual',
                    branch_location: 'Sede Principal',
                    schedule_label: `${schedule} (${days})`,
                    is_verified: false,
                    shifts: [{ name: 'Turno', time: schedule, days, theme: 'primary' }]
                };

                const emptyNotice = $id('ficha-empty-state');
                if (emptyNotice) emptyNotice.remove();
                const html = renderFichaCardHtml(cardData, Date.now());
                if (editingCardEl) editingCardEl.outerHTML = html;
                else cardsList.insertAdjacentHTML('afterbegin', html);
                resetInlineForm();
                markDirty?.('worker');
            }, { signal });
        }
        if (cardsList) {
            $on(cardsList, 'click', (e) => {
                const editBtn = e.target.closest('.btn-edit-experience-card');
                if (editBtn && inlineForm) {
                    const card = editBtn.closest('.experience-card-item');
                    if (!card) return;
                    try {
                        const parsed = JSON.parse(card.getAttribute('data-ficha-json') || '{}');
                        editingCardEl = card;
                        const setVal = (id, val) => { const el = $id(id); if (el) el.value = val || ''; };
                        setVal('ficha-in-company', parsed.company_name);
                        setVal('ficha-in-role', Array.isArray(parsed.roles) ? parsed.roles.join(', ') : parsed.job_role);
                        setVal('ficha-in-schedule', parsed.shifts?.[0]?.time);
                        setVal('ficha-in-days', parsed.shifts?.[0]?.days);
                        inlineForm.classList.remove('d-none');
                        $id('ficha-in-company')?.focus();
                    } catch { /* absorb invalid json */ }
                    return;
                }
                const deleteBtn = e.target.closest('.btn-delete-experience-card');
                if (deleteBtn) {
                    const card = deleteBtn.closest('.experience-card-item');
                    if (card) {
                        card.remove();
                        if ($$('.experience-card-item', cardsList).length === 0) {
                            $mount(cardsList, '<div class="p-4 text-center border rounded-4 bg-body-tertiary" id="ficha-empty-state"><i class="bi bi-journal-x fs-2 text-muted mb-2 d-block"></i><div class="fw-bold text-main small mb-1">Sin fichas laborales registradas</div><div class="text-muted profile-subtext-micro">Haz clic en "Agregar Ficha" para registrar experiencia previa o vincular tus comercios.</div></div>');
                        }
                        markDirty?.('worker');
                    }
                    return;
                }

                const toggle = e.target.closest('[data-action="worker:toggle_ficha"]');
                if (!toggle || e.target.closest('button')) return;
                const currentCard = toggle.closest('.experience-card-item');
                if (!currentCard) return;

                $$('.experience-card-item', cardsList).forEach((c) => {
                    if (c !== currentCard) $addClass(c, 'collapsed');
                });
                currentCard.classList.toggle('collapsed');
            }, { signal });
        }
    },

    _bindForm(signal, notify, clearDirty) {
        const formWorker = $id('form-profile-worker');
        if (!formWorker) return;

        $on(formWorker, 'input', () => this._ctx.markDirty?.('worker'), { signal });

        $on(formWorker, 'submit', async (e) => {
            e.preventDefault();
            const saveBtn = $id('btn-save-profile-worker');
            if (saveBtn) {
                saveBtn.disabled = true;
                setButtonLoading(saveBtn, true, 'Guardando...');
            }

            const job_title = $val('worker-job-title').trim();
            if (job_title.length < 2) {
                notify?.('warning', 'La ocupación o especialidad debe tener al menos 2 caracteres.', 3500);
                if (saveBtn) { saveBtn.disabled = false; setButtonLoading(saveBtn, false); }
                $id('worker-job-title')?.focus();
                return;
            }

            const bio = $val('worker-bio');
            const availability_status = $val('worker-avail-status', 'available');

            const skills = [];
            $$('.skill-card-item', formWorker).forEach((item) => {
                const name = $('.skill-name-label', item)?.textContent?.trim();
                const pts = $('.skill-pts-badge', item)?.textContent?.trim() || 'Personal';
                if (name) skills.push({ name, pts, icon: 'bi-patch-check-fill' });
            });

            const experience_cards = [];
            $$('.experience-card-item', formWorker).forEach((item) => {
                const rawJson = item.getAttribute('data-ficha-json');
                if (rawJson) {
                    try { experience_cards.push(JSON.parse(rawJson)); } catch { /* skip */ }
                }
            });

            try {
                const res = await userService.updateWorkerProfile({
                    job_title,
                    bio: bio || '',
                    availability_status,
                    skills,
                    experience_cards
                });

                if (!res.success) {
                    notify?.('danger', res.error || 'Error al validar datos laborales.', 4000);
                } else {
                    clearDirty?.('worker');
                    notify?.('success', 'Talento y Fichas laborales actualizados en Supabase.', 3500);
                    eventBus.emit('notifications:push', {
                        title: 'Talento Actualizado',
                        message: 'Su perfil y fichas de experiencia fueron sincronizados.',
                        type: 'success'
                    });
                }
            } catch (err) {
                notify?.('danger', err.message || 'Error guardando en Supabase.', 4000);
            } finally {
                if (saveBtn) {
                    saveBtn.disabled = false;
                    setButtonLoading(saveBtn, false);
                }
            }
        }, { signal });
    }
};

export default ProfileWorkerController;
