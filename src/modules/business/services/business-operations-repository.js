/**
 * business-operations-repository - Operaciones ERP de Staff, Bitácora y Cajas POS
 * =========================================================================
 * Complemento modular de BusinessRepository (límite <= 300 líneas).
 * Aplica $0.00 Cost Guard (.range() / .limit()) y RPCs SECURITY DEFINER.
 * =========================================================================
 */
import { getSupabase } from '@/core/config/supabase.js';
import { Logger } from '@/shared/utils/logger.js';

export const BusinessOperationsRepository = {
    _getClient() {
        return getSupabase();
    },

    async getStaffDirectory(businessIds = []) {
        if (!Array.isArray(businessIds) || businessIds.length === 0) return [];
        const client = this._getClient();
        try {
            const { data, error } = await client.rpc('get_business_staff_directory', { p_business_ids: businessIds });
            if (!error && Array.isArray(data)) return data;
        } catch {
            // Fallback silencioso si la RPC aún no ha sido desplegada
        }
        try {
            const { data, error } = await client
                .from('staff')
                .select('*')
                .in('business_id', businessIds)
                .limit(50);
            if (error) return [];
            return data || [];
        } catch {
            return [];
        }
    },

    async updateStaffStatus(staffId, status) {
        if (!staffId) throw new Error('Staff ID required');
        const nextStatus = status === 'suspended' ? 'suspended' : 'active';
        const client = this._getClient();
        const { data, error } = await client
            .from('staff')
            .update({ status: nextStatus, updated_at: new Date().toISOString() })
            .eq('id', staffId)
            .select()
            .single();
        if (error) {
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessOperationsRepository', message: 'Error actualizando estado de staff.', data: error.message });
            throw error;
        }
        return data;
    },

    async inviteStaffMember(businessId, email, role = 'worker') {
        if (!businessId || !email) throw new Error('Business ID y correo requeridos');
        const client = this._getClient();
        const { data, error } = await client.rpc('invite_staff_member', {
            p_business_id: businessId,
            p_email: String(email).trim().toLowerCase(),
            p_role: String(role || 'worker').trim().toLowerCase()
        });
        if (error) {
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'BusinessOperationsRepository', message: 'Error invitando miembro de staff.', data: error.message });
            throw error;
        }
        return data;
    },

    async getActivityLog(businessId, page = 0, pageSize = 20) {
        if (!businessId) return [];
        const from = Math.max(0, page * pageSize);
        const to = from + pageSize - 1;
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('activity_log')
                .select('id, tenant_id, user_id, action, title, details, category, created_at')
                .eq('tenant_id', businessId)
                .order('created_at', { ascending: false })
                .range(from, to);
            if (error) return [];
            return data || [];
        } catch {
            return [];
        }
    },

    async getPosTerminals(businessIds = []) {
        if (!Array.isArray(businessIds) || businessIds.length === 0) return [];
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('pos_terminals')
                .select('id, business_id, code, name, invoice_prefix, invoice_next_number, status, last_z_close_at, created_at')
                .in('business_id', businessIds)
                .order('created_at', { ascending: true })
                .limit(50);
            if (error) return [];
            return data || [];
        } catch {
            return [];
        }
    },

    async createPosTerminal({ businessId, code, name, invoicePrefix = 'FAC-', invoiceNextNumber = 1 }) {
        if (!businessId || !code || !name) throw new Error('Unidad, código y nombre de caja son obligatorios.');
        const client = this._getClient();
        const { data, error } = await client
            .from('pos_terminals')
            .insert({
                business_id: businessId,
                code: String(code).trim().toUpperCase(),
                name: String(name).trim(),
                invoice_prefix: String(invoicePrefix || 'FAC-').trim().toUpperCase(),
                invoice_next_number: Math.max(1, Number(invoiceNextNumber) || 1),
                status: 'closed'
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async updatePosTerminalStatus(terminalId, nextStatus) {
        if (!terminalId) throw new Error('Terminal ID required');
        const status = ['open', 'closed', 'paused'].includes(nextStatus) ? nextStatus : 'closed';
        const patch = { status, updated_at: new Date().toISOString() };
        if (status === 'closed') patch.last_z_close_at = new Date().toISOString();
        const client = this._getClient();
        const { data, error } = await client
            .from('pos_terminals')
            .update(patch)
            .eq('id', terminalId)
            .select()
            .single();
        if (error) throw error;
        return data;
    }
};

export default BusinessOperationsRepository;
