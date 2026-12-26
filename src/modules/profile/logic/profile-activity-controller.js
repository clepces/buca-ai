/**
 * @fileoverview profile-activity-controller - Historial paginado de activity_log con filtro Todos/Seguridad.
 * @module modules/profile/logic/profile-activity-controller
 */
import { getSupabase, supabase } from '@/core/config/supabase.js';
import { sessionState } from '@/core/state/session.js';
import { $id, $$, $on, $mount, $text } from '@/shared/utils/dom.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { Logger } from '@/shared/utils/logger.js';

const PAGE_SIZE = 8;

export const ProfileActivityController = {
    bind({ signal }) {
        let page = 0;
        let filterMode = 'all';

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
                const client = getSupabase() || supabase;
                let query = client
                    .from('activity_log')
                    .select('id, action, title, category, created_at', { count: 'exact' })
                    .eq('user_id', uid)
                    .order('created_at', { ascending: false });

                if (filterMode === 'security') {
                    query = query.in('category', ['security', 'auth', 'mfa', 'pin']);
                }

                const { data, error, count } = await query.range(from, to);
                if (error) throw error;
                const rows = Array.isArray(data) ? data : [];

                if (rows.length === 0) {
                    $mount(tbody, '<tr><td colspan="3" class="text-center text-muted small py-4">Sin eventos registrados para este filtro.</td></tr>');
                    if (infoEl) $text(infoEl, '0 registros');
                    if (prevBtn) prevBtn.disabled = true;
                    if (nextBtn) nextBtn.disabled = true;
                    return;
                }

                const html = rows.map((row) => {
                    const dt = row.created_at ? new Date(row.created_at).toLocaleString() : '—';
                    const cat = String(row.category || row.action || 'cuenta').toLowerCase();
                    const iconCls = ['security', 'auth', 'mfa', 'pin'].includes(cat)
                        ? 'bi-shield-lock text-danger'
                        : (cat.includes('rate') || cat.includes('fin') || cat.includes('oper') ? 'bi-currency-exchange text-primary' : 'bi-clock-history text-muted');
                    return `
                        <tr>
                            <td class="fw-semibold text-main small"><i class="bi ${iconCls} me-2" aria-hidden="true"></i>${escapeHTML(row.title || row.action || 'Evento')}</td>
                            <td><span class="badge bg-secondary-subtle text-secondary border rounded-pill profile-badge-micro">${escapeHTML(row.category || row.action || 'cuenta')}</span></td>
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
                Logger.warn({ layer: 'UI', role: 'CLASS', target: 'ProfileActivityController', message: 'No se pudo cargar activity_log.', data: err?.message });
                $mount(tbody, '<tr><td colspan="3" class="text-center text-muted small py-4">No fue posible consultar el historial en este momento.</td></tr>');
            }
        };

        const tabRoot = $id('tab-profile-activity');
        if (tabRoot) {
            $on(tabRoot, 'click', (e) => {
                const btn = e.target.closest('[data-activity-filter]');
                if (!btn) return;
                filterMode = btn.getAttribute('data-activity-filter') || 'all';
                $$('[data-activity-filter]', tabRoot).forEach((b) => {
                    b.classList.toggle('is-active', b === btn);
                });
                loadAudit(0);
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

export default ProfileActivityController;
