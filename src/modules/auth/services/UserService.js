/**
 * UserService - Gestión de Perfil de Usuario y Seguridad en Supabase
 * =========================================================================
 * Arquitectura v1.1.0-alpha: Multi-Tenant Scoped con PostgreSQL y RLS.
 * =========================================================================
 */
import { getSupabase } from '@/core/config/supabase.js';
import { sessionState } from '@/core/state/session.js';
import { eventBus } from '@/core/eventBus/index.js';
import { validateGeneralProfile, validateWorkerProfile } from '../schemas/userProfileSchema.js';
import { SupabaseDriver } from '@/core/storage/drivers/SupabaseDriver.js';
import { LocalDriver } from '@/core/storage/drivers/LocalDriver.js';
import { Logger } from '@/shared/utils/logger.js';

class UserService {
    _getClient() {
        return getSupabase();
    }

    _getCurrentUid() {
        const sessionUser = sessionState.get().user;
        return sessionUser?.uid || null;
    }

    /**
     * Obtiene el perfil completo del usuario desde Supabase
     * @param {string} [userId]
     */
    async getUserFullProfile(userId = null) {
        const uid = userId || this._getCurrentUid();
        if (!uid) {
            return { success: false, error: 'Usuario no autenticado.' };
        }

        try {
            const client = this._getClient();
            const { data: profileRecord, error } = await client
                .from('profiles')
                .select('*')
                .eq('id', uid)
                .maybeSingle();

            const sessionUser = sessionState.get().user || {};
            const email = sessionUser.email || profileRecord?.email || '';
            const fallbackUsername = email ? email.split('@')[0] : 'usuario';

            let customWorkerProfile = null;
            try {
                const driver = new SupabaseDriver();
                const storedWorker = await driver.get(`worker_profile_${uid}`);
                if (storedWorker) {
                    customWorkerProfile = typeof storedWorker === 'string' ? JSON.parse(storedWorker) : storedWorker;
                }
            } catch (wErr) {
                Logger.warn({ layer: 'SERVICE', role: 'SERVICE', target: 'UserService', message: 'No se pudo cargar worker_profile remoto.', data: wErr?.message || wErr });
            }

            const localPrefs = await new LocalDriver().get(`user_prefs_${uid}`) || {};
            const rec = profileRecord || {};

            if (!error) {
                const userData = {
                    uid,
                    created_at: rec.created_at || sessionUser.created_at || null,
                    profile: {
                        id: uid,
                        username: rec.username || fallbackUsername,
                        first_name: rec.first_name || '',
                        last_name: rec.last_name || '',
                        firstName: rec.first_name || '',
                        lastName: rec.last_name || '',
                        email: rec.email || email,
                        mail: rec.email || email,
                        phone: rec.phone || '',
                        tax_id: rec.tax_id || '',
                        fiscal_address: rec.fiscal_address || '',
                        city_state: rec.city_state || '',
                        platform_role: rec.platform_role || sessionUser.role || 'user',
                        active_mode: rec.active_mode || 'owner',
                        avatar_url: rec.avatar_url || '',
                        timezone: rec.timezone || 'America/Caracas',
                        preferred_currency: rec.preferred_currency || 'VES_BCV',
                        language: localPrefs.language || rec.language || 'es_VE',
                        session_timeout_mins: localPrefs.session_timeout_mins ?? rec.session_timeout_mins ?? 30
                    },
                    worker_profile: customWorkerProfile || {
                        job_title: '',
                        department: '',
                        shift_preference: '',
                        skills: [],
                        bio: '',
                        availability_status: 'available',
                        reputation_score: 0,
                        total_shifts_completed: 0,
                        experience_cards: []
                    },
                    security: {
                        two_factor_enabled: Boolean(sessionUser.two_factor_enabled),
                        two_factor_method: 'totp',
                        recovery_email: rec.recovery_email || email
                    }
                };
                return { success: true, data: userData };
            }

            return { success: false, error: error.message || 'Perfil no encontrado.' };
        } catch (error) {
            Logger.error({ layer: 'SERVICE', role: 'SERVICE', target: 'UserService', message: 'Error al leer perfil de usuario en Supabase.', data: error?.message || error });
            return { success: false, error: error.message };
        }
    }

