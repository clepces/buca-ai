/**
 * BusinessRepository - Repositorio de Comercios (Supabase Native)
 * =========================================================================
 * Persistencia en tabla 'businesses' con Row Level Security (RLS).
 * Esquema: id (uuid PK), owner_id (uuid FK), name, fiscal_id, config (jsonb), created_at.
 * =========================================================================
 */
import { getSupabase } from '@/core/config/supabase.js';
import { Logger } from '@/shared/utils/logger.js';

export const BusinessRepository = {
    _getClient() {
        return getSupabase();
    },

    async getBusinessesForUser(uid) {
        if (!uid) return [];
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('businesses')
                .select('*')
                .eq('owner_id', uid);

            if (error) {
                Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessRepository', message: 'Error al consultar comercios del usuario.', data: error.message });
                return [];
            }
            return data || [];
        } catch (err) {
            Logger.error({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessRepository', message: 'Error inesperado consultando comercios.', data: err });
            return [];
        }
    },

    async registerBusiness(uid, businessData = {}) {
        if (!uid) throw new Error('Owner UID required');
        try {
            const client = this._getClient();
            const safeData = { ...(businessData || {}) };
            const fiscalId = String(safeData.fiscal_id || safeData.rif || 'J-00000000-0').trim();
            const config = {
                commercial_name: safeData.commercial_name || null,
                category: safeData.category || safeData.sector || 'Retail / Alimentos',
                description: safeData.description || null,
                state: safeData.state || null,
                city: safeData.city || null,
                address: safeData.address || null,
                reference: safeData.reference || null,
                zip: safeData.zip || null,
                phone: safeData.phone || null,
                email: safeData.email || null,
                iva_apply: Boolean(safeData.iva_apply ?? true),
                igtf_apply: Boolean(safeData.igtf_apply ?? true),
                igtf_absorb: Boolean(safeData.igtf_absorb ?? false),
                status: 'active'
            };

            const payload = {
                owner_id: uid,
                name: String(safeData.name || 'Mi Negocio BUCA').trim(),
                fiscal_id: fiscalId,
                config
            };

            const { data, error } = await client
                .from('businesses')
                .insert(payload)
                .select()
                .single();

            if (error) throw error;
            return data || payload;
        } catch (err) {
            Logger.error({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessRepository', message: 'Error registrando unidad comercial.', data: err.message || err });
            throw err;
        }
    }
};

export default BusinessRepository;
