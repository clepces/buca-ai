/**
 * @fileoverview ui-subtabs - Barra de sub-pestañas internas reutilizable con limpieza AbortSignal.
 * @module shared/ui/templates/ui-subtabs
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { $$, $on } from '@/shared/utils/dom.js';

export function renderSubtabs({ id = 'ui-subtabs', tabs = [], activeId = '' } = {}) {
    const current = activeId || tabs[0]?.id || '';
    return `
        <div id="${escapeHTML(id)}" class="d-flex flex-column gap-3" data-subtabs-root="true">
            <div class="d-flex flex-wrap gap-1.5 border-bottom pb-2" role="tablist">
                ${tabs.map(t => {
                    const active = t.id === current;
                    return `
                        <button type="button"
                            role="tab"
                            aria-selected="${active ? 'true' : 'false'}"
                            data-subtab-btn="${escapeHTML(t.id)}"
                            class="btn btn-sm rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1.5 ${active ? 'btn-primary' : 'btn-outline-secondary'}">
                            ${t.icon ? `<i class="bi ${escapeHTML(t.icon)}" aria-hidden="true"></i>` : ''}
                            <span>${escapeHTML(t.label)}</span>
                            ${t.badge ? `<span class="badge bg-light text-dark rounded-pill x-small">${escapeHTML(t.badge)}</span>` : ''}
                        </button>
                    `;
                }).join('')}
            </div>
            <div>
                ${tabs.map(t => `
                    <div data-subtab-panel="${escapeHTML(t.id)}" class="${t.id === current ? '' : 'd-none'}">
                        ${typeof t.render === 'function' ? t.render() : (t.html || '')}
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

export function bindSubtabs(container, { signal, onChange } = {}) {
    if (!container) return;
    $on(container, 'click', (e) => {
        const btn = e.target.closest('[data-subtab-btn]');
        if (!btn) return;
        const targetId = btn.dataset.subtabBtn;
        const root = btn.closest('[data-subtabs-root]') || container;

        $$('[data-subtab-btn]', root).forEach(b => {
            const isMatch = b.dataset.subtabBtn === targetId;
            b.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            b.classList.toggle('btn-primary', isMatch);
            b.classList.toggle('btn-outline-secondary', !isMatch);
        });
        $$('[data-subtab-panel]', root).forEach(p => {
            p.classList.toggle('d-none', p.dataset.subtabPanel !== targetId);
        });
        if (typeof onChange === 'function') onChange(targetId);
    }, { signal });
}

export default { renderSubtabs, bindSubtabs };
