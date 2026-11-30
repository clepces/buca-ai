/**
 * AdvisorService - Servicio Unificado de Asesores y Alertas Inteligentes (Supabase Native)
 * =========================================================================
 * Evolución del antiguo NotificationService. Maneja:
 * 1. Alertas locales en memoria con deduplicación inteligente.
 * 2. Eventos visuales (HUD Toasts) vía eventBus.
 * 3. Persistencia en 'public.notifications' con patrón 'read_by: uuid[]'.
 * 4. Paginación incremental (.range) para Supabase Free Tier.
 * 5. Fallback seguro cuando RPC mark_notification_read no existe (404).
 * =========================================================================
 */
import { sessionState } from '../state/session.js';
import { eventBus } from '../eventBus/index.js';
import { getSupabase, supabase } from '../config/supabase.js';
import { Logger } from '../../shared/utils/logger.js';
import { sendEmail, sendOTP as _sendOTP } from './advisor-email.js';

const PAGE_SIZE = 30;

export const AdvisorService = {
    _notifications: [],
    _initialized: false,
    _cleanups: [],
    _epoch: 0,
    _hasMore: false,
    _loadingMore: false,
    _rpcAvailable: true,

    _getClient() {
        return getSupabase() || supabase;
    },

    init() {
        if (this._initialized) return;
        this._initialized = true;
        this._epoch++;
        const currentEpoch = this._epoch;

        Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '🔄', message: 'Sincronización en tiempo real iniciada (Supabase)' });

        this._cleanups.push(
            eventBus.on('notifications:push', (data) => this.addNotification(data)),
            eventBus.on('advisors:push', (data) => this.addNotification(data)),
            eventBus.on('notifications:clear', () => this.clearNotifications()),
            eventBus.on('notifications:mark_as_read', (payload) => {
                const id = typeof payload === 'object' && payload !== null ? (payload.id || payload.target) : payload;
                if (id) this.markAsRead(id);
            })
        );

        this.loadRemoteNotifications(currentEpoch);
    },

    destroy() {
        this._epoch++;
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        this._notifications = [];
        this._initialized = false;
    },

    _mapRemoteRow(item) {
        return {
            id: item.id,
            title: item.title,
            message: item.message,
            type: item.type || 'info',
            timestamp: item.created_at || null,
            time: new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            read_by: Array.isArray(item.read_by) ? item.read_by : [],
            metadata: item.metadata && typeof item.metadata === 'object' ? item.metadata : {},
            author_id: item.user_id || 'system',
            target_tenant: item.tenant_id || null
        };
    },

    /**
     * Carga las notificaciones existentes desde Supabase (paginadas con .range).
     */
    async loadRemoteNotifications(epoch = this._epoch) {
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('notifications')
                .select('*')
                .order('created_at', { ascending: false })
                .range(0, PAGE_SIZE - 1);

            if (!this._initialized || this._epoch !== epoch) return;

            if (error) {
                Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '⚠️', message: 'Advertencia cargando notificaciones', data: error.message });
                return;
            }

            const rows = Array.isArray(data) ? data : [];
            this._hasMore = rows.length === PAGE_SIZE;
            this._notifications = rows.map(item => this._mapRemoteRow(item));
            eventBus.emit('notifications:updated', this._notifications);
        } catch (err) {
            if (!this._initialized || this._epoch !== epoch) return;
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '⚠️', message: 'Error al conectar con Supabase', data: err.message });
        }
    },

    async loadMoreRemoteNotifications() {
        if (!this._hasMore || this._loadingMore) return [];
        this._loadingMore = true;
        const epoch = this._epoch;
        const from = this._notifications.length;
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('notifications')
                .select('*')
                .order('created_at', { ascending: false })
                .range(from, from + PAGE_SIZE - 1);

            if (!this._initialized || this._epoch !== epoch || error) return [];
            const rows = Array.isArray(data) ? data : [];
            this._hasMore = rows.length === PAGE_SIZE;
            const mapped = rows.map(item => this._mapRemoteRow(item));
            const existingIds = new Set(this._notifications.map(n => String(n.id)));
            mapped.forEach(m => { if (!existingIds.has(String(m.id))) this._notifications.push(m); });
            eventBus.emit('notifications:updated', this._notifications);
            return mapped;
        } finally {
            this._loadingMore = false;
        }
    },

    hasMore() {
        return this._hasMore;
    },

    /**
     * Agrega una notificación con Dual-Dispatch (HUD visual + persistencia remota).
     */
    async addNotification(notification) {
        const user = sessionState.get().user;
        const title = notification.title || 'Alerta del Sistema';
        const message = notification.message || '';
        const type = notification.type || 'info';

        const isDuplicate = this._notifications.some(n =>
            n.title === title &&
            n.message === message &&
            (!user?.uid || !n.read_by?.includes(user.uid))
        );
        if (isDuplicate) return;

        eventBus.emit('ui:notification_hud', { message, type, title });

        const newNotif = {
            id: 'notif_' + Date.now(),
            title,
            message,
            type,
            timestamp: new Date().toISOString(),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            read_by: [],
            metadata: notification.metadata && typeof notification.metadata === 'object' ? notification.metadata : {},
            author_id: user?.uid || 'system',
            target_tenant: sessionState.get().tenantId || null
        };

        this._notifications.unshift(newNotif);
        eventBus.emit('notifications:updated', this._notifications);

        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('notifications')
                .insert({
                    title,
                    message,
                    type,
                    tenant_id: sessionState.get().tenantId || null,
                    user_id: user?.uid || null,
                    read_by: [],
                    metadata: notification.metadata || {}
                })
                .select()
                .single();

            if (!error && data) {
                newNotif.id = data.id;
            }
        } catch (err) {
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '⚠️', message: 'Persistencia remota en cola local', data: err.message });
        }
    },

    /**
     * Marca una notificación como leída. Intenta RPC, con fallback a UPDATE directo si 404.
     */
    async markAsRead(target) {
        const user = sessionState.get().user;
        const currentUid = user?.uid;

        const notifId = typeof target === 'object' && target !== null
            ? (target.id || target.notificationId || target.target)
            : target;

        if (notifId === null || notifId === undefined) return;
        const cleanId = String(notifId).trim();

        const notif = this._notifications.find(n => String(n.id) === cleanId);
        if (notif) {
            if (!Array.isArray(notif.read_by)) notif.read_by = [];
            if (currentUid && !notif.read_by.includes(currentUid)) {
                notif.read_by.push(currentUid);
                eventBus.emit('notifications:updated', this._notifications);

                // Intentar RPC primero, fallback a UPDATE directo si 404
                if (this._rpcAvailable) {
                    try {
                        const client = this._getClient();
                        const { error } = await client.rpc('mark_notification_read', {
                            p_notification_id: String(notif.id)
                        });
                        if (error) {
                            if (error.code === 'PGRST202' || error.message?.includes('404') || error.message?.includes('not found')) {
                                this._rpcAvailable = false;
                                Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: 'ℹ️', message: 'RPC mark_notification_read no disponible, usando fallback UPDATE directo.' });
                                await this._markAsReadFallback(notif, currentUid);
                            } else {
                                Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '⚠️', message: 'Advertencia en RPC mark_notification_read', data: error.message });
                            }
                        }
                    } catch (_e) {
                        this._rpcAvailable = false;
                        await this._markAsReadFallback(notif, currentUid);
                    }
                } else {
                    await this._markAsReadFallback(notif, currentUid);
                }
            }
        }
    },

    /**
     * Fallback: actualiza read_by directamente en la tabla si el RPC no existe.
     */
    async _markAsReadFallback(notif, uid) {
        try {
            const client = this._getClient();
            const { data: current } = await client
                .from('notifications')
                .select('read_by')
                .eq('id', notif.id)
                .single();

            const readBy = Array.isArray(current?.read_by) ? current.read_by : [];
            if (!readBy.includes(uid)) {
                readBy.push(uid);
                await client
                    .from('notifications')
                    .update({ read_by: readBy })
                    .eq('id', notif.id);
            }
        } catch (err) {
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '⚠️', message: 'Fallback markAsRead falló', data: err.message });
        }
    },

    sendEmail,

    async sendOTP(email, name, otpCode) {
        return _sendOTP(email, name, otpCode, (data) => eventBus.emit('advisors:push', data));
    },

    getNotifications() {
        return this._notifications;
    },

    async clearNotifications() {
        const user = sessionState.get().user;
        const currentUid = user?.uid;
        if (!currentUid) return;

        const unread = this._notifications.filter(n => !n.read_by?.includes(currentUid));
        await Promise.all(unread.map(n => this.markAsRead(n.id)));
    }
};

/** @deprecated Use AdvisorService directamente. Alias de retrocompatibilidad temporal. */
export const NotificationService = AdvisorService;

export default AdvisorService;
