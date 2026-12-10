/**
 * AdvisorService - Servicio Unificado de Asesores & Notificaciones (Supabase Native)
 * =========================================================================
 * Maneja alertas en memoria, HUD Toasts, diagnósticos y persistencia paginada
 * en 'public.notifications' con respaldo local en LocalDriver si el RPC no está desplegado.
 * =========================================================================
 */
import { BaseClient } from '../api/BaseClient.js';
import { ENDPOINTS } from '../api/endpoint.js';
import { sessionState } from '../state/session.js';
import { eventBus } from '../eventBus/index.js';
import { getSupabase, supabase } from '../config/supabase.js';
import { ENV } from '../config/environment.js';
import { LocalDriver } from '../storage/drivers/LocalDriver.js';
import { Logger } from '../../shared/utils/logger.js';
import { subscribeAdvisorRealtime } from './advisor-realtime.js';

const EMAIL_CONFIG = { SERVICE_ID: ENV.EMAILJS.SERVICE_ID, TEMPLATE_ID: ENV.EMAILJS.TEMPLATE_ID, PUBLIC_KEY: ENV.EMAILJS.PUBLIC_KEY };
const emailClient = new BaseClient(ENDPOINTS.SERVICES.NOTIFICATIONS.EMAILJS);
const PAGE_SIZE = 30;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const AdvisorService = {
    _notifications: [], _initialized: false, _cleanups: [], _epoch: 0,
    _hasMore: false, _loadingMore: false, _rpcUnavailable: false, _localReadIds: new Set(),
    _realtimeChannel: null, _lastLoadedUid: null,

    _getClient() { return getSupabase() || supabase; },

    init() {
        if (this._initialized) return;
        this._initialized = true;
        this._epoch++;
        const currentEpoch = this._epoch;

        Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', icon: '🛡️', message: 'Servicio de Asesores iniciado (Supabase)' });

        const onPush = (data) => this.addNotification(data);
        const onClear = () => this.clearNotifications();
        const onMark = (payload) => {
            const id = typeof payload === 'object' && payload !== null ? (payload.id || payload.target) : payload;
            if (id) this.markAsRead(id);
        };

        const unsubSession = sessionState.subscribe((state) => {
            if (!this._initialized) return;
            const uid = state.user?.uid || null;
            if (uid && uid !== this._lastLoadedUid) {
                this.loadRemoteNotifications(this._epoch);
            } else if (!uid && this._lastLoadedUid) {
                this._lastLoadedUid = null;
                this._notifications = [];
                this._emitUpdated();
            }
        });

        this._cleanups.push(
            unsubSession,
            eventBus.on('advisors:push', onPush),
            eventBus.on('advisors:clear', onClear),
            eventBus.on('advisors:mark_as_read', onMark),
            eventBus.on('notifications:push', onPush),
            eventBus.on('notifications:clear', onClear),
            eventBus.on('notifications:mark_as_read', onMark)
        );

        this.loadRemoteNotifications(currentEpoch);
        this._realtimeChannel = subscribeAdvisorRealtime(this._getClient(), this, currentEpoch);
    },

    destroy() {
        this._epoch++;
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        if (this._realtimeChannel) {
            try { this._getClient()?.removeChannel?.(this._realtimeChannel); } catch { /* absorb */ }
            this._realtimeChannel = null;
        }
        this._notifications = [];
        this._localReadIds.clear();
        this._lastLoadedUid = null;
        this._initialized = false;
    },

    _emitUpdated() {
        eventBus.emit('notifications:updated', this._notifications);
        eventBus.emit('advisors:updated', this._notifications);
    },

    async _loadLocalReadSet(uid) {
        if (!uid) return;
        try {
            const stored = await new LocalDriver().get(`advisors_read_${uid}`);
            if (Array.isArray(stored)) {
                stored.forEach(id => this._localReadIds.add(String(id)));
            }
        } catch { /* absorb */ }
    },

    async _persistLocalReadId(uid, id) {
        if (!uid || !id) return;
        this._localReadIds.add(String(id));
        try {
            await new LocalDriver().set(`advisors_read_${uid}`, Array.from(this._localReadIds).slice(-200));
        } catch { /* absorb */ }
    },

    _mapRemoteRow(item, uid) {
        const readBy = Array.isArray(item.read_by) ? [...item.read_by] : [];
        if (uid && this._localReadIds.has(String(item.id)) && !readBy.includes(uid)) {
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
    },

    async loadRemoteNotifications(epoch = this._epoch) {
        const uid = sessionState.get().user?.uid || null;
        this._lastLoadedUid = uid;
        await this._loadLocalReadSet(uid);
        try {
            const client = this._getClient();
            const { data, error } = await client
                .from('notifications')
                .select('*')
                .order('created_at', { ascending: false })
                .range(0, PAGE_SIZE - 1);

            if (!this._initialized || this._epoch !== epoch) return;
            if (error) {
                Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Advertencia cargando avisos', data: error.message });
                return;
            }

            const rows = Array.isArray(data) ? data : [];
            this._hasMore = rows.length === PAGE_SIZE;
            this._notifications = rows.map(item => this._mapRemoteRow(item, uid));
            this._emitUpdated();
        } catch (err) {
            if (!this._initialized || this._epoch !== epoch) return;
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Error al conectar con Supabase', data: err.message });
        }
    },

    async loadMoreRemoteNotifications() {
        if (!this._hasMore || this._loadingMore) return [];
        this._loadingMore = true;
        const epoch = this._epoch;
        const from = this._notifications.length;
        const uid = sessionState.get().user?.uid || null;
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
            const mapped = rows.map(item => this._mapRemoteRow(item, uid));
            const existingIds = new Set(this._notifications.map(n => String(n.id)));
            mapped.forEach(m => { if (!existingIds.has(String(m.id))) this._notifications.push(m); });
            this._emitUpdated();
            return mapped;
        } finally {
            this._loadingMore = false;
        }
    },

    hasMore() { return this._hasMore; },
    getNotifications() { return this._notifications; },

    async clearNotifications() {
        const currentUid = sessionState.get().user?.uid;
        if (!currentUid) return;
        const unread = this._notifications.filter(n => !n.read_by?.includes(currentUid));
        await Promise.all(unread.map(n => this.markAsRead(n.id)));
    },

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
        this._emitUpdated();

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
                    metadata: newNotif.metadata
                })
                .select()
                .single();

            if (!error && data) {
                newNotif.id = data.id;
                this._emitUpdated();
            }
        } catch (err) {
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Persistencia remota en cola local', data: err.message });
        }
    },

    async markAsRead(target) {
        const currentUid = sessionState.get().user?.uid;
        const notifId = typeof target === 'object' && target !== null
            ? (target.id || target.notificationId || target.target)
            : target;

        if (notifId === null || notifId === undefined) return;
        const cleanId = String(notifId).trim();
        const notif = this._notifications.find(n => String(n.id) === cleanId);
        if (!notif) return;

        if (!Array.isArray(notif.read_by)) notif.read_by = [];
        if (!currentUid || notif.read_by.includes(currentUid)) return;

        notif.read_by.push(currentUid);
        await this._persistLocalReadId(currentUid, cleanId);
        this._emitUpdated();

        if (this._rpcUnavailable || !UUID_RE.test(cleanId)) return;

        const client = this._getClient();
        try {
            const { error } = await client.rpc('mark_notification_read', {
                p_notification_id: String(notif.id)
            });
            if (!error) return;
            this._rpcUnavailable = true;
            Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Lectura guardada localmente (RPC mark_notification_read pendiente en Supabase)' });
        } catch {
            this._rpcUnavailable = true;
        }
    },

    async sendEmail(templateParams) {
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
    },

    async sendOTP(email, name, otpCode) {
        Logger.info({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: `Enviando código OTP a ${email}` });
        try {
            await this.sendEmail({
                to_email: email,
                to_name: name || 'Usuario',
                otp_code: otpCode,
                message: `Su código de verificación BUSA-I es: ${otpCode}`
            });
        } catch (e) {
            Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorService', message: 'Aviso en entrega de correo OTP', data: e?.message || e });
        }
        eventBus.emit('advisors:push', {
            title: 'Código OTP Generado',
            message: `Código de acceso para ${email}: ${otpCode}`,
            type: 'info'
        });
        return true;
    }
};

export default AdvisorService;
