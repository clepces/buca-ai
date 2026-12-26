/**
 * @fileoverview ui-telemetry-card - Plantilla adaptativa universal para tarjetas y slots de TelemetryService.
 * @module shared/ui/templates/ui-telemetry-card
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderTelemetrySparkline } from './ui-telemetry-sparkline.js';

const TREND_META = {
    up: { icon: 'bi-graph-up-arrow', cls: 'bg-success-subtle text-success' },
    down: { icon: 'bi-graph-down-arrow', cls: 'bg-danger-subtle text-danger' },
    stable: { icon: 'bi-dash', cls: 'bg-secondary-subtle text-muted' }
};

const TONE_MAP = {
    primary: 'bg-primary-subtle text-primary border-primary-subtle',
    success: 'bg-success-subtle text-success border-success-subtle',
    warning: 'bg-warning-subtle text-warning-emphasis border-warning-subtle',
    danger: 'bg-danger-subtle text-danger border-danger-subtle',
    neutral: 'bg-secondary-subtle text-secondary border-secondary-subtle'
};

export function renderTelemetryCard(metric, { surface = 'workspace-strip', density = 'strip', showActions = true } = {}) {
    const variants = Array.isArray(metric.variants) && metric.variants.length ? metric.variants : [{ label: metric.title, value: '—' }];
    const idx = Math.min(Math.max(0, metric.activeIdx || 0), variants.length - 1);
    const v = variants[idx];
    const hasMulti = variants.length > 1;
    const trend = TREND_META[v.trend] || TREND_META.stable;
    const activeBadgeTone = v.badgeTone || metric.badgeTone || 'neutral';
    const activeBadgeText = v.badgeText !== undefined ? v.badgeText : metric.badgeText;
    const badgeCls = TONE_MAP[activeBadgeTone] || TONE_MAP.neutral;
    const action = (metric.actionsBySurface && metric.actionsBySurface[surface]) || metric.action || null;

    const actionHtml = (showActions && action)
        ? (density === 'compact-grid'
            ? renderButton({
                variant: action.variant || 'outline',
                size: 'xs',
                pill: true,
                iconLeft: action.icon || 'bi-pin-angle',
                ariaLabel: action.label,
                className: 'ui-telemetry-card__icon-action',
                attrs: { 'data-tel-action': metric.id, 'data-tooltip': action.label }
            })
            : renderButton({
                variant: 'ghost',
                size: 'xs',
                label: action.label,
                iconRight: action.icon || 'bi-arrow-up-right',
                className: 'text-primary fw-semibold px-1',
                attrs: { 'data-tel-action': metric.id }
            }))
        : '';

    const navHtml = hasMulti ? `
        <div class="d-flex gap-1">
            ${renderButton({ variant: 'outline', size: 'xs', iconLeft: 'bi-chevron-left', ariaLabel: 'Anterior', className: 'tel-nav-btn', attrs: { 'data-tel-dir': 'prev', 'data-tel-id': metric.id } })}
            ${renderButton({ variant: 'outline', size: 'xs', iconLeft: 'bi-chevron-right', ariaLabel: 'Siguiente', className: 'tel-nav-btn', attrs: { 'data-tel-dir': 'next', 'data-tel-id': metric.id } })}
        </div>` : '';

    const dotsHtml = hasMulti ? `
        <div class="ui-telemetry-card__dots">
            ${variants.map((_, vi) => `<span class="dot ${vi === idx ? 'active' : ''}"></span>`).join('')}
        </div>` : '';

    const vSpark = v.sparkline !== undefined ? v.sparkline : metric.sparkline;
    const vSegs = v.segments !== undefined ? v.segments : metric.segments;
    const vSplit = v.splitBar !== undefined ? v.splitBar : metric.splitBar;
    const vProg = v.progress !== undefined ? v.progress : metric.progress;
    const vLegend = v.legend !== undefined ? v.legend : metric.legend;
    const vNote = v.footerNote !== undefined ? v.footerNote : metric.footerNote;
    const vMeta = v.metaLine !== undefined ? v.metaLine : metric.metaLine;

    const sparklineHtml = vSpark ? renderTelemetrySparkline(vSpark, `${metric.id}-${idx}`) : '';
    const segmentsHtml = !sparklineHtml && Array.isArray(vSegs) && vSegs.length
        ? `<div class="ui-telemetry-card__segments" aria-hidden="true">${vSegs.map((s) => `<span class="seg seg--${escapeHTML(s || 'neutral')}"></span>`).join('')}</div>`
        : '';

    const splitBarHtml = !sparklineHtml && !segmentsHtml && Array.isArray(vSplit) && vSplit.length
        ? `<div class="ui-telemetry-card__split" aria-hidden="true">${vSplit.map((seg) => `<span class="split-seg split-seg--${escapeHTML(seg.tone || 'neutral')}" data-pct="${Math.min(100, Math.max(2, Math.round(Number(seg.pct) || 0)))}"></span>`).join('')}</div>`
        : '';

    const progressHtml = !sparklineHtml && !segmentsHtml && !splitBarHtml && typeof vProg === 'number'
        ? `<div class="ui-telemetry-card__progress" aria-hidden="true"><span class="ui-telemetry-card__progress-fill ui-telemetry-card__progress-fill--${escapeHTML(v.progressTone || metric.progressTone || activeBadgeTone)}" data-pct="${Math.min(100, Math.max(4, Math.round(vProg)))}"></span></div>`
        : '';

    const rightBadge = activeBadgeText
        ? `<span class="badge rounded-2 ${badgeCls} border px-2 py-0.5 x-small fw-semibold">${escapeHTML(activeBadgeText)}</span>`
        : (v.trendText ? `<span class="badge rounded-2 ${trend.cls} border px-2 py-0.5 x-small fw-semibold"><i class="bi ${trend.icon} me-0.5"></i>${escapeHTML(v.trendText)}</span>` : '');

    const legendHtml = Array.isArray(vLegend) && vLegend.length
        ? `<div class="ui-telemetry-card__legend">${vLegend.map((l) => `<span class="ui-telemetry-card__legend-item"><span class="ui-telemetry-card__legend-bar ui-telemetry-card__legend-bar--${escapeHTML(l.tone || 'neutral')}"></span><span>${escapeHTML(l.label)}</span></span>`).join('')}</div>`
        : '';

    const footerLeft = legendHtml || (vNote
        ? `<span class="ui-telemetry-card__note text-truncate">${(v.inProgress ?? metric.inProgress) ? '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>' : ''}${escapeHTML(vNote)}</span>`
        : '');

    return `
        <article class="ui-telemetry-card" data-telemetry-id="${escapeHTML(metric.id)}" data-density="${escapeHTML(density)}">
            <div class="ui-telemetry-card__surface">
                <div class="ui-telemetry-card__head">
                    <div class="d-flex align-items-center gap-2.5 min-w-0">
                        ${metric.icon ? `<span class="ui-telemetry-card__icon"><i class="bi ${escapeHTML(metric.icon)}"></i></span>` : ''}
                        <div class="min-w-0">
                            <span class="d-block fw-semibold text-main small lh-sm text-truncate">${escapeHTML(metric.title)}</span>
                            ${v.sub ? `<span class="d-block x-small text-muted text-truncate">${escapeHTML(v.sub)}</span>` : ''}
                        </div>
                    </div>
                    ${navHtml ? `<div class="d-flex align-items-center gap-1 flex-shrink-0">${navHtml}</div>` : ''}
                </div>

                <div class="ui-telemetry-card__body">
                    <div class="d-flex align-items-baseline justify-content-between gap-2 flex-wrap mb-2">
                        <div class="ui-telemetry-card__value" data-tel-value="true">${escapeHTML(v.value)}</div>
                        ${rightBadge}
                    </div>
                    ${vMeta ? `<div class="x-small text-muted mb-2 text-truncate">${escapeHTML(vMeta)}</div>` : ''}
                    ${sparklineHtml}${segmentsHtml}${splitBarHtml}${progressHtml}
                </div>
            </div>

            ${(footerLeft || dotsHtml || actionHtml) ? `
                <div class="ui-telemetry-card__footer">
                    <div class="d-flex align-items-center gap-2 min-w-0">${footerLeft}${dotsHtml}</div>
                    <div class="flex-shrink-0">${actionHtml}</div>
                </div>
            ` : ''}
        </article>
    `;
}

export function renderTelemetrySlot(metrics = [], opts = {}) {
    const { density = 'strip', emptyText = 'Sin métricas visibles en esta vista.' } = opts;
    if (!metrics.length) {
        return `<div class="ui-telemetry-empty x-small text-muted py-2">${escapeHTML(emptyText)}</div>`;
    }
    return `
        <div class="ui-telemetry-slot" data-density="${escapeHTML(density)}">
            <div class="ui-telemetry-grid">
                ${metrics.map(m => renderTelemetryCard(m, opts)).join('')}
            </div>
        </div>
    `;
}

export default { renderTelemetryCard, renderTelemetrySlot };
