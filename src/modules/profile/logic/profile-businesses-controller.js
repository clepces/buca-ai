/**
 * @fileoverview profile-businesses-controller - Carga comercios vinculados (businesses + staff) en solo lectura.
 * @module modules/profile/logic/profile-businesses-controller
 */
import { getSupabase, supabase } from '@/core/config/supabase.js';
import { sessionState } from '@/core/state/session.js';
import { eventBus } from '@/core/eventBus/index.js';
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderModalEmptyState } from '@/shared/ui/templates/modals/modal-empty-state.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { Logger } from '@/shared/utils/logger.js';

const ROLE_META = {
    owner: { label: 'Propietario', desc: 'Control total del comercio, finanzas, personal y configuración.', icon: 'bi-award', badge: 'bg-primary-subtle text-primary border-primary-subtle' },
    manager: { label: 'Gerente', desc: 'Supervisión operativa, inventario, caja y gestión de turnos.', icon: 'bi-briefcase', badge: 'bg-info-subtle text-info-emphasis border-info-subtle' },
    worker: { label: 'Operador', desc: 'Acceso operativo en punto de venta y registro de jornadas.', icon: 'bi-person-badge', badge: 'bg-secondary-subtle text-secondary' }
};

export const ProfileBusinessesController = {
    bind({ signal, notify }) {
        const listEl = $id('profile-businesses-list');
        if (!listEl) return;

        const loadBusinesses = async () => {
            const uid = sessionState.get().user?.uid;
            if (!uid) return;

            try {
                const client = getSupabase() || supabase;
                const [ownedRes, staffRes] = await Promise.all([
                    client.from('businesses').select('*').eq('owner_id', uid).limit(25),
                    client.from('staff').select('business_id, role, status, businesses(*)').eq('user_id', uid).limit(25)
                ]);

                if (ownedRes.error && staffRes.error) throw ownedRes.error;

                const byId = new Map();
                (ownedRes.data || []).forEach((b) => {
                    byId.set(b.id, { id: b.id, name: b.commercial_name || b.name, taxId: b.rif || b.tax_id, status: b.status, role: 'owner' });
                });
                (staffRes.data || []).forEach((row) => {
                    const b = row.businesses;
                    if (!b || byId.has(b.id)) return;
                    byId.set(b.id, { id: b.id, name: b.commercial_name || b.name, taxId: b.rif || b.tax_id, status: row.status || b.status, role: row.role || 'worker' });
                });

                const items = Array.from(byId.values());
                if (items.length === 0) {
                    $mount(listEl, renderModalEmptyState({
                        icon: 'bi-buildings',
                        title: 'Sin comercios vinculados',
                        description: 'Aún no administras ni colaboras en ningún comercio registrado.'
                    }));
                    return;
                }

                const html = `<div class="row g-3">${items.map((item) => {
                    const roleMeta = ROLE_META[String(item.role || 'worker').toLowerCase()] || ROLE_META.worker;
                    return `
                        <div class="col-12 col-md-6">
                            <div class="p-3 rounded-4 border bg-body h-100 d-flex flex-column gap-2">
                                <div class="d-flex align-items-center justify-content-between gap-2">
                                    <span class="rounded-3 bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center flex-shrink-0" style="width:36px;height:36px;">
                                        <i class="bi ${roleMeta.icon} fs-6" aria-hidden="true"></i>
                                    </span>
                                    <span class="badge ${roleMeta.badge} border rounded-pill x-small">${escapeHTML(roleMeta.label)}</span>
                                </div>
                                <div class="fw-bold small text-main text-truncate">${escapeHTML(item.name || 'Comercio')}</div>
                                <div class="x-small text-muted">${escapeHTML(roleMeta.desc)}</div>
                                <div class="d-flex align-items-center justify-content-between gap-2 mt-auto pt-2 border-top">
                                    <span class="x-small text-muted font-monospace text-truncate">${item.taxId ? `RIF: ${escapeHTML(item.taxId)}` : 'Sin RIF'}</span>
                                    <button type="button" class="btn btn-xs btn-outline-primary rounded-pill px-2.5 flex-shrink-0 d-inline-flex align-items-center gap-1 btn-open-business" data-business-id="${escapeHTML(item.id)}">
                                        <i class="bi bi-box-arrow-up-right flex-shrink-0" aria-hidden="true"></i>
                                        <span>Ir al comercio</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}</div>`;

                $mount(listEl, html);
            } catch (err) {
                Logger.warn({ layer: 'UI', role: 'CLASS', target: 'ProfileBusinessesController', message: 'Error cargando comercios.', data: err?.message });
                $mount(listEl, renderModalEmptyState({
                    icon: 'bi-exclamation-circle',
                    title: 'No se pudieron cargar los comercios',
                    description: 'Verifica tu conexión e intenta actualizar el perfil.'
                }));
            }
        };

        $on(listEl, 'click', (e) => {
            const btn = e.target.closest('.btn-open-business');
            if (!btn) return;
            const businessId = btn.getAttribute('data-business-id');
            if (!businessId) return;
            eventBus.emit('business:selected', { id: businessId });
            modalServiceV2.closeModal();
            notify?.('info', 'Cambiando al comercio seleccionado...', 2000);
        }, { signal });

        loadBusinesses();
    }
};

export default ProfileBusinessesController;
