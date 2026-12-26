/**
 * @fileoverview advisor-helpers - Utilidades de correo y lectura local para AdvisorService.
 * @module core/services/advisor-helpers
 */
import { BaseClient } from '../api/BaseClient.js';
import { ENDPOINTS } from '../api/endpoint.js';
import { ENV } from '../config/environment.js';
import { LocalDriver } from '../storage/drivers/LocalDriver.js';
import { Logger } from '../../shared/utils/logger.js';

const EMAIL_CONFIG = {
    SERVICE_ID: ENV.EMAILJS.SERVICE_ID,
    TEMPLATE_ID: ENV.EMAILJS.TEMPLATE_ID,
    PUBLIC_KEY: ENV.EMAILJS.PUBLIC_KEY
};
const emailClient = new BaseClient(ENDPOINTS.SERVICES.NOTIFICATIONS.EMAILJS);

export async function loadAdvisorLocalReadSet(uid, targetSet) {
    if (!uid) return;
    try {
        const stored = await new LocalDriver().get(`advisors_read_${uid}`);
        if (Array.isArray(stored)) {
            stored.forEach((id) => targetSet.add(String(id)));
        }
    } catch { /* absorb */ }
}

export async function persistAdvisorLocalReadId(uid, id, targetSet) {
    if (!uid || !id) return;
    targetSet.add(String(id));
    try {
        await new LocalDriver().set(`advisors_read_${uid}`, Array.from(targetSet).slice(-200));
    } catch { /* absorb */ }
}

export function mapRemoteNotificationRow(item, uid, localReadIds) {
    const readBy = Array.isArray(item.read_by) ? [...item.read_by] : [];
    if (uid && localReadIds.has(String(item.id)) && !readBy.includes(uid)) {
        readBy.push(uid);
    }
    return {
        id: item.id,
        title: item.title,
        message: item.message,
        type: item.type || 'info',
        timestamp: item.created_at || null,
        time: new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read_by: readBy,
        metadata: item.metadata && typeof item.metadata === 'object' ? item.metadata : {},
        author_id: item.user_id || 'system',
        target_tenant: item.tenant_id || null
    };
}

export async function sendAdvisorEmail(templateParams) {
    try {
        await emailClient.post('/email/send', {
            service_id: EMAIL_CONFIG.SERVICE_ID,
            template_id: EMAIL_CONFIG.TEMPLATE_ID,
            user_id: EMAIL_CONFIG.PUBLIC_KEY,
            template_params: templateParams
        }, { silent: true });
        return true;
    } catch {
        return false;
    }
}

export async function sendAdvisorOTP(email, name, otpCode, emitPush) {
    Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Enviando código OTP.' });
    try {
        await sendAdvisorEmail({
            to_email: email,
            to_name: name || 'Usuario',
            otp_code: otpCode,
            message: `Su código de verificación BUSA-I es: ${otpCode}`
        });
    } catch (e) {
        Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Aviso en entrega de correo OTP', data: e?.message || e });
    }
    emitPush({
        title: 'Código OTP Generado',
        message: 'Se ha generado un nuevo código de acceso temporal.',
        type: 'info'
    });
    return true;
}
