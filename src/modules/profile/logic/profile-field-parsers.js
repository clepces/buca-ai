/**
 * @fileoverview profile-field-parsers - Helpers para separar y combinar Documento/RIF y Teléfono con código de país.
 * @module modules/profile/logic/profile-field-parsers
 */

export const DOC_TYPES = [
    { value: 'V', label: 'V-' },
    { value: 'E', label: 'E-' },
    { value: 'J', label: 'J-' },
    { value: 'G', label: 'G-' },
    { value: 'P', label: 'P-' }
];

export const PHONE_CODES = [
    { value: '+58', label: '+58' },
    { value: '+57', label: '+57' },
    { value: '+1', label: '+1' },
    { value: '+34', label: '+34' },
    { value: '+52', label: '+52' },
    { value: '+51', label: '+51' },
    { value: '+56', label: '+56' }
];

export function parseDocId(raw = '') {
    const clean = String(raw || '').trim();
    const match = clean.match(/^([VEJGPvejgp])-?\s*(.*)$/);
    if (match) {
        return { type: match[1].toUpperCase(), num: match[2].trim() };
    }
    return { type: 'V', num: clean };
}

export function formatDocId(type = 'V', num = '') {
    const cleanNum = String(num || '').trim();
    if (!cleanNum) return '';
    return `${String(type || 'V').toUpperCase()}-${cleanNum}`;
}

export function parsePhone(raw = '') {
    const clean = String(raw || '').trim();
    const match = clean.match(/^(\+\d{1,3})\s*(.*)$/);
    if (match) {
        const known = PHONE_CODES.some((c) => c.value === match[1]) ? match[1] : '+58';
        return { code: known, num: match[2].trim() };
    }
    return { code: '+58', num: clean };
}

export function formatPhone(code = '+58', num = '') {
    const cleanNum = String(num || '').trim();
    if (!cleanNum) return '';
    return `${code || '+58'} ${cleanNum}`;
}
