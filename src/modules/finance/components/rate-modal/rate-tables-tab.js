/**
 * @fileoverview rate-tables-tab - Intervenciones BCV (con guía) e Historial 7 días (con días sin actualización).
 * @module modules/finance/components/rate-modal/rate-tables-tab
 */
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { escapeHTML } from '@/shared/utils/security.js';

function dayDiff(dateA, dateB) {
    const a = new Date(`${dateA}T00:00:00Z`).getTime();
    const b = new Date(`${dateB}T00:00:00Z`).getTime();
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
    return Math.round(Math.abs(a - b) / 86400000);
}

export function renderRateInterventionsTab({
    lastIntervention = {},
    interventionsList = [],
    filterDate = '',
    usdVal,
    formatMoney
}) {
    const filtered = filterDate
        ? interventionsList.filter((i) => String(i.date || '').includes(filterDate))
        : interventionsList.slice(0, 7);

    const dateField = renderField({ id: 'rate-intervention-date', type: 'date', value: filterDate, className: 'mb-0' });

    return `
        <div class="d-flex flex-column gap-3">
            <div class="alert alert-info d-flex align-items-start gap-2 mb-0 py-2 px-3 rounded-3" role="note">
                <i class="bi bi-bank2 mt-1 flex-shrink-0" aria-hidden="true"></i>
                <div class="x-small">
                    <strong>¿Por qué importan las Intervenciones BCV?</strong> Cada inyección de divisas a la banca busca contener la brecha entre BCV y paralelo. Úsalas como referencia para anticipar estabilidad o presión cambiaria semanal.
                </div>
            </div>

            <div class="rate-card-surface">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
                    <div>
                        <h3 class="h6 mb-0 fw-bold text-main">Última Intervención Cambiaria BCV</h3>
                        <span class="x-small text-muted">Inyección oficial reportada por mesa de cambio</span>
                    </div>
                    <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-1 x-small">${escapeHTML(lastIntervention.id || 'BCV INT')}</span>
                </div>
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div>
                        <div class="fw-bold text-main">${escapeHTML(lastIntervention.usdAmount || 'Divisas Inyectadas')}</div>
                        <span class="x-small text-muted"><i class="bi bi-calendar-event me-1" aria-hidden="true"></i>${escapeHTML(lastIntervention.date || 'Reciente')}</span>
                    </div>
                    <div class="text-end">
                        <span class="x-small text-muted d-block">TASA DE COLOCACIÓN</span>
                        <strong class="fs-5 text-primary font-monospace">Bs. ${formatMoney(lastIntervention.rate || usdVal)}</strong>
                    </div>
                </div>
            </div>

            <div class="rate-card-surface">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                    <div>
                        <strong class="small text-main d-block">Últimos 7 días${filterDate ? ` (Filtro: ${escapeHTML(filterDate)})` : ''}</strong>
                        <span class="x-small text-muted">Filtra por fecha para consultar jornadas anteriores</span>
                    </div>
                    <div>${dateField}</div>
                </div>
                <div class="d-flex flex-column gap-2">
                    ${filtered.length === 0 ? '<div class="x-small text-muted text-center py-3">Sin intervenciones registradas para esa fecha.</div>' : filtered.map((item) => `
                        <div class="audit-log-card">
                            <div class="d-flex align-items-center gap-2">
                                <span class="badge bg-primary-subtle text-primary rounded-pill x-small font-monospace">${escapeHTML(item.id || 'BCV')}</span>
                                <span class="x-small text-muted">${escapeHTML(item.date || '')}</span>
                            </div>
                            <span class="x-small text-main fw-semibold">${escapeHTML(item.usdAmount || 'Inyección')}</span>
                            <strong class="small text-main font-monospace">Bs. ${formatMoney(item.rate)}</strong>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

export function renderRateHistoryTab({ history = [], formatMoney }) {
    const recent = history.slice(0, 7);
    const rates = recent.map((r) => Number(r.usd) || 0).filter((n) => n > 0);
    const minRate = rates.length ? Math.min(...rates) : 0;
    const maxRate = rates.length ? Math.max(...rates) : 0;
    const weekVar = rates.length >= 2 && rates[rates.length - 1] > 0
        ? (((rates[0] - rates[rates.length - 1]) / rates[rates.length - 1]) * 100)
        : 0;

    const exportBtn = renderButton({
        id: 'btn-export-rate-history',
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-download',
        label: 'Exportar CSV',
        attrs: { 'data-tooltip': 'Descargar historial de 7 días' }
    });

    return `
        <div class="d-flex flex-column gap-3">
            <div class="rate-card-surface d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                    <h3 class="h6 mb-0 fw-bold text-main">Historial BCV (Últimos 7 días hábiles)</h3>
                    <span class="x-small text-muted">Mín: Bs. ${formatMoney(minRate)} · Máx: Bs. ${formatMoney(maxRate)} · Sin publicación BCV sábados/domingos</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <span class="badge ${weekVar >= 0 ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'} border rounded-pill px-2 py-1 x-small font-monospace">
                        7d: ${weekVar >= 0 ? '+' : ''}${weekVar.toFixed(2)}%
                    </span>
                    ${exportBtn}
                </div>
            </div>

            <div class="rate-card-surface">
                <div class="d-flex flex-column gap-2">
                    ${recent.length === 0 ? '<div class="x-small text-muted text-center py-3">Sin historial disponible.</div>' : recent.map((item, idx) => {
                        const prev = recent[idx + 1];
                        const computedVar = (item.variation && Number(item.variation) !== 0)
                            ? Number(item.variation)
                            : (prev && Number(prev.usd) > 0 ? (((Number(item.usd) - Number(prev.usd)) / Number(prev.usd)) * 100) : 0);
                        const gapDays = prev?.date && item.date ? dayDiff(item.date, prev.date) : 1;
                        const gapBadge = gapDays > 1
                            ? `<span class="badge bg-secondary-subtle text-secondary border rounded-pill x-small" data-tooltip="Sin actualización BCV en fin de semana / feriado"><i class="bi bi-calendar-x me-1" aria-hidden="true"></i>+${gapDays - 1}d sin cambio</span>`
                            : '';
                        const varStr = `${computedVar >= 0 ? '+' : ''}${computedVar.toFixed(2)}%`;
                        const icon = computedVar > 0 ? 'bi-arrow-up-right' : (computedVar < 0 ? 'bi-arrow-down-right' : 'bi-dash');
                        return `
                            <div class="audit-log-card">
                                <div class="d-flex align-items-center gap-2 flex-wrap">
                                    <span class="x-small text-muted font-monospace">${escapeHTML(item.date || '')}</span>
                                    ${gapBadge}
                                </div>
                                <span class="small fw-bold text-main font-monospace">USD: Bs. ${formatMoney(item.usd)}</span>
                                <span class="x-small text-muted font-monospace">EUR: Bs. ${formatMoney(item.eur)}</span>
                                <span class="badge ${computedVar >= 0 ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'} rounded-pill x-small font-monospace d-inline-flex align-items-center gap-1">
                                    <i class="bi ${icon}" aria-hidden="true"></i>${varStr}
                                </span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
}

export default { renderRateInterventionsTab, renderRateHistoryTab };
