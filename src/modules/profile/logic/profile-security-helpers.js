/**
 * @fileoverview profile-security-helpers - Funciones puras de hash PBKDF2 y medidor de complejidad.
 * @module modules/profile/logic/profile-security-helpers
 */
import { $id, $text, $className } from '@/shared/utils/dom.js';

export async function hashPinPbkdf2(pin) {
    const saltBytes = crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    const derivedBits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' }, keyMaterial, 256);
    const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    return { hash: toHex(derivedBits), salt: toHex(saltBytes), algo: 'PBKDF2-SHA256', iterations: 100000 };
}

export function checkPasswordComplexity(val) {
    return {
        len: val.length >= 8,
        upper: /[A-Z]/.test(val),
        num: /[0-9]/.test(val),
        spec: /[^A-Za-z0-9]/.test(val)
    };
}

export function updateReqNode(id, passed) {
    const el = $id(id);
    if (!el) return;
    const icon = el.querySelector('i');
    if (icon) icon.className = passed ? 'bi bi-check-circle-fill text-success flex-shrink-0' : 'bi bi-circle text-muted flex-shrink-0';
    el.classList.toggle('text-success', passed);
    el.classList.toggle('fw-semibold', passed);
}

export function updateStrengthMeter(checks) {
    const bar = $id('pwd-strength-bar');
    const lbl = $id('pwd-strength-label');
    if (!bar || !lbl) return;
    const score = Object.values(checks).filter(Boolean).length;
    const map = [
        { pct: 0, cls: 'bg-secondary', text: 'Sin ingresar' },
        { pct: 25, cls: 'bg-danger', text: 'Débil' },
        { pct: 50, cls: 'bg-warning', text: 'Regular' },
        { pct: 75, cls: 'bg-info', text: 'Buena' },
        { pct: 100, cls: 'bg-success', text: 'Muy segura' }
    ];
    const st = map[score] || map[0];
    bar.style.width = `${st.pct}%`;
    bar.setAttribute('aria-valuenow', String(st.pct));
    $className(bar, `progress-bar ${st.cls}`);
    $text(lbl, st.text);
}
