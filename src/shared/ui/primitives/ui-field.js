/**
 * @fileoverview ui-field - Constructor declarativo de campos e inputs accesibles.
 * Envuelve controles Bootstrap 5 (.form-control / .form-select) con soporte para:
 * [icono izquierdo] + [control + placeholder] + [tecla .cmd-kbd | badge .badge].
 * @module shared/ui/primitives/ui-field
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { $$, $on } from '@/shared/utils/dom.js';

const SUPPORTED_TYPES = new Set([
    'text', 'email', 'password', 'search', 'number', 'tel',
    'select', 'textarea', 'checkbox', 'switch', 'date'
]);

/**
 * Renderiza el HTML seguro de un campo de formulario con prevención de desbordamiento.
 * @param {Object} options
 * @param {string} options.id - ID único del control
 * @param {string} [options.name]
 * @param {string} [options.type='text']
 * @param {string} [options.label='']
 * @param {string} [options.placeholder='']
 * @param {string|number} [options.value='']
 * @param {string} [options.icon=''] - Clase Bootstrap Icon izquierda
 * @param {string} [options.kbd=''] - Atajo de teclado derecha (ej. 'Ctrl+K')
 * @param {Object} [options.badge=null] - { text: string, tone?: 'primary'|'success'|'warning'|'danger' }
 * @param {string} [options.hint='']
 * @param {string} [options.error='']
 * @param {boolean} [options.required=false]
 * @param {boolean} [options.disabled=false]
 * @param {boolean} [options.readonly=false]
 * @param {boolean} [options.checked=false]
 * @param {number} [options.rows=3]
 * @param {Array<{value: string, label: string, selected?: boolean}>} [options.options=[]]
 * @param {string} [options.className='']
 * @param {string} [options.controlClass='']
 * @param {string} [options.suffixHtml=''] - HTML de acción derecha dentro del addon final (ej. botón toggle)
 * @param {Object<string, string>} [options.attrs={}] - Atributos HTML extra (maxlength, inputmode, autocomplete, etc.)
 * @returns {string}
 */
