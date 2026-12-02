/**
 * BusinessRepository - Repositorio de Comercios (Supabase Native)
 * =========================================================================
 * Persistencia en tabla 'businesses' con Row Level Security (RLS).
 * Columnas: id, owner_id, name, commercial_name, rif, category,
 * phone, email, state, city, line1, reference, zip_code, currency_base, currency_tx,
 * iva_apply, iva_general, igtf_apply, igtf_general, igtf_manual_override, payment_methods, status, created_at.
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
            const businessName = String(safeData.name || '').trim();
            if (!businessName) throw new Error('Business name is required');
            const fiscalId = String(safeData.rif || safeData.fiscal_id || '').trim().toUpperCase();
            const payload = {
                id: `biz_${Date.now()}`,
                owner_id: uid,
                name: businessName,
                commercial_name: String(safeData.commercial_name || businessName).trim(),
                rif: fiscalId,
                category: safeData.category || safeData.sector || '',
                phone: safeData.phone || '',
                email: safeData.email || '',
                state: safeData.state || '',
                city: safeData.city || '',
                line1: safeData.line1 || safeData.address || '',
                reference: safeData.reference || '',
                zip_code: safeData.zip_code || safeData.zip || '',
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
    },

    async updateBusinessStatus(uid, businessId, status) {
        if (!uid || !businessId) throw new Error('UID and Business ID required');
        const nextStatus = status === 'paused' ? 'paused' : 'active';
        const client = this._getClient();
        const { data, error } = await client
            .from('businesses')
            .update({ status: nextStatus, updated_at: new Date().toISOString() })
            .eq('id', businessId)
            .eq('owner_id', uid)
            .select()
            .single();

        if (error) {
            Logger.error({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessRepository', message: 'Error actualizando estado comercial.', data: error.message || error });
            throw error;
        }
        return data;
    },

    async updateBusiness(uid, businessId, patch = {}) {
        if (!uid || !businessId) throw new Error('UID and Business ID required');
        const safe = { ...(patch || {}) };
        const updatePayload = {
            name: String(safe.name || '').trim(),
            commercial_name: String(safe.commercial_name || safe.name || '').trim(),
            rif: String(safe.rif || '').trim().toUpperCase(),
            category: String(safe.category || '').trim(),
            phone: String(safe.phone || '').trim(),
            email: String(safe.email || '').trim(),
            state: String(safe.state || '').trim(),
            city: String(safe.city || '').trim(),
            line1: String(safe.line1 || '').trim(),
            reference: String(safe.reference || '').trim(),
            zip_code: String(safe.zip_code || '').trim(),
            currency_base: String(safe.currency_base || 'USD').trim().toUpperCase(),
            currency_tx: String(safe.currency_tx || 'VES').trim().toUpperCase(),
            iva_apply: Boolean(safe.iva_apply),
            iva_general: Number(safe.iva_general ?? 16),
            igtf_apply: Boolean(safe.igtf_apply),
            igtf_general: Number(safe.igtf_general ?? 3),
            igtf_manual_override: Boolean(safe.igtf_manual_override),
            updated_at: new Date().toISOString()
        };
        if (!updatePayload.name) throw new Error('Business name is required');

        const client = this._getClient();
        const { data, error } = await client
            .from('businesses')
            .update(updatePayload)
            .eq('id', businessId)
            .eq('owner_id', uid)
            .select()
            .single();

        if (error) {
            Logger.error({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessRepository', message: 'Error actualizando unidad comercial.', data: error.message || error });
            throw error;
        }
        return data;
    },

    async updateIgtfAbsorption(uid, businessId, absorb) {
        if (!uid || !businessId) throw new Error('UID and Business ID required');
        const client = this._getClient();
        const { data, error } = await client
            .from('businesses')
            .update({ igtf_manual_override: Boolean(absorb), updated_at: new Date().toISOString() })
            .eq('id', businessId)
            .eq('owner_id', uid)
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async getStaffForBusinesses(businessIds = []) {
        if (!Array.isArray(businessIds) || businessIds.length === 0) return [];
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('staff')
                .select('id, business_id, user_id, role, status, created_at')
                .in('business_id', businessIds)
                .limit(50);
            if (error) return [];
            return data || [];
        } catch {
            return [];
        }
    },

    async measureLatencyMs() {
        const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        try {
            const client = this._getClient();
            await client.from('businesses').select('id').limit(1);
            const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
            return Math.max(1, Math.round(t1 - t0));
        } catch {
            return null;
        }
    }
};

export default BusinessRepository;
