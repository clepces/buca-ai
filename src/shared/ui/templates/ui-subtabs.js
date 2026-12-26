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
            <div class="ui-subtabs__list d-flex flex-wrap gap-1.5 border-bottom pb-2" role="tablist">
                ${tabs.map(t => {
                    const active = t.id === current;
                    const tabId = `${id}-tab-${t.id}`;
                    const panelId = `${id}-panel-${t.id}`;
                    const corner = t.cornerBadge || (t.badge ? { text: t.badge, tone: 'neutral' } : null);
                    const cornerCls = corner?.tone ? `ui-subtabs__corner-badge--${escapeHTML(corner.tone)}` : 'ui-subtabs__corner-badge--neutral';
                    return `
                        <button type="button"
                            id="${escapeHTML(tabId)}"
                            role="tab"
                            aria-selected="${active ? 'true' : 'false'}"
                            aria-controls="${escapeHTML(panelId)}"
                            tabindex="${active ? '0' : '-1'}"
                            data-subtab-btn="${escapeHTML(t.id)}"
                            class="ui-subtabs__tab ${active ? 'is-active' : ''} ${corner?.text ? 'ui-subtabs__tab--has-badge' : ''}">
                            ${t.icon ? `<i class="bi ${escapeHTML(t.icon)} flex-shrink-0" aria-hidden="true"></i>` : ''}
                            <span>${escapeHTML(t.label)}</span>
                            ${t.iconRight ? `<i class="bi ${escapeHTML(t.iconRight)} flex-shrink-0" aria-hidden="true"></i>` : ''}
                            ${corner?.text ? `<span class="ui-subtabs__corner-badge ${cornerCls}">${escapeHTML(corner.text)}</span>` : ''}
                        </button>
                    `;
                }).join('')}
            </div>
            <div>
                ${tabs.map(t => {
                    const active = t.id === current;
                    const tabId = `${id}-tab-${t.id}`;
                    const panelId = `${id}-panel-${t.id}`;
                    return `
                    <div id="${escapeHTML(panelId)}"
                        role="tabpanel"
                        aria-labelledby="${escapeHTML(tabId)}"
                        tabindex="-1"
                        data-subtab-panel="${escapeHTML(t.id)}"
                        class="${active ? '' : 'd-none'}">
                        ${typeof t.render === 'function' ? t.render() : (t.html || '')}
                    </div>
                `;
                }).join('')}
            </div>
        </div>
    `;
}

export function bindSubtabs(container, { signal, onChange } = {}) {
    if (!container) return;
    const activateTab = (root, targetId, { moveFocus = false } = {}) => {
        $$('[data-subtab-btn]', root).forEach(b => {
            const isMatch = b.dataset.subtabBtn === targetId;
            b.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            b.setAttribute('tabindex', isMatch ? '0' : '-1');
            b.classList.toggle('is-active', isMatch);
        });
        let activePanel = null;
        $$('[data-subtab-panel]', root).forEach(p => {
            const isMatch = p.dataset.subtabPanel === targetId;
            p.classList.toggle('d-none', !isMatch);
            if (isMatch) activePanel = p;
        });
        if (moveFocus && activePanel) {
            const focusTarget = activePanel.querySelector('input:not([disabled]):not([readonly]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), h2, h3, h4, h5') || activePanel;
            if (!focusTarget.hasAttribute('tabindex') && !/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(focusTarget.tagName)) {
                focusTarget.setAttribute('tabindex', '-1');
            }
            focusTarget.focus({ preventScroll: true });
        }
        if (typeof onChange === 'function') onChange(targetId);
    };

    $on(container, 'click', (e) => {
        const btn = e.target.closest('[data-subtab-btn]');
        if (!btn) return;
        const root = btn.closest('[data-subtabs-root]') || container;
        activateTab(root, btn.dataset.subtabBtn, { moveFocus: true });
    }, { signal });

    $on(container, 'keydown', (e) => {
        const btn = e.target.closest('[data-subtab-btn]');
        if (!btn || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        const root = btn.closest('[data-subtabs-root]') || container;
        const tabs = $$('[data-subtab-btn]', root);
        const idx = tabs.indexOf(btn);
        if (idx === -1 || tabs.length === 0) return;
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        tabs[nextIdx].focus();
        activateTab(root, tabs[nextIdx].dataset.subtabBtn, { moveFocus: false });
    }, { signal });
}

export default { renderSubtabs, bindSubtabs };