export function renderField({
    id,
    name = '',
    type = 'text',
    label = '',
    placeholder = '',
    value = '',
    icon = '',
    kbd = '',
    badge = null,
    hint = '',
    error = '',
    required = false,
    disabled = false,
    readonly = false,
    checked = false,
    rows = 3,
    options = [],
    customSelect = false,
    className = '',
    controlClass = '',
    suffixHtml = '',
    attrs = {}
} = {}) {
    const safeType = SUPPORTED_TYPES.has(type) ? type : 'text';
    const safeId = escapeHTML(id || `field-${Math.random().toString(36).slice(2, 8)}`);
    const safeName = escapeHTML(name || id || '');
    const hintId = hint ? `${safeId}-hint` : '';
    const errorId = `${safeId}-error`;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ');

    if (safeType === 'checkbox' || safeType === 'switch') {
        const switchCls = safeType === 'switch' ? 'form-switch' : '';
        return `
            <div class="ui-field ui-field--check ${disabled ? 'ui-field--disabled' : ''} ${escapeHTML(className)}">
                <div class="form-check ${switchCls}">
                    <input
                        class="form-check-input"
                        type="checkbox"
                        id="${safeId}"
                        name="${safeName}"
                        ${checked ? 'checked' : ''}
                        ${disabled ? 'disabled aria-disabled="true"' : ''}
                        ${required ? 'required' : ''}
                        aria-describedby="${escapeHTML(describedBy)}"
                    >
                    ${label ? `<label class="form-check-label ui-field__label" for="${safeId}">${escapeHTML(label)}</label>` : ''}
                </div>
                ${hint ? `<small id="${hintId}" class="ui-field__hint">${escapeHTML(hint)}</small>` : ''}
                <small id="${errorId}" class="ui-field__error" ${error ? '' : 'hidden'}>${escapeHTML(error)}</small>
            </div>
        `;
    }

    const extraAttrs = Object.entries(attrs || {})
        .filter(([k, v]) => /^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test(k) && v !== undefined && v !== null)
        .map(([k, v]) => `${k}="${escapeHTML(String(v))}"`);

    const commonAttrs = [
        `id="${safeId}"`,
        safeName ? `name="${safeName}"` : '',
        placeholder ? `placeholder="${escapeHTML(placeholder)}"` : '',
        describedBy ? `aria-describedby="${escapeHTML(describedBy)}"` : '',
        required ? 'required' : '',
        disabled ? 'disabled aria-disabled="true"' : '',
        readonly ? 'readonly' : '',
        error ? 'aria-invalid="true"' : '',
        ...extraAttrs
    ].filter(Boolean).join(' ');

    const extraCtrlCls = controlClass ? ` ${escapeHTML(controlClass)}` : '';
    let controlHtml;
    if (safeType === 'select' && customSelect) {
        const currentOpt = (options || []).find((opt) => opt.selected || String(opt.value) === String(value)) || options[0] || { value: '', label: '' };
        const renderOptIcons = (opt) => {
            const left = opt.iconLeft ? `<i class="bi ${escapeHTML(opt.iconLeft)} ui-select__icon flex-shrink-0" aria-hidden="true"></i>` : '';
            const right = opt.iconRight ? `<i class="bi ${escapeHTML(opt.iconRight)} ui-select__icon flex-shrink-0 ms-auto" aria-hidden="true"></i>` : '';
            return { left, right };
        };
        const curIcons = renderOptIcons(currentOpt);
        const menuItems = (options || []).map((opt) => {
            const val = escapeHTML(String(opt.value ?? ''));
            const lbl = escapeHTML(String(opt.label ?? opt.value ?? ''));
            const isSel = String(opt.value) === String(currentOpt.value);
            const ic = renderOptIcons(opt);
            return `
                <button type="button" role="option" aria-selected="${isSel ? 'true' : 'false'}"
                    class="ui-select__option ${isSel ? 'is-selected' : ''}" data-select-value="${val}"
                    data-select-label="${lbl}" data-icon-left="${escapeHTML(opt.iconLeft || '')}" data-icon-right="${escapeHTML(opt.iconRight || '')}">
                    ${ic.left}
                    <span class="ui-select__option-label text-truncate">${lbl}</span>
                    ${ic.right}
                </button>
            `;
        }).join('');
        controlHtml = `
            <div class="ui-select ${extraCtrlCls}" data-ui-select="true">
                <input type="hidden" id="${safeId}" name="${safeName}" value="${escapeHTML(String(currentOpt.value ?? ''))}">
                <button type="button" class="ui-select__trigger" aria-haspopup="listbox" aria-expanded="false" ${disabled ? 'disabled aria-disabled="true"' : ''}>
                    <span class="ui-select__value">${curIcons.left}<span class="ui-select__text text-truncate">${escapeHTML(String(currentOpt.label ?? ''))}</span>${curIcons.right}</span>
                    <i class="bi bi-chevron-down ui-select__chevron flex-shrink-0" aria-hidden="true"></i>
                </button>
                <div class="ui-select__menu" role="listbox" hidden>${menuItems}</div>
            </div>
        `;
    } else if (safeType === 'select') {
        const optsHtml = (options || []).map((opt) => {
            const val = escapeHTML(String(opt.value ?? ''));
            const lbl = escapeHTML(String(opt.label ?? opt.value ?? ''));
            const isSelected = opt.selected || String(opt.value) === String(value);
            return `<option value="${val}" ${isSelected ? 'selected' : ''}>${lbl}</option>`;
        }).join('');
        controlHtml = `<select class="form-select ui-field__control${extraCtrlCls}" ${commonAttrs}>${optsHtml}</select>`;
    } else if (safeType === 'textarea') {
        controlHtml = `<textarea class="form-control ui-field__control${extraCtrlCls}" rows="${Number(rows) || 3}" ${commonAttrs}>${escapeHTML(String(value ?? ''))}</textarea>`;
    } else {
        controlHtml = `<input type="${safeType}" class="form-control ui-field__control${extraCtrlCls}" value="${escapeHTML(String(value ?? ''))}" ${commonAttrs}>`;
    }

    const iconHtml = icon
        ? `<span class="ui-field__addon ui-field__addon--start" aria-hidden="true"><i class="bi ${escapeHTML(icon)}"></i></span>`
        : '';

    const kbdHtml = kbd
        ? `<kbd class="cmd-kbd ui-field__kbd">${escapeHTML(kbd)}</kbd>`
        : '';

    const badgeTone = badge?.tone ? `badge--${escapeHTML(badge.tone)}` : 'badge--primary';
    const badgeHtml = badge?.text
        ? `<span class="badge ${badgeTone} ui-field__badge">${escapeHTML(badge.text)}</span>`
        : '';

    const endAddon = (kbdHtml || suffixHtml)
        ? `<span class="ui-field__addon ui-field__addon--end">${kbdHtml}${suffixHtml}</span>`
        : '';

    const labelRowHtml = (label || badgeHtml)
        ? `<div class="ui-field__label-row">${label ? `<label class="ui-field__label" for="${safeId}">${escapeHTML(label)}${required ? ' <span class="ui-field__req" aria-hidden="true">*</span>' : ''}</label>` : '<span></span>'}${badgeHtml}</div>`
        : '';

    return `
        <div class="ui-field ${error ? 'ui-field--invalid' : ''} ${disabled ? 'ui-field--disabled' : ''} ${escapeHTML(className)}">
            ${labelRowHtml}
            <div class="ui-field__box ${safeType === 'textarea' ? 'ui-field__box--multiline' : ''} ${safeType === 'select' && customSelect ? 'ui-field__box--rich-select' : ''}">
                ${iconHtml}
                ${controlHtml}
                ${endAddon}
            </div>
            ${hint ? `<small id="${hintId}" class="ui-field__hint">${escapeHTML(hint)}</small>` : ''}
            <small id="${errorId}" class="ui-field__error" ${error ? '' : 'hidden'}>${escapeHTML(error)}</small>
        </div>
    `;
}

