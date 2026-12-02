/**
 * @fileoverview ui-pagination - Utilidad y plantilla reutilizable de paginación.
 * @module shared/ui/templates/ui-pagination
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

/**
 * Pagina un arreglo en memoria devolviendo el slice y metadatos calculados.
 * @template T
 * @param {T[]} items
 * @param {number} [page=1]
 * @param {number} [pageSize=6]
 * @returns {{ items: T[], page: number, pageSize: number, totalItems: number, totalPages: number, startIdx: number, endIdx: number }}
 */
export function paginateItems(items = [], page = 1, pageSize = 6) {
    const safeList = Array.isArray(items) ? items : [];
    const safeSize = Math.max(1, Number(pageSize) || 6);
    const totalItems = safeList.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
    const safePage = Math.min(totalPages, Math.max(1, Number(page) || 1));
    const startIdx = (safePage - 1) * safeSize;
    const endIdx = Math.min(totalItems, startIdx + safeSize);

    return {
        items: safeList.slice(startIdx, endIdx),
        page: safePage,
        pageSize: safeSize,
        totalItems,
        totalPages,
        startIdx,
        endIdx
    };
}

/**
 * Renderiza controles de paginación personalizables.
 * @param {Object} params
 * @param {number} params.page
 * @param {number} params.totalPages
 * @param {number} params.totalItems
 * @param {number} params.startIdx
 * @param {number} params.endIdx
 * @param {string} [params.attrName='data-ui-page']
 * @param {string} [params.className='']
 * @returns {string}
 */
export function renderPagination({
    page = 1,
    totalPages = 1,
    totalItems = 0,
    startIdx = 0,
    endIdx = 0,
    attrName = 'data-ui-page',
    className = ''
} = {}) {
    if (totalItems === 0 || totalPages <= 1) return '';

    const pages = [];
    for (let i = 1; i <= totalPages; i += 1) {
        pages.push(renderButton({
            variant: i === page ? 'primary' : 'ghost',
            size: 'xs',
            pill: true,
            label: String(i),
            attrs: { [attrName]: String(i), 'aria-current': i === page ? 'page' : 'false' }
        }));
    }

    const prevBtn = renderButton({
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-chevron-left',
        ariaLabel: 'Página anterior',
        disabled: page <= 1,
        attrs: { [attrName]: String(Math.max(1, page - 1)), 'data-tooltip': 'Página anterior' }
    });
    const nextBtn = renderButton({
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconRight: 'bi-chevron-right',
        ariaLabel: 'Página siguiente',
        disabled: page >= totalPages,
        attrs: { [attrName]: String(Math.min(totalPages, page + 1)), 'data-tooltip': 'Página siguiente' }
    });

    return `
        <nav class="ui-pagination ${className}" aria-label="Paginación">
            <span class="x-small text-muted">Mostrando <strong>${startIdx + 1}–${endIdx}</strong> de <strong>${totalItems}</strong></span>
            <div class="ui-pagination__controls">
                ${prevBtn}
                ${pages.join('')}
                ${nextBtn}
            </div>
        </nav>
    `;
}

export default { paginateItems, renderPagination };
