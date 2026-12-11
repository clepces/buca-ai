/**
 * @fileoverview modal-nav-avatar - Avatar adaptable multi-estado (opt-in) para ModalNavController.
 * @module shared/ui/services/modal/modal-nav-avatar
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { $, $on } from '@/shared/utils/dom.js';

export function renderNavAvatar(cfg) {
    if (!cfg || typeof cfg !== 'object') return '';
    const name = String(cfg.name || 'Usuario');
    const initials = String(cfg.initials || name.slice(0, 2)).toUpperCase();
    const badge = cfg.badge ? `<span class="badge bg-primary-subtle text-primary rounded-pill x-small">${escapeHTML(cfg.badge)}</span>` : '';
    const mediaHtml = cfg.src
        ? `<img src="${escapeHTML(cfg.src)}" alt="${escapeHTML(name)}" class="ui-modal__nav-avatar-img" data-nav-avatar-img="true">`
        : '';

    return `
        <div class="ui-modal__nav-avatar" data-tooltip="${escapeHTML(name)}">
            <div class="ui-modal__nav-avatar-circle">
                ${mediaHtml}
                <span class="ui-modal__nav-avatar-initials ${cfg.src ? 'd-none' : ''}" data-nav-avatar-fallback="true">${escapeHTML(initials)}</span>
            </div>
            <div class="ui-modal__nav-avatar-meta">
                <strong class="ui-modal__nav-avatar-name text-truncate">${escapeHTML(name)}</strong>
                ${badge}
            </div>
        </div>
    `;
}

export function bindNavAvatarFallback(navEl, signal) {
    if (!navEl) return;
    const img = $('[data-nav-avatar-img]', navEl);
    const fallback = $('[data-nav-avatar-fallback]', navEl);
    if (!img || !fallback) return;
    $on(img, 'error', () => {
        img.classList.add('d-none');
        fallback.classList.remove('d-none');
    }, { signal });
}

export default { renderNavAvatar, bindNavAvatarFallback };