export function bindRichSelects(container, { signal } = {}) {
    if (!container) return;
    const closeAll = (except = null) => {
        $$('[data-ui-select]', container).forEach((root) => {
            if (root === except) return;
            const menu = root.querySelector('.ui-select__menu');
            const trigger = root.querySelector('.ui-select__trigger');
            if (menu) menu.hidden = true;
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
            root.classList.remove('is-open');
        });
    };

    $on(container, 'click', (e) => {
        const trigger = e.target.closest('.ui-select__trigger');
        if (trigger) {
            const root = trigger.closest('[data-ui-select]');
            const menu = root?.querySelector('.ui-select__menu');
            if (!root || !menu || trigger.disabled) return;
            const willOpen = menu.hidden;
            closeAll(root);
            menu.hidden = !willOpen;
            trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            root.classList.toggle('is-open', willOpen);
            return;
        }

        const optBtn = e.target.closest('.ui-select__option');
        if (optBtn) {
            const root = optBtn.closest('[data-ui-select]');
            const input = root?.querySelector('input[type="hidden"]');
            const valueEl = root?.querySelector('.ui-select__value');
            if (!root || !input || !valueEl) return;

            const nextVal = optBtn.dataset.selectValue || '';
            const nextLbl = optBtn.dataset.selectLabel || nextVal;
            const iconL = optBtn.dataset.iconLeft || '';
            const iconR = optBtn.dataset.iconRight || '';

            input.value = nextVal;
            valueEl.replaceChildren();
            if (iconL) {
                const iL = document.createElement('i');
                iL.className = `bi ${iconL} ui-select__icon flex-shrink-0`;
                iL.setAttribute('aria-hidden', 'true');
                valueEl.appendChild(iL);
            }
            const span = document.createElement('span');
            span.className = 'ui-select__text text-truncate';
            span.textContent = nextLbl;
            valueEl.appendChild(span);
            if (iconR) {
                const iR = document.createElement('i');
                iR.className = `bi ${iconR} ui-select__icon flex-shrink-0 ms-auto`;
                iR.setAttribute('aria-hidden', 'true');
                valueEl.appendChild(iR);
            }

            $$('.ui-select__option', root).forEach((b) => {
                const match = b === optBtn;
                b.classList.toggle('is-selected', match);
                b.setAttribute('aria-selected', match ? 'true' : 'false');
            });
            closeAll();
            input.dispatchEvent(new Event('change', { bubbles: true }));
            return;
        }

        if (!e.target.closest('[data-ui-select]')) closeAll();
    }, { signal });
}

export default { renderField };
