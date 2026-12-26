/**
 * @fileoverview profile-worker-sections - Enlazadores de habilidades y fichas laborales.
 * @module modules/profile/logic/profile-worker-sections
 */
import { $id, $, $$, $on, $val, $addClass, $text, $mount } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { publishProfileTelemetry } from '../services/profile-telemetry-publisher.js';
import { renderFichaCardHtml } from '../components/parts/worker/ficha-card.js';

const EMPTY_SKILLS_HTML = '<div class="col-12"><div class="p-3 text-center border rounded-3 bg-body-tertiary"><i class="bi bi-award text-muted fs-3 d-block mb-1"></i><span class="small fw-semibold text-main d-block">Sin habilidades registradas</span><span class="profile-subtext-micro text-muted">Aún no has agregado competencias laborales. Escribe una arriba y pulsa "Agregar".</span></div></div>';
const EMPTY_FICHAS_HTML = '<div class="p-4 text-center border rounded-4 bg-body-tertiary" id="ficha-empty-state"><i class="bi bi-journal-x fs-2 text-muted mb-2 d-block"></i><div class="fw-bold text-main small mb-1">Sin fichas laborales registradas</div><div class="text-muted profile-subtext-micro">Haz clic en "Agregar Ficha" para registrar experiencia previa o vincular tus comercios.</div></div>';

export function bindWorkerSkills(signal, markDirty, notify) {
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
        const range = document.createRange();
        range.selectNodeContents(skillsRow);
        skillsRow.appendChild(range.createContextualFragment(itemHtml));
        if (inputSkill) inputSkill.value = '';
        markDirty?.('worker');
    };

    const syncSkillsCounter = () => {
        const count = $$('.skill-card-item', skillsRow).length;
        const slot = $id('worker-telemetry-slot');
        if (slot) {
            slot.dataset.skillsCount = String(count);
            publishProfileTelemetry({
                repScore: Number(slot.dataset.repScore || 0),
                shiftsCount: Number(slot.dataset.shiftsCount || 0),
                skillsCount: count
            });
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
            if ($$('.skill-card-item', skillsRow).length === 0) $mount(skillsRow, EMPTY_SKILLS_HTML);
            syncSkillsCounter();
            markDirty?.('worker');
        }
    }, { signal });
}

export function bindWorkerFichas(signal, markDirty, notify) {
    const cardsList = $id('experience-cards-list');
    const btnAddCard = $id('btn-add-experience-card');
    const editDialog = $id('ficha-edit-dialog');
    const deleteDialog = $id('ficha-delete-dialog');
    const dialogTitle = $id('ficha-dialog-title')?.querySelector('span');
    const btnCancel = $id('btn-cancel-ficha');
    const btnCloseEdit = $id('btn-close-ficha-dialog');
    const btnSaveInline = $id('btn-save-inline-ficha');
    const btnCancelDel = $id('btn-cancel-ficha-delete');
    const btnCloseDel = $id('btn-close-ficha-delete');
    const btnConfirmDel = $id('btn-confirm-ficha-delete');

    let editingCardEl = null;
    let deletingCardEl = null;

    const closeEditDialog = () => {
        editingCardEl = null;
        ['ficha-in-company', 'ficha-in-role', 'ficha-in-schedule', 'ficha-in-days'].forEach((id) => {
            const el = $id(id);
            if (el) el.value = '';
        });
        if (editDialog?.open) editDialog.close();
    };

    const closeDeleteDialog = () => {
        deletingCardEl = null;
        if (deleteDialog?.open) deleteDialog.close();
    };

    if (btnAddCard && editDialog) {
        $on(btnAddCard, 'click', () => {
            editingCardEl = null;
            if (dialogTitle) $text(dialogTitle, 'Nueva Ficha Laboral');
            editDialog.showModal();
            $id('ficha-in-company')?.focus();
        }, { signal });
    }

    if (btnCancel) $on(btnCancel, 'click', closeEditDialog, { signal });
    if (btnCloseEdit) $on(btnCloseEdit, 'click', closeEditDialog, { signal });
    if (btnCancelDel) $on(btnCancelDel, 'click', closeDeleteDialog, { signal });
    if (btnCloseDel) $on(btnCloseDel, 'click', closeDeleteDialog, { signal });

    if (btnSaveInline && editDialog && cardsList) {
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
            const range = document.createRange();
            range.selectNodeContents(cardsList);
            const fragment = range.createContextualFragment(html);
            if (editingCardEl) editingCardEl.replaceWith(fragment);
            else cardsList.prepend(fragment);
            closeEditDialog();
            markDirty?.('worker');
        }, { signal });
    }

    if (btnConfirmDel && cardsList) {
        $on(btnConfirmDel, 'click', () => {
            if (deletingCardEl) {
                deletingCardEl.remove();
                if ($$('.experience-card-item', cardsList).length === 0) $mount(cardsList, EMPTY_FICHAS_HTML);
                markDirty?.('worker');
            }
            closeDeleteDialog();
        }, { signal });
    }

    const btnList = $id('btn-ficha-view-list');
    const btnGrid = $id('btn-ficha-view-grid');
    if (btnList && btnGrid && cardsList) {
        const setMode = (isGrid) => {
            cardsList.classList.toggle('ficha-grid-mode', isGrid);
            cardsList.classList.toggle('d-flex', !isGrid);
            cardsList.classList.toggle('flex-column', !isGrid);
            btnList.classList.toggle('is-active', !isGrid);
            btnGrid.classList.toggle('is-active', isGrid);
        };
        $on(btnList, 'click', () => setMode(false), { signal });
        $on(btnGrid, 'click', () => setMode(true), { signal });
    }

    if (cardsList) {
        $on(cardsList, 'click', (e) => {
            const editBtn = e.target.closest('.btn-edit-experience-card');
            if (editBtn && editDialog) {
                e.stopPropagation();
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
                    if (dialogTitle) $text(dialogTitle, 'Editar Ficha Laboral');
                    editDialog.showModal();
                    $id('ficha-in-company')?.focus();
                } catch { /* absorb invalid json */ }
                return;
            }
            const deleteBtn = e.target.closest('.btn-delete-experience-card');
            if (deleteBtn && deleteDialog) {
                e.stopPropagation();
                const card = deleteBtn.closest('.experience-card-item');
                if (!card) return;
                deletingCardEl = card;
                const compName = card.querySelector('.exp-company-name')?.textContent?.trim() || 'este comercio';
                const targetSpan = $id('ficha-delete-company');
                if (targetSpan) $text(targetSpan, compName);
                deleteDialog.showModal();
                return;
            }

            const toggle = e.target.closest('[data-ficha-toggle]');
            if (!toggle || e.target.closest('button')) return;
            const currentCard = toggle.closest('.experience-card-item');
            if (!currentCard) return;

            $$('.experience-card-item', cardsList).forEach((c) => {
                if (c !== currentCard) {
                    $addClass(c, 'collapsed');
                    c.querySelector('[data-ficha-toggle]')?.setAttribute('aria-expanded', 'false');
                }
            });
            const isCollapsed = currentCard.classList.toggle('collapsed');
            toggle.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
        }, { signal });
    }
}
