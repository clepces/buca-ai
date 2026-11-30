/**
 * @fileoverview advisor-email - Funcionalidad de email del AdvisorService (EmailJS)
 * @module core/services/advisor-email
 */
import { BaseClient } from '../api/BaseClient.js';
import { ENDPOINTS } from '../api/endpoint.js';
import { ENV } from '../config/environment.js';
import { Logger } from '../../shared/utils/logger.js';

const EMAIL_CONFIG = {
    SERVICE_ID: ENV.EMAILJS.SERVICE_ID,
    TEMPLATE_ID: ENV.EMAILJS.TEMPLATE_ID,
    PUBLIC_KEY: ENV.EMAILJS.PUBLIC_KEY
};

const emailClient = new BaseClient(ENDPOINTS.SERVICES.NOTIFICATIONS.EMAILJS);

export async function sendEmail(templateParams) {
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

export async function sendOTP(email, name, otpCode, emitPush) {
    Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '🔌', message: `Enviando código OTP a ${email}` });
    try {
        await sendEmail({
            to_email: email,
            to_name: name || 'Usuario',
            otp_code: otpCode,
            message: `Su código de verificación BUCA AI es: ${otpCode}`
        });
    } catch (e) {
        Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '⚠️', message: 'Aviso en entrega de correo OTP', data: e?.message || e });
    }
    if (emitPush) {
        emitPush({
            title: 'Código OTP Generado',
            message: `Código de acceso para ${email}: ${otpCode}`,
            type: 'info'
        });
    }
    return true;
}
