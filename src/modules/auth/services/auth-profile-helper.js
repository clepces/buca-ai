/**
 * @fileoverview auth-profile-helper - Sincronización de perfil para AuthService.
 * @module modules/auth/services/auth-profile-helper
 */
import { getSupabase } from '@/core/config/supabase.js';
import { Logger } from '@/shared/utils/logger.js';

export async function loadOrCreateUserProfile(user, optionalName = '') {
    if (!user || !user.id) return null;
    const client = getSupabase();
    try {
        const { data, error } = await client
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

        if (!error && data) return data;

        const nameParts = (optionalName || user.user_metadata?.displayName || user.email.split('@')[0]).split(' ');
        const defaultProfile = {
            id: user.id,
            email: user.email,
            username: user.email.split('@')[0],
            first_name: nameParts[0] || 'Operador',
            last_name: nameParts.slice(1).join(' ') || 'BUCA',
            platform_role: 'user',
            active_mode: 'owner'
        };

        const { data: inserted } = await client
            .from('profiles')
            .insert(defaultProfile)
            .select()
            .maybeSingle();

        return inserted || defaultProfile;
    } catch (err) {
        Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'Auth', message: 'Error sincronizando perfil de usuario.', data: err.message });
        return null;
    }
}

export function buildSessionUser(user, profile) {
    const role = profile?.platform_role || 'user';
    const displayName = profile?.first_name
        ? `${profile.first_name} ${profile.last_name || ''}`.trim()
        : (user.user_metadata?.displayName || user.email.split('@')[0]);
    return {
        user: { uid: user.id, email: user.email, displayName, role },
        currentRole: role
    };
}

export function clearAuthBrowserFlags() {
    try {
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem('buca_recovery_flow');
        }
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('buca_last_audited_rate');
        }
    } catch { /* ignore */ }
}
