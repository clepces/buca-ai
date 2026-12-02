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
            const fiscalId = String(safeData.rif || safeData.fiscal_id || 'J-00000000-0').trim().toUpperCase();
            const businessName = String(safeData.name || 'Mi Negocio BUCA').trim();
            const payload = {
                id: `biz_${Date.now()}`,
                owner_id: uid,
                name: businessName,
                commercial_name: String(safeData.commercial_name || businessName).trim(),
                rif: fiscalId,
                category: safeData.category || safeData.sector || 'Retail / Alimentos',
                description: safeData.description || '',
                phone: safeData.phone || '',
                email: safeData.email || '',
                state: safeData.state || 'Carabobo',
                city: safeData.city || 'Valencia',
                line1: safeData.line1 || safeData.address || 'Sede Principal',
                reference: safeData.reference || '',
                zip_code: safeData.zip_code || safeData.zip || '2001',
                currency_base: safeData.currency_base || 'USD',
                currency_tx: safeData.currency_tx || 'VES',
                iva_apply: Boolean(safeData.iva_apply ?? true),
                iva_general: Number(safeData.iva_general ?? 16),
                igtf_apply: Boolean(safeData.igtf_apply ?? true),
                igtf_general: Number(safeData.igtf_general ?? 3),
                igtf_manual_override: Boolean(safeData.igtf_manual_override ?? safeData.igtf_absorb ?? false),
                payment_methods: safeData.payment_methods || {},
                status: 'active',
                created_at: new Date().toISOString()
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
