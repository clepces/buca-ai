/**
 * @fileoverview WorkspaceNavRibbon - Barra de Navegación y Controles del Workspace
 * @module modules/workspace/components/WorkspaceNavRibbon
 */
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { businessService } from '@/modules/workspace/services/BusinessService.js';
import { renderRibbonTemplate } from './ribbon-template.js';
import { $id, $, $$, $mount, $on, $text, $addClass, $removeClass, $toggle } from '@/shared/utils/dom.js';

export const WorkspaceNavRibbon = {
    _cleanups: [],

    render() {
        return renderRibbonTemplate();
    },

    mount(targetSlotId = 'workspace-nav-slot') {
        this.destroy();
        const slot = $id(targetSlotId);
        if (!slot) return;
        $mount(slot, this.render());
        this.init();
    },

    destroy() {
        while (this._cleanups.length > 0) {
            try { this._cleanups.pop()(); } catch { /* absorb */ }
        }
        const ribbon = $('.workspace-navigation-ribbon');
        if (ribbon) ribbon._bucaInit = false;
    },

    init() {
        const ribbon = $('.workspace-navigation-ribbon');
        if (!ribbon || ribbon._bucaInit) return;
        ribbon._bucaInit = true;

        const setCount = (count) => {
            $$('.pill-count', ribbon).forEach(el => $text(el, count));
        };

        // Cargar contador real: usar sessionState primero y consultar Supabase solo si aún está vacío
        const updateBusinessCount = async () => {
            const cached = sessionState.get().businesses;
            if (Array.isArray(cached) && cached.length > 0) {
                setCount(cached.length);
                return;
            }
            try {
                const res = await businessService.getUserBusinesses();
                const count = (res.success && Array.isArray(res.data)) ? res.data.length : 0;
                setCount(count);
            } catch (_err) {
                // Silencioso en caso de inicio sin conexión
            }
        };

        updateBusinessCount();
        this._cleanups.push(
            sessionState.subscribe((state) => {
                if (Array.isArray(state.businesses)) setCount(state.businesses.length);
            }),
            eventBus.on('business:registered', () => updateBusinessCount()),
            eventBus.on('workspace:business_created', () => updateBusinessCount())
        );

        // Control del menú desplegable Nav Overflow ('... Más')
        const overflowBtn = $id('ws-nav-overflow-more-toggle') || $id('ws-actions-overflow-toggle');
        const overflowMenu = $id('ws-actions-dropdown');
        if (overflowBtn && overflowMenu) {
            this._cleanups.push($on(overflowBtn, 'click', (e) => {
                e.stopPropagation();
                $toggle(overflowMenu);
            }));
        }

        // Cierre de desplegable al hacer clic fuera
        this._cleanups.push($on(document, 'click', (e) => {
            if (overflowMenu && !overflowMenu.contains(e.target) && e.target !== overflowBtn && !overflowBtn?.contains(e.target)) {
                $addClass(overflowMenu, 'd-none');
            }
        }));

        // Eventos del EventBus
        this._cleanups.push(eventBus.on('workspace:refresh_data', () => {
            updateBusinessCount();
            const icon = $('.bi-arrow-clockwise', ribbon);
            if (icon) {
                $addClass(icon, 'spin-anim');
                setTimeout(() => $removeClass(icon, 'spin-anim'), 1000);
            }
            eventBus.emit('advisors:push', {
                title: 'Datos Sincronizados',
                message: 'Información operativa actualizada con el servidor.',
                type: 'success'
            });
        }));
    }
};

export default WorkspaceNavRibbon;
