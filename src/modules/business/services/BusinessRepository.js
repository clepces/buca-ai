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
import { BusinessOperationsRepository } from './business-operations-repository.js';

function buildErpFiscalPatch(src = {}) {
    const patch = {};
    if ('entity_type' in src) patch.entity_type = String(src.entity_type || 'juridica').trim().toLowerCase();
    if ('tax_regime' in src) patch.tax_regime = String(src.tax_regime || 'ordinario').trim().toLowerCase();
    if ('country' in src) patch.country = String(src.country || 'VE').trim().toUpperCase();
    if ('municipality' in src) patch.municipality = String(src.municipality || '').trim();
    if ('is_retention_agent' in src) patch.is_retention_agent = Boolean(src.is_retention_agent);
    if ('retention_iva_default' in src) patch.retention_iva_default = Math.min(100, Math.max(0, Number(src.retention_iva_default ?? 75)));
    if ('invoice_prefix' in src) patch.invoice_prefix = String(src.invoice_prefix || 'FAC-').trim().toUpperCase();
    if ('invoice_next_number' in src) patch.invoice_next_number = Math.max(1, Math.floor(Number(src.invoice_next_number ?? 1) || 1));
    if ('control_number_prefix' in src) patch.control_number_prefix = String(src.control_number_prefix || '').trim().toUpperCase();
    if ('billing_email' in src) patch.billing_email = String(src.billing_email || '').trim();
    if ('timezone' in src) patch.timezone = String(src.timezone || 'America/Caracas').trim();
    if ('logo_url' in src) patch.logo_url = String(src.logo_url || '').trim();
    if ('invoice_footer_note' in src) patch.invoice_footer_note = String(src.invoice_footer_note || '').trim();
    if ('website' in src) patch.website = String(src.website || '').trim();
    if ('branch_code' in src) patch.branch_code = String(src.branch_code || 'SEDE-01').trim().toUpperCase();
    if ('legal_representative' in src && src.legal_representative && typeof src.legal_representative === 'object') patch.legal_representative = src.legal_representative;
    if ('payment_methods' in src && src.payment_methods && typeof src.payment_methods === 'object') patch.payment_methods = src.payment_methods;
    return patch;
}

function buildErpFiscalFields(src = {}) {
    return {
        entity_type: 'juridica',
        tax_regime: 'ordinario',
        country: 'VE',
        municipality: '',
        is_retention_agent: false,
        retention_iva_default: 75,
        invoice_prefix: 'FAC-',
        invoice_next_number: 1,
        control_number_prefix: '',
        billing_email: '',
        timezone: 'America/Caracas',
        logo_url: '',
        invoice_footer_note: '',
        website: '',
        branch_code: 'SEDE-01',
        legal_representative: {},
        payment_methods: {},
        ...buildErpFiscalPatch(src)
    };
}

export function validatePosReadiness(biz = {}) {
    const missing = [];
    if (!String(biz.name || '').trim()) missing.push('Razón Social');
    if (!/^[VEJGP]-?\d{6,9}(-\d)?$/i.test(String(biz.rif || '').trim())) missing.push('RIF válido');
    if (!String(biz.entity_type || '').trim()) missing.push('Tipo de Entidad');
    if (!String(biz.tax_regime || '').trim()) missing.push('Régimen Tributario');
    if (!String(biz.state || '').trim() || !String(biz.line1 || '').trim()) missing.push('Domicilio Fiscal');
    if (!String(biz.invoice_prefix || '').trim()) missing.push('Prefijo de Factura');
    return { ready: missing.length === 0, missing };
}

export const BusinessRepository = {
    _getClient() {
        return getSupabase();
    },

    async getBusinessesForUser(uid, options = {}) {
        if (!uid) return [];
        try {
            const client = this._getClient();
            let query = client
                .from('businesses')
                .select('*')
                .eq('owner_id', uid);

            if (Array.isArray(options.range) && options.range.length === 2) {
                query = query.range(options.range[0], options.range[1]);
            } else {
                const limit = Number(options.limit) > 0 ? Number(options.limit) : 100;
                query = query.limit(limit);
            }

            const { data, error } = await query;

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
                ...buildErpFiscalFields(safeData),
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
            ...buildErpFiscalPatch(safe),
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
        return BusinessOperationsRepository.getStaffDirectory(businessIds);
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
