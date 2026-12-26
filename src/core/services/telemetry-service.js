/**
 * @fileoverview telemetry-service - Servicio universal de telemetría adaptativa (Lógica Hueca).
 * @module core/services/telemetry-service
 */
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { LocalDriver } from '@/core/storage/drivers/LocalDriver.js';
import { $mount, $on, $ } from '@/shared/utils/dom.js';
import { renderTelemetryCard, renderTelemetrySlot } from '@/shared/ui/templates/ui-telemetry-card.js';
import { bindTelemetrySparklines } from '@/shared/ui/templates/ui-telemetry-sparkline.js';
import { animateCounterText } from '@/shared/utils/counter-animator.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { escapeHTML } from '@/shared/utils/security.js';

const PREFS_KEY_PREFIX = 'telemetry_prefs_';

class TelemetryServiceImpl {
    constructor() {
        this._metrics = new Map();
        this._storage = new LocalDriver();
        this._prefs = {};
        this._prefsLoadedFor = null;
        this._slots = new Map();
    }

    async _ensurePrefs() {
        const uid = sessionState.get().user?.uid || 'anon';
        if (this._prefsLoadedFor === uid) return;
        this._prefsLoadedFor = uid;
        try {
            const saved = await this._storage.get(`${PREFS_KEY_PREFIX}${uid}`);
            this._prefs = (saved && typeof saved === 'object') ? saved : {};
        } catch {
            this._prefs = {};
        }
    }

    async _savePrefs() {
        const uid = sessionState.get().user?.uid || 'anon';
        try {
            await this._storage.set(`${PREFS_KEY_PREFIX}${uid}`, this._prefs);
        } catch { /* absorb */ }
    }

    _getTenantKey() {
        return sessionState.get().tenantId || 'global';
    }

    publish(metricOrList) {
        const list = Array.isArray(metricOrList) ? metricOrList : [metricOrList];
        const touchedDomains = new Set();

        for (const item of list) {
            if (!item?.id) continue;
            const prev = this._metrics.get(item.id);
            const activeIdx = typeof prev?.activeIdx === 'number'
                ? prev.activeIdx
                : (typeof item.defaultIdx === 'number' ? item.defaultIdx : (typeof item.activeIdx === 'number' ? item.activeIdx : 0));
            this._metrics.set(item.id, { ...item, activeIdx });
            if (item.domain) touchedDomains.add(item.domain);
        }

        this._refreshMountedSlots(touchedDomains);
        eventBus.emit('telemetry:updated', { domains: Array.from(touchedDomains) });
    }

    getMetric(id) {
        return this._metrics.get(id) || null;
    }

    getSnapshot(domain = null) {
        const all = Array.from(this._metrics.values());
        return domain ? all.filter(m => m.domain === domain) : all;
    }

    isTargetEnabled(id, surface) {
        const metric = this._metrics.get(id);
        if (!metric) return false;
        if (Array.isArray(metric.scope?.surfaces) && !metric.scope.surfaces.includes(surface)) {
            return false;
        }
        const tenantKey = this._getTenantKey();
        const hiddenMap = this._prefs[tenantKey]?.hiddenBySurface?.[surface] || [];
        return !hiddenMap.includes(id);
    }

    async setTargetEnabled(ids, surface, enabled) {
        await this._ensurePrefs();
        const idList = Array.isArray(ids) ? ids : [ids];
        const tenantKey = this._getTenantKey();
        if (!this._prefs[tenantKey]) this._prefs[tenantKey] = { hiddenBySurface: {} };
        if (!this._prefs[tenantKey].hiddenBySurface) this._prefs[tenantKey].hiddenBySurface = {};

        const current = new Set(this._prefs[tenantKey].hiddenBySurface[surface] || []);
        for (const id of idList) {
            if (enabled) current.delete(id);
            else current.add(id);
        }
        this._prefs[tenantKey].hiddenBySurface[surface] = Array.from(current);
        await this._savePrefs();
        this._refreshMountedSlots();
        eventBus.emit('telemetry:visibility_changed', { ids: idList, surface, enabled });
    }

    getMetricsForSlot({ surface = 'workspace-strip', domain = null, ids = null } = {}) {
        let list = Array.from(this._metrics.values());
        if (domain) list = list.filter(m => m.domain === domain);
        if (Array.isArray(ids) && ids.length) {
            const set = new Set(ids);
            list = list.filter(m => set.has(m.id));
        }
        return list.filter(m => this.isTargetEnabled(m.id, surface));
    }

