/**
 * @fileoverview ui-section-card - Tarjeta estándar de base sólida limpia para modales y vistas.
 * @module shared/ui/templates/ui-section-card
 */
import { escapeHTML } from '@/shared/utils/security.js';

const BADGE_TONES = {
    primary: 'bg-primary-subtle text-primary',
    success: 'bg-success-subtle text-success',
    warning: 'bg-warning-subtle text-warning',
    danger: 'bg-danger-subtle text-danger',
    neutral: 'bg-secondary-subtle text-muted'
};

export function renderSectionCard({
    id = '',
    icon = '',
    title = '',
    description = '',
    badge = null,
    headerActions = '',
    content = '',
    disabled = false,
    className = ''
} = {}) {
    const resolvedBadge = badge || (disabled ? { text: 'En desarrollo', tone: 'neutral' } : null);
    const badgeCls = resolvedBadge ? (BADGE_TONES[resolvedBadge.tone] || BADGE_TONES.neutral) : '';
    const badgeHtml = resolvedBadge?.text
        ? `<span class="badge ${badgeCls} rounded-pill x-small">${escapeHTML(resolvedBadge.text)}</span>`
        : '';

    return `
        <section ${id ? `id="${escapeHTML(id)}"` : ''} ${disabled ? 'aria-disabled="true"' : ''} class="p-3 p-md-3.5 rounded-3 border bg-body ${disabled ? 'profile-grayscale-block' : ''} ${escapeHTML(className)}">
            ${(title || description || badgeHtml || headerActions) ? `
                <div class="d-flex align-items-start justify-content-between gap-2 pb-2 mb-2.5 border-bottom">
                    <div class="d-flex align-items-start gap-2 min-w-0">
                        ${icon ? `<i class="bi ${escapeHTML(icon)} text-primary mt-0.5 flex-shrink-0" aria-hidden="true"></i>` : ''}
                        <div class="min-w-0">
                            ${title ? `<h3 class="h6 fw-bold text-main mb-0 text-truncate">${escapeHTML(title)}</h3>` : ''}
                            ${description ? `<p class="x-small text-muted mb-0 mt-0.5">${escapeHTML(description)}</p>` : ''}
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-shrink-0">
                        ${badgeHtml}
                        ${headerActions}
                    </div>
                </div>
            ` : ''}
            <div>${content}</div>
        </section>
    `;
}

export default renderSectionCard;
