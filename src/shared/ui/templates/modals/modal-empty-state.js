/**
 * @fileoverview modal-empty-state - Esqueleto vacío estandarizado para listas/tablas sin registros.
 * @module shared/ui/templates/modals/modal-empty-state
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

export function renderModalEmptyState({
    icon = 'bi-inbox',
    title = 'Sin registros disponibles',
    description = 'No hay datos para mostrar en esta sección.',
    action = null
} = {}) {
    const actionBtn = action?.label
        ? `<div class="mt-3">${renderButton({
            id: action.id,
            variant: action.variant || 'primary',
            size: 'sm',
            pill: true,
            iconLeft: action.icon,
            label: action.label,
            action: action.event
        })}</div>`
        : '';

    return `
        <div class="text-center py-4 px-3 rounded-3 border bg-body-tertiary">
            <div class="mb-2 text-muted fs-2"><i class="bi ${escapeHTML(icon)}" aria-hidden="true"></i></div>
            <h4 class="h6 fw-bold text-main mb-1">${escapeHTML(title)}</h4>
            <p class="x-small text-muted mb-0">${escapeHTML(description)}</p>
            ${actionBtn}
        </div>
    `;
}

export default renderModalEmptyState;
