/**
 * @fileoverview profile-devices-controller - Sesiones reales (signOut others) y activity_log paginado
 * @module modules/profile/logic/profile-devices-controller
 */
import { getSupabase } from '@/core/config/supabase.js';
import { sessionState } from '@/core/state/session.js';
import { $id, $on, $mount, $text, setButtonLoading } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { Logger } from '@/shared/utils/logger.js';

const PAGE_SIZE = 5;

export const ProfileDevicesController = {
    bind({ signal, notify }) {
        let page = 0;

        const loadAudit = async (targetPage = 0) => {
            const tbody = $id('security-audit-table-body');
            const infoEl = $id('audit-page-info');
            const prevBtn = $id('btn-audit-prev');
            const nextBtn = $id('btn-audit-next');
            const uid = sessionState.get().user?.uid;
            if (!tbody || !uid) return;

            const from = targetPage * PAGE_SIZE;
            const to = from + PAGE_SIZE - 1;

            try {
                const client = getSupabase();
                const { data, error, count } = await client
                    .from('activity_log')
                    .select('id, action, details, created_at', { count: 'exact' })
                    .eq('user_id', uid)
                    .order('created_at', { ascending: false })
                    .range(from, to);

                if (error) throw error;
                const rows = Array.isArray(data) ? data : [];

                if (rows.length === 0) {
                    $mount(tbody, '<tr><td colspan="3" class="text-center text-muted small py-3">Sin eventos de seguridad registrados aún.</td></tr>');
                    if (infoEl) $text(infoEl, '0 registros');
                    if (prevBtn) prevBtn.disabled = true;
                    if (nextBtn) nextBtn.disabled = true;
                    return;
                }

                const html = rows.map((row) => {
                    const dt = row.created_at ? new Date(row.created_at).toLocaleString() : '—';
                    const detail = typeof row.details === 'object' ? (row.details?.title || row.details?.message || '') : String(row.details || '');
                    return `
                        <tr>
                            <td class="fw-semibold text-main small">${escapeHTML(detail || row.action || 'Evento')}</td>
                            <td><span class="badge bg-secondary-subtle text-secondary border rounded-pill profile-badge-micro">${escapeHTML(row.action || 'sistema')}</span></td>
                            <td class="text-end text-muted font-monospace small">${escapeHTML(dt)}</td>
                        </tr>
                    `;
                }).join('');

                $mount(tbody, html);
                const total = Number(count ?? rows.length);
                if (infoEl) $text(infoEl, `Mostrando ${from + 1}-${from + rows.length} de ${total}`);
                if (prevBtn) prevBtn.disabled = targetPage === 0;
                if (nextBtn) nextBtn.disabled = from + rows.length >= total;
                page = targetPage;
            } catch (err) {
                Logger.warn({ layer: 'UI', role: 'CLASS', target: 'ProfileDevicesController', message: 'No se pudo cargar activity_log.', data: err?.message });
                $mount(tbody, '<tr><td colspan="3" class="text-center text-muted small py-3">No fue posible consultar el historial en este momento.</td></tr>');
            }
        };

        const btnRevokeAll = $id('btn-revoke-all-sessions');
        if (btnRevokeAll) {
            $on(btnRevokeAll, 'click', async () => {
                const step = btnRevokeAll.getAttribute('data-confirm-step');
                if (step !== '1') {
                    btnRevokeAll.setAttribute('data-confirm-step', '1');
                    $mount(btnRevokeAll, '<i class="bi bi-exclamation-triangle-fill me-1"></i>Confirmar Revocación');
                    notify?.('warning', 'Pulsa nuevamente para cerrar todas las demás sesiones activas.', 3500);
                    return;
                }

                btnRevokeAll.disabled = true;
                setButtonLoading(btnRevokeAll, true, 'Cerrando...');
                try {
                    const { error } = await getSupabase().auth.signOut({ scope: 'others' });
                    if (error) throw error;
                    notify?.('success', 'Todas las demás sesiones fueron cerradas.', 3500);
                } catch (err) {
                    notify?.('danger', err.message || 'No se pudieron cerrar las demás sesiones.', 4000);
                } finally {
                    btnRevokeAll.setAttribute('data-confirm-step', '0');
                    btnRevokeAll.disabled = false;
                    $mount(btnRevokeAll, '<i class="bi bi-shield-slash-fill me-1.5"></i>Cerrar Demás Sesiones');
                }
            }, { signal });
        }

        const prevBtn = $id('btn-audit-prev');
        const nextBtn = $id('btn-audit-next');
        const refreshBtn = $id('btn-refresh-audit');
        if (prevBtn) $on(prevBtn, 'click', () => page > 0 && loadAudit(page - 1), { signal });
        if (nextBtn) $on(nextBtn, 'click', () => loadAudit(page + 1), { signal });
        if (refreshBtn) $on(refreshBtn, 'click', () => loadAudit(0), { signal });

        loadAudit(0);
    }
};

export default ProfileDevicesController;
