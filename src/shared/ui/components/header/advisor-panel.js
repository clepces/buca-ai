/**
 * @fileoverview advisor-panel - Centro de Asesoría y Diagnóstico Corporativo (Advisor Center)
 * @module shared/ui/components/header/advisor-panel
 */
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { AdvisorService } from '@/core/services/AdvisorService.js';
import { DrilldownMenu } from '@/shared/ui/components/drilldown-menu/drilldown-menu.js';
import { $id, $mount } from '@/shared/utils/dom.js';
import { buildLiveAdvisors } from './advisor-data.js';
import { renderAdvisorListView, renderAdvisorDetailView } from './advisor-panel-view.js';

export const AdvisorPanel = {
    _activeView: 'list',
    _selectedAdvisor: null,
    _filters: { category: new Set(), status: new Set(), severity: new Set() },
    _openFilter: null,
    _eventsBound: false,
    _cleanups: [],

    getAdvisors() {
        return buildLiveAdvisors(AdvisorService.getNotifications(), sessionState.get());
    },

    _initEvents() {
        if (this._eventsBound) return;
        this._eventsBound = true;

        this._cleanups.push(
            eventBus.on('advisor:show_detail', (payload) => this.showDetail(payload?.id)),
            eventBus.on('advisor:back_to_list', () => this.backToList()),
            eventBus.on('advisor:toggle_filter', (payload) => this.toggleFilter(payload?.filter)),
            eventBus.on('advisor:toggle_filter_option', (payload) => this.toggleFilterOption(payload?.type, payload?.value)),
            eventBus.on('advisor:clear_filter_group', (payload) => this.clearFilterGroup(payload?.type)),
            eventBus.on('advisor:clear_filters', () => this.clearFilters()),
            eventBus.on('advisor:copy_prompt_menu', (payload) => this._openPromptMenu(payload?.trigger)),
            eventBus.on('advisor:dismiss_popover', () => {
                if (this._openFilter) { this._openFilter = null; this.refresh(); }
            }),
            eventBus.on('notifications:updated', () => {
                if (this._selectedAdvisor?.isRemote) {
                    this._selectedAdvisor = this.getAdvisors().find(a => a.id === this._selectedAdvisor.id) || this._selectedAdvisor;
                }
                this.refresh();
            })
        );
    },

    destroy() {
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        this._eventsBound = false;
    },

    showDetail(id) {
        this._selectedAdvisor = this.getAdvisors().find(a => a.id === String(id)) || null;
        this._activeView = 'detail';
        this._openFilter = null;
        this.refresh();
    },

    backToList() {
        this._selectedAdvisor = null;
        this._activeView = 'list';
        this._openFilter = null;
        this.refresh();
    },

    toggleFilter(filterName) {
        this._openFilter = this._openFilter === filterName ? null : filterName;
        this.refresh();
    },

    toggleFilterOption(type, value) {
        const set = this._filters[type];
        if (!set) return;
        if (set.has(value)) set.delete(value);
        else set.add(value);
        this.refresh();
    },

    clearFilterGroup(type) {
        this._filters[type]?.clear();
        this._openFilter = null;
        this.refresh();
    },

    clearFilters() {
        this._filters.category.clear();
        this._filters.status.clear();
        this._filters.severity.clear();
        this._openFilter = null;
        this.refresh();
    },

    refresh() {
        const panel = $id('panel-advisor');
        if (!panel) return;
        $mount(panel, this._renderInner());
        panel.classList.toggle('has-open-popover', this._openFilter !== null);
    },

    async _copyPrompt(promptText) {
        try {
            if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(promptText);
            eventBus.emit('ui:notification_hud', { title: 'Prompt copiado', message: 'Contexto del aviso listo para pegar en tu asistente.', type: 'success' });
        } catch {
            eventBus.emit('ui:notification_hud', { title: 'Aviso', message: 'No se pudo acceder al portapapeles.', type: 'warning' });
        }
    },

    _openPromptMenu(triggerEl) {
        if (!triggerEl || !this._selectedAdvisor) return;
        DrilldownMenu.open({
            triggerEl,
            title: 'Opciones de Asistente',
            items: [
                { id: 'copy', label: 'Copiar prompt', icon: 'bi-clipboard' },
                { id: 'copilot', label: 'Abrir BUCA AI Copilot', icon: 'bi-stars' }
            ],
            onSelect: (item) => {
                if (item.id === 'copy') this._copyPrompt(this._selectedAdvisor.prompt);
                else if (item.id === 'copilot') eventBus.emit('ui:open_ai_assistant');
            }
        });
    },

    _getFilteredAdvisors() {
        return this.getAdvisors().filter(adv => {
            if (this._filters.category.size > 0 && !this._filters.category.has(adv.categoryKey)) return false;
            if (this._filters.status.size > 0 && !this._filters.status.has(adv.status)) return false;
            if (this._filters.severity.size > 0 && !this._filters.severity.has(adv.severity)) return false;
            return true;
        });
    },

    _renderInner() {
        if (this._activeView === 'detail' && this._selectedAdvisor) {
            return renderAdvisorDetailView(this._selectedAdvisor);
        }
        return renderAdvisorListView({
            advisors: this._getFilteredAdvisors(),
            filters: this._filters,
            openFilter: this._openFilter
        });
    },

    render() {
        this._initEvents();
        return `
            <div id="panel-advisor" class="glass-panel solid-dropdown-panel advisor-dropdown-panel">
                ${this._renderInner()}
            </div>
        `;
    }
};

export default AdvisorPanel;
