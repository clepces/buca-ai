/**
 * WorkspacePage - Vista Principal Consolidada del Ecosistema Operativo BUCA
 * =========================================================================
 * Orquesta los submódulos modulares del Workspace en Secciones Responsivas de 2 Columnas:
 * - Banner Corporativo con Acordeón
 * - Franja de Telemetría Avanzada (Tasas BCV, Ventas, Staff, Servidor)
 * - Business Hub (Mis Negocios con Selector de Perspectiva Carrusel / Cuadrícula / Lista)
 * - Fila 1 (2 Cols): Actividad Reciente (Izquierda) + Centro de Control Operativo (Derecha)
 * - Fila 2 (2 Cols): Infraestructura & Rendimiento (Izquierda) + Monitoreo Cloud & Hardware (Derecha)
 * =========================================================================
 */
import { WidgetOrchestrator } from '../logic/WidgetOrchestrator.js';
import { uiState } from '@/core/state/ui.js';
import { sessionState } from '@/core/state/session.js';
import { SkeletonLoader } from '@/shared/ui/components/skeleton/SkeletonLoader.js';

// Workspace Components
import { BannerComponent } from '../components/BannerComponent.js';
import { TelemetryService } from '@/core/services/telemetry-service.js';
import { ForexManager } from '@/core/services/forex/forex-manager.js';
import { publishFinanceTelemetry } from '@/modules/finance/services/finance-telemetry-publisher.js';
import { $id } from '@/shared/utils/dom.js';
import { QuickActionsControl } from '../components/QuickActionsControl.js';
import { RecentActivity } from '../components/RecentActivity.js';
import { SystemWidgets } from '../components/SystemWidgets.js';
import { SystemHealthMonitor } from '../components/SystemHealthMonitor.js';
import { WorkspaceNavRibbon } from '../components/WorkspaceNavRibbon.js';

// Business Module Components
import { BusinessHub } from '@/modules/business/components/BusinessHub.js';
import { Logger } from '@/shared/utils/logger.js';

export const WorkspacePage = {
    renderSkeleton() {
        return SkeletonLoader.renderWorkspaceSkeleton();
    },
    render() {
        const { user } = sessionState.get();
        const displayName = user?.displayName || user?.email || 'Usuario';
        const perfTier = uiState.get().graphics?.tier || 'balanced';
        const config = WidgetOrchestrator.getLayoutConfig(perfTier);
        const showAll = config.includes('all');
        
        return `
            <div class="workspace-layout-content fade-in">
                <!-- Branded Banner & Onboarding Accordion -->
                <div class="mb-4">
                    ${BannerComponent.render(displayName)}
                </div>

                <!-- Advanced Telemetry Strip (Universal TelemetryService) -->
                ${(showAll || config.includes('stats-strip')) ? `
                    <div class="mb-4" id="telemetry-strip-slot"></div>
                ` : ''}

                <!-- Business Hub (Mis Negocios) -->
                ${(showAll || config.includes('business-carousel') || config.includes('business-list')) ? `
                    <div class="mb-4">
                        ${BusinessHub.render()}
                    </div>
                ` : ''}

                <!-- Row 1: 2-Column Section (Actividades Recientes | Centro de Control Operativo) -->
                <div class="row g-4 mb-4 align-items-stretch">
                    <div class="col-12 col-lg-7 d-flex flex-column">
                        ${RecentActivity.render()}
                    </div>
                    <div class="col-12 col-lg-5 d-flex flex-column">
                        ${QuickActionsControl.render()}
                    </div>
                </div>

                <!-- Row 2: Infrastructure & Health Monitor -->
                <div class="row g-4 mb-4 align-items-stretch">
                    <div class="col-12 col-lg-7 d-flex flex-column">
                        ${SystemWidgets.render()}
                    </div>
                    <div class="col-12 col-lg-5 d-flex flex-column">
                        ${SystemHealthMonitor.render()}
                    </div>
                </div>
            </div>
        `;
    },
    init() {
        Logger.info({ layer: 'UI', role: 'CLASS', target: 'WorkspacePage', message: 'Vista principal del Workspace inicializada.' });
        
        // Mount Navigation Ribbon
        WorkspaceNavRibbon.mount('workspace-nav-slot');

        // Initialize all active workspace modules
        BannerComponent.init();
        this._telemetryAbort = new AbortController();
        const telSlot = $id('telemetry-strip-slot');
        if (telSlot) {
            TelemetryService.mountSlot({
                container: telSlot,
                surface: 'workspace-strip',
                density: 'strip',
                signal: this._telemetryAbort.signal
            });
            ForexManager.loadAllFinancialData()
                .then(data => publishFinanceTelemetry(data))
                .catch(() => {});
        }
        if (typeof BusinessHub.init === 'function') BusinessHub.init();
        if (typeof RecentActivity.init === 'function') RecentActivity.init();
        if (typeof SystemWidgets.init === 'function') SystemWidgets.init();
        if (typeof SystemHealthMonitor.init === 'function') SystemHealthMonitor.init();
    },
    destroy() {
        Logger.debug({ layer: 'UI', role: 'CLASS', target: 'WorkspacePage', message: 'Desmontando componentes del Workspace.' });
        if (this._telemetryAbort) {
            this._telemetryAbort.abort();
            this._telemetryAbort = null;
        }
        if (typeof BannerComponent.destroy === 'function') BannerComponent.destroy();
        if (typeof BusinessHub.destroy === 'function') BusinessHub.destroy();
        if (typeof RecentActivity.destroy === 'function') RecentActivity.destroy();
        if (typeof WorkspaceNavRibbon.destroy === 'function') WorkspaceNavRibbon.destroy();
        if (typeof WorkspaceNavRibbon.unmount === 'function') WorkspaceNavRibbon.unmount();
    }
};
export default WorkspacePage;