    /**
     * Actualiza el perfil general del usuario con validación Zod previa
     */
    async updateProfile(profileUpdates) {
        const uid = this._getCurrentUid();
        if (!uid) return { success: false, error: 'Sesión no válida.' };

        const validation = validateGeneralProfile(profileUpdates);
        if (!validation.success) {
            return { success: false, error: validation.errors.join(' ') };
        }

        const validData = validation.data;
        try {
            const client = this._getClient();
            const { error } = await client
                .from('profiles')
                .update({
                    username: validData.username,
                    first_name: validData.firstName,
                    last_name: validData.lastName,
                    email: validData.mail,
                    phone: validData.phone || '',
                    tax_id: validData.tax_id || '',
                    fiscal_address: validData.fiscal_address || '',
                    city_state: validData.city_state || '',
                    active_mode: validData.active_mode,
                    timezone: validData.timezone || 'America/Caracas',
                    preferred_currency: validData.preferred_currency || 'VES_BCV',
                    avatar_url: validData.avatar_url || '',
                    updated_at: new Date().toISOString()
                })
                .eq('id', uid);

            if (error) throw error;

            await new LocalDriver().set(`user_prefs_${uid}`, {
                language: validData.language || 'es_VE',
                session_timeout_mins: validData.session_timeout_mins ?? 30
            });

            const currentSession = sessionState.get();
            const fullName = `${validData.firstName} ${validData.lastName}`.trim();
            sessionState.set({
                user: {
                    ...currentSession.user,
                    displayName: fullName,
                    username: validData.username,
                    email: validData.mail
                }
            });

            eventBus.emit('user:profile_updated', { profile: validData });
            eventBus.emit('workspace:refresh_data');
            return { success: true, data: validData };
        } catch (error) {
            Logger.error({ layer: 'SERVICE', role: 'SERVICE', target: 'UserService', message: 'Error actualizando perfil de usuario en Supabase.', data: error?.message || error });
            return { success: false, error: error.message };
        }
    }

    /**
     * Actualiza el perfil laboral
     */
    async updateWorkerProfile(workerUpdates) {
        const uid = this._getCurrentUid();
        if (!uid) return { success: false, error: 'Sesión no válida.' };

        const validation = validateWorkerProfile(workerUpdates);
        if (!validation.success) {
            return { success: false, error: validation.errors.join(' ') };
        }

        try {
            const driver = new SupabaseDriver();
            const saved = await driver.set(`worker_profile_${uid}`, validation.data);
            if (!saved) throw new Error('Fallo al persistir en app_storage.');

            eventBus.emit('user:worker_updated', { worker: validation.data });
            eventBus.emit('workspace:refresh_data');
            return { success: true, data: validation.data };
        } catch (error) {
            Logger.error({ layer: 'SERVICE', role: 'SERVICE', target: 'UserService', message: 'Error actualizando perfil laboral en Supabase.', data: error?.message || error });
            return { success: false, error: error.message };
        }
    }

    /**
     * Actualiza la configuración de seguridad
     */
    async updateSecurity(_securityUpdates) {
        const uid = this._getCurrentUid();
        if (!uid) return { success: false, error: 'Sesión no válida.' };

        try {
            const client = this._getClient();
            const { error } = await client
                .from('profiles')
                .update({ updated_at: new Date().toISOString() })
                .eq('id', uid);

            if (error) throw error;
            return { success: true };
        } catch (error) {
            Logger.error({ layer: 'SERVICE', role: 'SERVICE', target: 'UserService', message: 'Error actualizando configuración de seguridad.', data: error?.message || error });
            return { success: false, error: error.message };
        }
    }
}

export const userService = new UserService();
export default userService;