    async mountSlot({ container, surface = 'workspace-strip', domain = null, ids = null, density = 'strip', showActions = true, emptyText, signal } = {}) {
        if (!container) return;
        await this._ensurePrefs();
        if (signal?.aborted) return;

        const cfg = { container, surface, domain, ids, density, showActions, emptyText };
        this._slots.set(container, cfg);
        this._renderSlot(cfg);

        const cleanup = () => this._slots.delete(container);
        if (signal) signal.addEventListener('abort', cleanup, { once: true });

        $on(container, 'click', (e) => {
            const navBtn = e.target.closest('[data-tel-dir]');
            if (navBtn) {
                this.cycleVariant(navBtn.dataset.telId, navBtn.dataset.telDir, cfg);
                return;
            }
            const actionBtn = e.target.closest('[data-tel-action]');
            if (actionBtn) {
                const metric = this._metrics.get(actionBtn.dataset.telAction);
                const action = (metric?.actionsBySurface && metric.actionsBySurface[surface]) || metric?.action;
                if (action?.event) {
                    eventBus.emit(action.event, { ...(action.payload || {}), metricId: metric.id, surface });
                }
            }
        }, { signal });

        bindTelemetrySparklines(container, signal);
    }

    cycleVariant(metricId, dir = 'next', slotCfg = null) {
        const metric = this._metrics.get(metricId);
        if (!metric || !Array.isArray(metric.variants) || metric.variants.length <= 1) return;
        const len = metric.variants.length;
        metric.activeIdx = dir === 'prev'
            ? (metric.activeIdx - 1 + len) % len
            : (metric.activeIdx + 1) % len;

        if (slotCfg?.container) {
            const cardEl = $(`[data-telemetry-id="${metricId}"]`, slotCfg.container);
            if (cardEl) {
                const prevText = cardEl.querySelector('[data-tel-value]')?.textContent || '';
                const wrapper = document.createElement('div');
                $mount(wrapper, renderTelemetryCard(metric, slotCfg));
                const nextCard = wrapper.firstElementChild;
                if (nextCard) {
                    cardEl.replaceWith(nextCard);
                    const valEl = nextCard.querySelector('[data-tel-value]');
                    if (valEl && prevText) {
                        const finalText = valEl.textContent;
                        valEl.textContent = prevText;
                        animateCounterText(valEl, finalText);
                    }
                }
                return;
            }
        }
        this._refreshMountedSlots();
    }

    _renderSlot(cfg) {
        if (!cfg.container?.isConnected) {
            this._slots.delete(cfg.container);
            return;
        }
        const metrics = this.getMetricsForSlot(cfg);
        $mount(cfg.container, renderTelemetrySlot(metrics, cfg));
    }

    _refreshMountedSlots(domains = null) {
        for (const cfg of this._slots.values()) {
            if (!domains || !cfg.domain || domains.has(cfg.domain)) {
                this._renderSlot(cfg);
            }
        }
    }

    renderPinControl({ id = 'btn-toggle-ws-telemetry', metricIds = [], targetSurface = 'workspace-strip', title = 'Telemetría en Workspace', description = 'Muestra estas métricas en el tablero principal.' } = {}) {
        const enabled = metricIds.some(mId => this.isTargetEnabled(mId, targetSurface));
        const btn = renderButton({
            id,
            variant: enabled ? 'primary' : 'outline',
            size: 'xs',
            pill: true,
            iconLeft: enabled ? 'bi-check-circle-fill' : 'bi-pin',
            label: enabled ? 'Visible en Workspace' : 'Anclar a Workspace',
            attrs: {
                'data-telemetry-pin': metricIds.join(','),
                'data-telemetry-surface': targetSurface
            }
        });
        return `
            <div class="rate-card-surface d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div><strong class="d-block small text-main">${escapeHTML(title)}</strong><span class="x-small text-muted">${escapeHTML(description)}</span></div>
                ${btn}
            </div>
        `;
    }

    bindPinControls(container, { signal, onChange } = {}) {
        if (!container) return;
        $on(container, 'click', async (e) => {
            const btn = e.target.closest('[data-telemetry-pin]');
            if (!btn) return;
            const ids = (btn.dataset.telemetryPin || '').split(',').filter(Boolean);
            const surface = btn.dataset.telemetrySurface || 'workspace-strip';
            const next = !ids.some(id => this.isTargetEnabled(id, surface));
            await this.setTargetEnabled(ids, surface, next);
            if (typeof onChange === 'function') onChange({ ids, surface, enabled: next });
        }, { signal });
    }
}

export const TelemetryService = new TelemetryServiceImpl();
export default TelemetryService;
