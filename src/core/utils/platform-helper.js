/**
 * @fileoverview platform-helper - Abstracciones seguras de DOM raíz, Media Queries y Hardware para Core/BENE v6.
 * @module core/utils/platform-helper
 */
import { isBrowser } from './system-helper.js';

export const getRootElement = () => (isBrowser() ? document.documentElement : null);

export const setRootDataset = (key, value) => {
    const root = getRootElement();
    if (!root || !key) return;
    if (value === null || value === undefined) delete root.dataset[key];
    else root.dataset[key] = String(value);
};

export const getRootDataset = (key, fallback = '') => {
    const root = getRootElement();
    return (root && key && root.dataset[key] !== undefined) ? root.dataset[key] : fallback;
};

export const setRootCssVar = (name, value) => {
    const root = getRootElement();
    if (root && name) root.style.setProperty(name, String(value));
};

export const isDocumentHidden = () => (isBrowser() ? Boolean(document.hidden) : false);

export const onVisibilityChange = (handler, signal) => {
    if (!isBrowser() || typeof handler !== 'function') return () => {};
    document.addEventListener('visibilitychange', handler, { signal });
    return () => document.removeEventListener('visibilitychange', handler);
};

export const matchMediaQuery = (query) => (
    isBrowser() && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false
);

export const onMediaQueryChange = (query, handler, signal) => {
    if (!isBrowser() || typeof window.matchMedia !== 'function' || typeof handler !== 'function') return () => {};
    const mql = window.matchMedia(query);
    mql.addEventListener('change', handler, { signal });
    return () => mql.removeEventListener('change', handler);
};

export const requestFrame = (cb) => (
    isBrowser() && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(cb)
        : setTimeout(() => cb(Date.now()), 16)
);

export const cancelFrame = (id) => {
    if (isBrowser() && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(id);
    else clearTimeout(id);
};

export const getHardwareCapabilities = () => {
    if (!isBrowser()) return { memory: 4, cores: 4, isMobile: false, dpr: 1, saveData: false };
    return {
        memory: navigator.deviceMemory || 4,
        cores: navigator.hardwareConcurrency || 4,
        isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || ''),
        dpr: window.devicePixelRatio || 1,
        saveData: Boolean(navigator.connection?.saveData)
    };
};

export const createOffscreenCanvas = () => (isBrowser() ? document.createElement('canvas') : null);
