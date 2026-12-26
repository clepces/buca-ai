/**
 * @fileoverview BusinessHub Component (Módulo de Negocios)
 * @module modules/business/components/BusinessHub
 * @description Gestión de unidades de negocio conectadas a Supabase con display_cache.
 */

import { escapeHTML } from '@/shared/utils/security.js';
import { BusinessCommandCenterModal } from './command-center/command-center-modal.js';
import { eventBus } from '@/core/eventBus/index.js';
import { businessService } from '@/modules/workspace/services/BusinessService.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';
import { Logger } from '@/shared/utils/logger.js';
import { TelemetryService } from '@/core/services/telemetry-service.js';

export const BusinessHub = {
    _items: [],
    _isLoading: true,
    _currentFilter: 'all',
    _eventUnsubs: [],
    _sectionEl: null,
    _clickHandler: null,

    render() {
        return `
            <section class="ws-section ws-business-hub mb-4" id="business-hub-section">
                <div class="section-header d-flex justify-content-between align-items-center mb-3">
                    <h2 class="section-title h6 fw-bold mb-0 text-main d-flex align-items-center gap-2">
                        <i class="bi bi-briefcase-fill text-primary"></i> Mis Negocios
                    </h2>
                    
                    <div class="d-flex align-items-center gap-3">
                        <div class="carousel-arrows d-flex gap-1">
                            <button type="button" class="nav-arrow-sm" id="hub-prev" title="Desplazar Izquierda"><i class="bi bi-chevron-left"></i></button>
                            <button type="button" class="nav-arrow-sm" id="hub-next" title="Desplazar Derecha"><i class="bi bi-chevron-right"></i></button>
                        </div>
                        <button type="button" class="btn-link-action" id="btn-open-command-center">
                            Ver todos <i class="bi bi-arrow-up-right-square ms-1"></i>
                        </button>
                    </div>
                </div>
                
                <div class="hub-compact-wrapper">
                    <div class="hub-scroll-container" id="hub-scroll-container">
                        ${this.renderCards()}
                    </div>
                </div>
            </section>
        `;
    },

    renderCards() {
        if (this._isLoading) {
            return `
                <div class="hub-card-compact d-flex align-items-center justify-content-center p-3 opacity-75">
                    <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                    <span class="small text-muted">Sincronizando con Supabase...</span>
                </div>
                <div class="hub-card-compact add-new clickable" data-action="business:open_create">
                    <div class="add-icon"><i class="bi bi-plus-lg"></i></div>
                    <span>Nueva Unidad</span>
                </div>
            `;
        }

        if (this._items.length === 0) {
            return `
                <div class="hub-empty-state d-flex align-items-center p-3 rounded-4 glass-surface border-glass shadow-lg">
                    <div class="hub-icon-box p-2.5 rounded-3 me-3 d-flex align-items-center justify-content-center shadow-2xs">
                        <i class="bi bi-buildings fs-5"></i>
                    </div>
                    <div class="flex-grow-1">
                        <h6 class="mb-0 fw-bold small text-main">Sin unidades registradas</h6>
                        <span class="x-small text-muted">Haga clic en "+" para dar de alta su primera empresa real</span>
                    </div>
                </div>
                
                <div class="hub-card-compact add-new clickable" data-action="business:open_create">
                    <div class="add-icon"><i class="bi bi-plus-lg"></i></div>
                    <span>Nueva Unidad</span>
                </div>
            `;
        }

        return `
            ${this._items.map(b => this.renderCompactCard(b)).join('')}
            
            <div class="hub-card-compact add-new clickable" data-action="business:open_create">
                <div class="add-icon"><i class="bi bi-plus-lg"></i></div>
                <span>Nueva Unidad</span>
            </div>
        `;
    },

    renderCompactCard(business) {
        const { name, type, status = 'Active', membership_type = 'owner' } = business;
        const isWarning = String(status).toLowerCase() === 'warning';
        const isOwner = membership_type === 'owner';
        const safePayload = escapeHTML(JSON.stringify({ id: business.id }));
        const safeId = escapeHTML(String(business.id));
        
        return `
            <div class="hub-card-compact glass-surface clickable" data-action="business:enter" data-id="${safeId}" data-payload="${safePayload}">
                <div class="card-status-line ${isWarning ? 'bg-warning' : 'bg-success'}"></div>
                <div class="card-content">
                    <div class="d-flex justify-content-between align-items-start mb-1">
                        <span class="card-type text-truncate small fw-bold text-muted">${escapeHTML(type)}</span>
                        <span class="badge ${isOwner ? 'bg-primary-subtle text-primary' : 'bg-info-subtle text-info'} rounded-pill card-badge-role">
                            ${isOwner ? 'OWNER' : 'WORKER'}
                        </span>
                    </div>
                    <h3 class="card-name text-truncate h6 fw-bold" title="${escapeHTML(name)}">${escapeHTML(name)}</h3>
                    <div class="card-meta d-flex justify-content-between align-items-center mt-2">
                        <span class="x-small text-muted"><i class="bi bi-geo-alt me-1"></i>${escapeHTML(business.location || 'Venezuela')}</span>
                        <span class="badge ${isWarning ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'} font-monospace card-badge-status">${isWarning ? 'Alerta' : 'Activo'}</span>
                    </div>
                </div>
            </div>
        `;
    },

    async loadBusinesses() {
        try {
            const res = await businessService.getUserBusinesses(null, this._currentFilter);
            if (res.success) {
                this._items = res.data || [];
                const total = this._items.length;
                const activeCount = this._items.filter((b) => String(b.status || 'active').toLowerCase() === 'active').length;
                const otherCount = Math.max(0, total - activeCount);
                TelemetryService.publish({
                    id: 'business.units',
                    domain: 'business',
                    title: 'Unidades Comerciales',
                    icon: 'bi-buildings',
                    badgeText: total > 0 ? `${activeCount} activas` : 'Sin unidades',
                    badgeTone: activeCount > 0 ? 'success' : 'neutral',
                    splitBar: total > 0
                        ? [{ pct: Math.round((activeCount / total) * 100), tone: 'success' }, ...(otherCount ? [{ pct: Math.round((otherCount / total) * 100), tone: 'warning' }] : [])]
                        : [{ pct: 100, tone: 'neutral' }],
                    legend: [
                        { tone: 'success', label: `${activeCount} Activas` },
                        ...(otherCount ? [{ tone: 'warning', label: `${otherCount} Pausadas` }] : [])
                    ],
                    scope: { surfaces: ['workspace-strip', 'command-center'] },
                    variants: [{ label: 'Unidades', value: `${activeCount} de ${total || 0}`, sub: 'Comercios vinculados' }],
                    actionsBySurface: { 'workspace-strip': { label: 'Gestionar', event: 'business:open_command_center', icon: 'bi-arrow-up-right' } }
                });
            }
        } catch (err) {
            Logger.error({ layer: 'UI', role: 'CLASS', target: 'BusinessHub', message: 'Error cargando negocios del usuario.', data: err?.message || err });
        } finally {
            this._isLoading = false;
            const container = $id('hub-scroll-container');
            if (container) {
                $mount(container, this.renderCards());
            }
        }
    },

    init() {
        const section = $id('business-hub-section');
        if (!section || section._bucaInit) return;
        section._bucaInit = true;
        this._sectionEl = section;

        this.loadBusinesses();

        // Limpieza previa si existían suscripciones
        this._eventUnsubs.forEach(unsub => { if (typeof unsub === 'function') unsub(); });
        this._eventUnsubs = [];

        this._eventUnsubs.push(
            eventBus.on('workspace:business_created', () => { this._isLoading = true; this.loadBusinesses(); }),
            eventBus.on('business:registered', () => { this._isLoading = true; this.loadBusinesses(); }),
            eventBus.on('workspace:refresh_data', () => { this.loadBusinesses(); }),
            eventBus.on('business:toggle_view', () => { this.toggleView(); }),
            eventBus.on('auth:login-success', () => { businessService.clearCache(); this._isLoading = true; this.loadBusinesses(); }),
            eventBus.on('workspace:filter_context', (payload = {}) => {
                const filter = payload?.filter || payload?.context || 'all';
                this._currentFilter = filter === 'properties' ? 'owner' : (filter === 'collaborations' ? 'worker' : 'all');
                this._isLoading = true;
                this.loadBusinesses();
            })
        );

        this._clickHandler = (e) => {
            const prev = e.target.closest('#hub-prev');
            const next = e.target.closest('#hub-next');
            const container = section.querySelector('#hub-scroll-container');

            if (prev && container) {
                container.scrollBy({ left: -220, behavior: 'smooth' });
                return;
            }
            if (next && container) {
                container.scrollBy({ left: 220, behavior: 'smooth' });
                return;
            }

            const btnFull = e.target.closest('#btn-open-command-center');
            if (btnFull) {
                BusinessCommandCenterModal.show('units');
            }
        };

        $on(section, 'click', this._clickHandler);
    },

    toggleView() {
        const container = this._sectionEl?.querySelector('#hub-scroll-container') || document.getElementById('hub-scroll-container');
        if (!container) return;
        this._isGridMode = !this._isGridMode;
        container.classList.toggle('hub-grid-mode', this._isGridMode);
        try { localStorage.setItem('buca_ws_hub_grid_v1', String(this._isGridMode)); } catch { /* absorb */ }
        document.querySelectorAll('[data-action="workspace:toggle_view_mode"]').forEach((btn) => {
            btn.classList.toggle('active', this._isGridMode);
            btn.setAttribute('aria-pressed', String(this._isGridMode));
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.toggle('bi-grid-fill', !this._isGridMode);
                icon.classList.toggle('bi-layout-three-columns', this._isGridMode);
            }
        });
    },

    /**
     * Limpieza completa del ciclo de vida para prevenir fugas de memoria
     */
    destroy() {
        if (this._sectionEl && this._clickHandler) {
            this._sectionEl.removeEventListener('click', this._clickHandler);
            delete this._sectionEl._bucaInit;
            this._sectionEl = null;
            this._clickHandler = null;
        }

        if (Array.isArray(this._eventUnsubs)) {
            this._eventUnsubs.forEach(unsub => {
                if (typeof unsub === 'function') unsub();
            });
            this._eventUnsubs = [];
        }

        this._items = [];
        this._isLoading = true;
    }
};

export default BusinessHub;
