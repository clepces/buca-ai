/**
 * @fileoverview performance-modal - Panel de control del motor gráfico (ModalService v2.1 + TelemetryService).
 * @module shared/ui/components/performance/performance-modal
 */
import modalServiceV2 from '@/shared/ui/services/modal/modal-service-v2.js';
import GraphicsEngine from '@/core/engine/engine.js';
import { TelemetryService } from '@/core/services/telemetry-service.js';
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderKeyValueMeta } from '@/shared/ui/templates/ui-keyvalue-meta.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { $id } from '@/shared/utils/dom.js';

function publishEngineMetrics() {
    const stats = GraphicsEngine.getCurrentStats?.() || {};
    const domNodes = typeof document !== 'undefined' ? document.querySelectorAll('*').length : 0;
    TelemetryService.publish([
        {
            id: 'engine.tier',
            domain: 'engine',
            title: 'Perfil Gráfico Activo',
            icon: 'bi-cpu',
            badgeText: String(stats.tier || 'L0'),
            badgeTone: 'primary',
            scope: { surfaces: ['performance-modal'] },
            variants: [{ label: 'Modo Base', value: 'Base Sólido (L0)', trend: 'stable', sub: 'BENE v5 desactivado' }]
        },
        {
            id: 'engine.fps',
            domain: 'engine',
            title: 'Fluidez Objetivo',
            icon: 'bi-speedometer2',
            badgeText: '60 FPS',
            badgeTone: 'success',
            scope: { surfaces: ['performance-modal'] },
            variants: [{ label: 'Composición', value: `${stats.fps || 60} FPS`, trend: 'stable', sub: '0% CPU en monitores' }]
        },
        {
            id: 'engine.dom',
            domain: 'engine',
            title: 'Nodos DOM Activos',
            icon: 'bi-diagram-3',
            badgeText: 'DOM',
            badgeTone: 'neutral',
            scope: { surfaces: ['performance-modal'] },
            variants: [{ label: 'Árbol Actual', value: String(domNodes), trend: 'stable', sub: 'Sin filtros blur activos' }]
        }
    ]);
}

export const PerformanceModal = {
    show() {
        publishEngineMetrics();
        const stats = GraphicsEngine.getCurrentStats?.() || {};

        modalServiceV2.showModal({
            id: 'system-performance-modal',
            scope: 'global',
            size: 'full',
            layout: 'nav-left',
            header: {
                left: { icon: 'bi-cpu', title: 'Motor Gráfico BENE', subtitle: 'Estado del Sistema & CSS Base Sólido' },
                center: { html: '<span class="badge bg-secondary-subtle text-muted rounded-pill px-2.5 py-1 x-small">L0 SÓLIDO · BENE v5 DESACTIVADO</span>' }
            },
            body: {
                navTitle: 'Diagnóstico',
                views: [
                    {
                        id: 'general',
                        label: 'Estado General',
                        icon: 'bi-sliders',
                        render: () => renderSectionCard({
                            icon: 'bi-shield-check',
                            title: 'Modo CSS Base Sólido Activo',
                            description: 'BENE v5 fue desactivado para garantizar 0 fugas de memoria, 0 recálculos y preparación limpia hacia BENE v6 (data-bne-*).',
                            badge: { text: 'ÓPTIMO', tone: 'success' },
                            content: renderKeyValueMeta([
                                { label: 'Versión Motor v5', value: String(stats.version || 'disabled'), mono: true },
                                { label: 'Perfil Activo', value: `${stats.tier || 'L0'} (${stats.profile || 'eco'})`, mono: true },
                                { label: 'Atributo Raíz', value: 'data-bne-perf="L0"', mono: true },
                                { label: 'Monitores Activos', value: '0 (Modo Reposo 0% CPU)', badge: 'Desactivado' }
                            ])
                        })
                    },
                    {
                        id: 'sensors',
                        label: 'Sensores & Telemetría',
                        icon: 'bi-activity',
                        render: () => renderSectionCard({
                            icon: 'bi-graph-up',
                            title: 'Telemetría del Entorno (TelemetryService)',
                            description: 'Métricas publicadas hacia el servicio universal de telemetría sin HTML acoplado.',
                            content: '<div id="perf-sensors-slot"></div>'
                        }),
                        onEnter: ({ signal }) => {
                            publishEngineMetrics();
                            const slot = $id('perf-sensors-slot');
                            if (slot) {
                                TelemetryService.mountSlot({
                                    container: slot,
                                    surface: 'performance-modal',
                                    domain: 'engine',
                                    density: 'compact-grid',
                                    showActions: false,
                                    signal
                                });
                            }
                        }
                    }
                ]
            },
            footer: {
                right: renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' })
            }
        });
    },

    hide() {
        modalServiceV2.hideModal('programmatic');
    }
};

export default PerformanceModal;
