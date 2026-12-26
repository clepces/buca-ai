/**
 * @fileoverview modal-nav-avatar - Tarjeta de perfil adaptable multi-estado para ModalNavController.
 * @module shared/ui/services/modal/modal-nav-avatar
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { $, $on } from '@/shared/utils/dom.js';

export function renderNavAvatar(cfg) {
    if (!cfg || typeof cfg !== 'object') return '';
    const name = String(cfg.name || 'Usuario');
    const initials = String(cfg.initials || name.slice(0, 2)).toUpperCase();
    const cornerText = cfg.cornerBadge || cfg.badge || '';
    const cornerBadge = cornerText
        ? `<span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill x-small text-truncate ui-modal__nav-avatar-corner">${escapeHTML(cornerText)}</span>`
        : '';
    const subText = cfg.subtitle || (cfg.username ? `@${cfg.username}` : '');
    const subHtml = subText
        ? `<span class="ui-modal__nav-avatar-sub text-truncate">${escapeHTML(subText)}</span>`
        : '';
    const mediaHtml = cfg.src
        ? `<img src="${escapeHTML(cfg.src)}" alt="${escapeHTML(name)}" class="ui-modal__nav-avatar-img" data-nav-avatar-img="true">`
        : '';
    const targetAttr = cfg.targetView ? `data-modal-view-id="${escapeHTML(cfg.targetView)}" role="button" tabindex="0"` : '';
    const moreBtn = cfg.moreView
        ? `<button type="button" class="ui-modal__nav-avatar-more" data-modal-view-id="${escapeHTML(cfg.moreView)}" data-tooltip="Opciones de perfil y avatar" aria-label="Opciones de perfil"><i class="bi bi-sliders2" aria-hidden="true"></i></button>`
        : '';

    return `
        <div class="ui-modal__nav-avatar ${cfg.targetView ? 'ui-modal__nav-avatar--interactive' : ''}">
            <div class="ui-modal__nav-avatar-top">
                <div class="ui-modal__nav-avatar-main" ${targetAttr} data-tooltip="${escapeHTML(name)}">
                    <div class="ui-modal__nav-avatar-wrap">
                        <div class="ui-modal__nav-avatar-circle ${cfg.grayscale ? 'is-grayscale' : ''}">
                            ${mediaHtml}
                            <span class="ui-modal__nav-avatar-initials ${cfg.src ? 'd-none' : ''}" data-nav-avatar-fallback="true">${escapeHTML(initials)}</span>
                        </div>
                        ${cfg.online !== false ? '<span class="ui-modal__nav-avatar-dot" aria-hidden="true"></span>' : ''}
                    </div>
                    <div class="ui-modal__nav-avatar-meta">
                        <strong class="ui-modal__nav-avatar-name text-truncate">${escapeHTML(name)}</strong>
                        ${subHtml}
                    </div>
                </div>
                <div class="ui-modal__nav-avatar-actions">
                    ${cornerBadge}
                    ${moreBtn}
                </div>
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
