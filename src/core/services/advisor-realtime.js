/**
 * @fileoverview advisor-realtime - Suscripción en vivo (Supabase Realtime) para public.notifications
 * @module core/services/advisor-realtime
 */
import { eventBus } from '../eventBus/index.js';
import { sessionState } from '../state/session.js';
import { Logger } from '../../shared/utils/logger.js';

export function subscribeAdvisorRealtime(client, service, epoch) {
    try {
        if (!client?.channel) return null;
        return client
            .channel('advisor-notifications-live')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, (payload) => {
                if (!service._initialized || service._epoch !== epoch) return;
                const uid = sessionState.get().user?.uid || null;

                if (payload.eventType === 'INSERT' && payload.new) {
                    const mapped = service._mapRemoteRow(payload.new, uid);
                    if (!service._notifications.some(n => String(n.id) === String(mapped.id))) {
                        service._notifications.unshift(mapped);
                        if (uid && !mapped.read_by?.includes(uid)) {
                            eventBus.emit('ui:notification_hud', {
                                title: mapped.title,
                                message: mapped.message,
                                type: mapped.type
                            });
                        }
                        service._emitUpdated();
                    }
                } else if (payload.eventType === 'UPDATE' && payload.new) {
                    const idx = service._notifications.findIndex(n => String(n.id) === String(payload.new.id));
                    if (idx !== -1) {
                        service._notifications[idx] = service._mapRemoteRow(payload.new, uid);
                        service._emitUpdated();
                    }
                } else if (payload.eventType === 'DELETE' && payload.old) {
                    service._notifications = service._notifications.filter(n => String(n.id) !== String(payload.old.id));
                    service._emitUpdated();
                }
            })
            .subscribe();
    } catch (err) {
        Logger.warn({ layer: 'SERVICE', role: 'CLASS', target: 'AdvisorRealtime', message: 'Realtime no disponible', data: err?.message });
        return null;
    }
}
