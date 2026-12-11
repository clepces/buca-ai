/**
 * @fileoverview ui-keyvalue-meta - Grilla compacta de metadatos de solo lectura con copia opcional.
 * @module shared/ui/templates/ui-keyvalue-meta
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { $on } from '@/shared/utils/dom.js';

export function renderKeyValueMeta(items = [], { colsClass = 'col-12 col-sm-6' } = {}) {
    if (!items.length) return '';
    return `
        <div class="row g-2.5">
            ${items.map(item => `
                <div class="${escapeHTML(colsClass)}">
                    <div class="p-2.5 rounded-2 border bg-body-tertiary h-100 d-flex flex-column justify-content-between gap-1">
                        <span class="x-small text-muted fw-semibold text-uppercase">${escapeHTML(item.label)}</span>
                        <div class="d-flex align-items-center justify-content-between gap-2 min-w-0">
                            <span class="small fw-semibold text-main text-truncate ${item.mono ? 'font-monospace' : ''}">${escapeHTML(item.value ?? '—')}</span>
                            <span class="d-inline-flex align-items-center gap-1 flex-shrink-0">
                                ${item.badge ? `<span class="badge bg-secondary-subtle text-muted rounded-pill x-small">${escapeHTML(item.badge)}</span>` : ''}
                                ${item.copyable && item.value ? `
                                    <button type="button" class="btn btn-link btn-sm p-0 text-muted" data-kv-copy="${escapeHTML(item.value)}" title="Copiar">
                                        <i class="bi bi-clipboard"></i>
                                    </button>` : ''}
                            </span>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

export function bindKeyValueCopy(container, { signal, onCopied } = {}) {
    if (!container) return;
    $on(container, 'click', async (e) => {
        const btn = e.target.closest('[data-kv-copy]');
        if (!btn) return;
        const val = btn.dataset.kvCopy;
        try {
            await navigator.clipboard?.writeText(val);
            if (typeof onCopied === 'function') onCopied(val);
        } catch { /* absorb */ }
    }, { signal });
}

export default { renderKeyValueMeta, bindKeyValueCopy };
