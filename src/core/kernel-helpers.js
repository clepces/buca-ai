/**
 * @fileoverview kernel-helpers - Utilidades de rutas auth y teardown para Kernel.
 * @module core/kernel-helpers
 */
import { Logger } from '@/shared/utils/logger.js';

export const AUTH_SHELL_PATHS = new Set([
    '/auth/login', '/auth/register', '/auth/recovery',
    '/auth/recovery/reset-password', '/auth/two-factor',
    '/auth/verify-email', '/auth/callback', '/auth/logout', '/auth/unauthorized'
]);

export function flushKernelCleanups(cleanups) {
    while (cleanups.length > 0) {
        const cleanupFn = cleanups.pop();
        try {
            if (typeof cleanupFn === 'function') cleanupFn();
        } catch (err) {
            Logger.warn({ layer: 'KERNEL', role: 'CLASS', target: 'Kernel', icon: '⚠️', message: 'Error liberando suscripción registrada en Kernel.', data: err });
        }
    }
}

export function destroyKernelServices(services = []) {
    for (const [name, svc] of services) {
        try {
            if (svc && typeof svc.destroy === 'function') svc.destroy();
        } catch (e) {
            Logger.warn({ layer: 'KERNEL', role: 'CLASS', target: 'Kernel', icon: '⚠️', message: `Error al desmontar el servicio ${name}.`, data: e });
        }
    }
}
