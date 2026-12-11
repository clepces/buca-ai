/**
 * @fileoverview ui-telemetry-card - Plantilla adaptativa universal para tarjetas y slots de TelemetryService.
 * @module shared/ui/templates/ui-telemetry-card
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

const TREND_META = {
    up: { icon: 'bi-graph-up-arrow', cls: 'bg-success-subtle text-success' },
    down: { icon: 'bi-graph-down-arrow', cls: 'bg-danger-subtle text-danger' },
    stable: { icon: 'bi-dash', cls: 'bg-secondary-subtle text-muted' }
};

const TONE_MAP = {
    primary: 'bg-primary-subtle text-primary',
    success: 'bg-success-subtle text-success',
    warning: 'bg-warning-subtle text-warning',
    danger: 'bg-danger-subtle text-danger',
    neutral: 'bg-secondary-subtle text-muted'
};

export function renderTelemetryCard(metric, { surface = 'workspace-strip', density = 'strip', showActions = true } = {}) {
    const variants = Array.isArray(metric.variants) && metric.variants.length ? metric.variants : [{ label: metric.title, value: '—' }];
    const idx = Math.min(Math.max(0, metric.activeIdx || 0), variants.length - 1);
    const v = variants[idx];
    const hasMulti = variants.length > 1;
    const trend = TREND_META[v.trend] || TREND_META.stable;
    const badgeCls = TONE_MAP[metric.badgeTone] || TONE_MAP.neutral;
    const action = (metric.actionsBySurface && metric.actionsBySurface[surface]) || metric.action || null;

    const actionHtml = (showActions && action)
        ? (density === 'compact-grid'
            ? `<div class="mt-2">${renderButton({
                variant: action.variant || 'outline',
                size: 'xs',
                pill: true,
                iconLeft: action.icon || 'bi-arrow-up-right',
                label: action.label,
                attrs: { 'data-tel-action': metric.id }
            })}</div>`
            : `<button type="button" class="btn btn-link p-0 x-small text-primary fw-semibold text-decoration-none" data-tel-action="${escapeHTML(metric.id)}">${escapeHTML(action.label)} <i class="bi ${escapeHTML(action.icon || 'bi-arrow-up-right')}"></i></button>`)
        : '';

    const navHtml = hasMulti ? `
        <div class="d-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1.5 rounded-2 tel-nav-btn" data-tel-dir="prev" data-tel-id="${escapeHTML(metric.id)}" aria-label="Anterior"><i class="bi bi-chevron-left"></i></button>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1.5 rounded-2 tel-nav-btn" data-tel-dir="next" data-tel-id="${escapeHTML(metric.id)}" aria-label="Siguiente"><i class="bi bi-chevron-right"></i></button>
        </div>` : '';

    const dotsHtml = hasMulti ? `
        <div class="ui-telemetry-card__dots">
            ${variants.map((_, vi) => `<span class="dot ${vi === idx ? 'active' : ''}"></span>`).join('')}
        </div>` : '';

    const rightBadge = metric.badgeText
        ? `<span class="badge rounded-pill ${badgeCls} px-2 py-0.5 x-small fw-semibold">${escapeHTML(metric.badgeText)}</span>`
        : (v.trendText ? `<span class="badge rounded-pill ${trend.cls} px-2 py-0.5 x-small fw-bold"><i class="bi ${trend.icon} me-0.5"></i>${escapeHTML(v.trendText)}</span>` : '');

    return `
        <article class="ui-telemetry-card" data-telemetry-id="${escapeHTML(metric.id)}" data-density="${escapeHTML(density)}">
            <div class="ui-telemetry-card__head">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    ${metric.icon ? `<span class="ui-telemetry-card__icon"><i class="bi ${escapeHTML(metric.icon)}"></i></span>` : ''}
                    <div class="min-w-0">
                        <span class="d-block fw-bold text-main small text-truncate">${escapeHTML(metric.title)}</span>
                        ${v.sub ? `<span class="d-block x-small text-muted text-truncate">${escapeHTML(v.sub)}</span>` : ''}
                    </div>
                </div>
                <div class="d-flex align-items-center gap-1 flex-shrink-0">${rightBadge}</div>
            </div>

            <div class="ui-telemetry-card__body">
                ${hasMulti || v.label !== metric.title ? `
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                        <span class="text-muted fw-bold text-uppercase x-small text-truncate">${escapeHTML(v.label || '')}</span>
                        ${navHtml}
                    </div>` : ''}
                <div class="d-flex align-items-baseline justify-content-between gap-2 flex-wrap">
                    <div class="ui-telemetry-card__value">${escapeHTML(v.value)}</div>
                    ${density !== 'compact-grid' ? actionHtml : ''}
                </div>
                ${density === 'compact-grid' ? actionHtml : ''}
            </div>
            ${dotsHtml}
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
