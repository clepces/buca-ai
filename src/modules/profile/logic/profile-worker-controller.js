/**
 * @fileoverview ProfileWorkerController - Lógica interactiva para Talento & Ficha con AbortSignal limpio
 * @module modules/profile/logic/profile-worker-controller
 */
import userService from '@/modules/auth/services/UserService.js';
import { eventBus } from '@/core/eventBus/index.js';
import { $id, $, $$, $on, $val, $text, $className, setButtonLoading } from '@/shared/utils/dom.js';
import { bindSubtabs } from '@/shared/ui/templates/ui-subtabs.js';
import { bindRichSelects } from '@/shared/ui/primitives/ui-field.js';
import { TelemetryService } from '@/core/services/telemetry-service.js';
import { publishProfileTelemetry } from '../services/profile-telemetry-publisher.js';
import { bindWorkerSkills, bindWorkerFichas } from './profile-worker-sections.js';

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
        const root = $id('tab-profile-worker');
        bindSubtabs($id('worker-subtabs'), { signal });
        bindRichSelects(root, { signal });
        this._mountTelemetry(signal);
        this._bindStatusSelect(signal, markDirty);
        this._bindSkills(signal, markDirty, notify);
        this._bindFichas(signal, markDirty, notify);
        this._bindForm(signal, notify, clearDirty);
    },

    _mountTelemetry(signal) {
        const slot = $id('worker-telemetry-slot');
        if (!slot) return;
        const repScore = Number(slot.dataset.repScore || 0);
        const shiftsCount = Number(slot.dataset.shiftsCount || 0);
        const skillsCount = Number(slot.dataset.skillsCount || 0);
        publishProfileTelemetry({ repScore, shiftsCount, skillsCount });
        TelemetryService.mountSlot({
            container: slot,
            surface: 'profile-worker',
            domain: 'profile',
            density: 'compact-grid',
            showActions: false,
            signal
        });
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
        bindWorkerSkills(signal, markDirty, notify);
    },

    _bindFichas(signal, markDirty, notify) {
        bindWorkerFichas(signal, markDirty, notify);
    },

    _bindForm(signal, notify, clearDirty) {
        const formWorker = $id('form-profile-worker');
        if (!formWorker) return;

        $on(formWorker, 'input', () => this._ctx.markDirty?.('worker'), { signal });
        $on(formWorker, 'change', () => this._ctx.markDirty?.('worker'), { signal });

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
                $('[data-subtab-btn="occupation"]')?.click();
                $id('worker-job-title')?.focus();
                return;
            }

            const bio = $val('worker-bio');
            const yearsRaw = $val('worker-years-exp').trim();
            const years_experience = yearsRaw === '' ? undefined : Math.max(0, Math.min(80, parseInt(yearsRaw, 10) || 0));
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
                    years_experience,
                    bio: bio || '',
                    availability_status,
                    skills,
                    experience_cards
                });

                if (!res.success) {
                    notify?.('danger', res.error || 'Error al validar datos laborales.', 4000);
                } else {
                    clearDirty?.('worker');
                    notify?.('success', 'Talento y fichas laborales actualizados correctamente.', 3500);
                    eventBus.emit('advisors:push', {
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
