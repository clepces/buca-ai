/**
 * @fileoverview ExportReportModal - Generador de reportes ERP sobre ModalServiceV2 y templates ui-*.
 * @module modules/workspace/components/export-report-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderKeyValueMeta } from '@/shared/ui/templates/ui-keyvalue-meta.js';
import { $on, $val, $checked, downloadBlob } from '@/shared/utils/dom.js';
import { sessionState } from '@/core/state/session.js';
import { eventBus } from '@/core/eventBus/index.js';

function getLiveRateSnapshot() {
    try {
        const raw = localStorage.getItem('buca_last_live_rate_v1');
        return raw ? JSON.parse(raw) : null;
    } catch { return null; }
}

function buildExportPayload({ scope, format, includeRates, includeAudit }) {
    const s = sessionState.get() || {};
    const rate = getLiveRateSnapshot();
    return {
        generatedAt: new Date().toISOString(),
        tenant: s.activeTenant?.name || 'Workspace Principal',
        user: s.user?.email || 'usuario',
        scope,
        format,
        rateSnapshot: includeRates ? (rate || { rate: 0, note: 'Sin lectura' }) : undefined,
        auditIncluded: Boolean(includeAudit)
    };
}

export const ExportReportModal = {
    show() {
        let modalCtx = null;
        let state = { scope: 'all', range: '7d', format: 'csv', includeRates: true, includeAudit: false };
        const rate = getLiveRateSnapshot();

        const views = [
            {
                id: 'overview',
                label: 'Resumen & Alcance',
                icon: 'bi-file-earmark-bar-graph',
                header: { title: 'Resumen de Exportación', description: 'Configura el alcance temporal y la unidad comercial del reporte.' },
                render: () => `
                    <div class="d-flex flex-column gap-3">
                        ${renderSectionCard({
                            icon: 'bi-info-circle',
                            title: 'Contexto del Reporte',
                            badge: { text: 'ERP', tone: 'primary' },
                            content: renderKeyValueMeta([
                                { label: 'Unidad activa', value: sessionState.get()?.activeTenant?.name || 'Workspace Principal' },
                                { label: 'Tasa BCV referencia', value: rate?.rate ? `Bs. ${Number(rate.rate).toFixed(2)}` : 'Pendiente' },
                                { label: 'Fecha de corte', value: new Date().toLocaleDateString('es-VE') }
                            ])
                        })}
                        ${renderSectionCard({
                            icon: 'bi-sliders',
                            title: 'Alcance y Período',
                            content: `
                                <div class="row g-2">
                                    <div class="col-12 col-md-6">${renderField({ id: 'exp-scope', type: 'select', label: 'Unidades', value: state.scope, options: [{ value: 'all', label: 'Todas las unidades' }, { value: 'active', label: 'Solo unidad activa' }] })}</div>
                                    <div class="col-12 col-md-6">${renderField({ id: 'exp-range', type: 'select', label: 'Rango de fechas', value: state.range, options: [{ value: '7d', label: 'Últimos 7 días' }, { value: '30d', label: 'Últimos 30 días' }, { value: 'month', label: 'Mes actual' }] })}</div>
                                </div>
                            `
                        })}
                    </div>
                `
            },
            {
                id: 'modules',
                label: 'Datos Incluidos',
                icon: 'bi-layers',
                header: { title: 'Secciones del Documento', description: 'Elige los bloques operativos que formarán parte del reporte.' },
                render: () => renderSectionCard({
                    icon: 'bi-check2-square',
                    title: 'Módulos Disponibles',
                    content: `
                        <div class="d-flex flex-column gap-2">
                            ${renderField({ id: 'exp-inc-rates', type: 'toggle', label: 'Incluir snapshot de tasa cambiaria BCV/USDT', value: state.includeRates })}
                            ${renderField({ id: 'exp-inc-audit', type: 'toggle', label: 'Incluir bitácora resumida de actividad reciente', value: state.includeAudit })}
                        </div>
                    `
                })
            },
            {
                id: 'format',
                label: 'Formato & Salida',
                icon: 'bi-filetype-csv',
                header: { title: 'Formato de Descarga', description: 'Selecciona el formato compatible con tu hoja de cálculo o sistema contable.' },
                render: () => renderSectionCard({
                    icon: 'bi-download',
                    title: 'Opciones de Archivo',
                    content: renderField({
                        id: 'exp-format',
                        type: 'select',
                        label: 'Formato de salida',
                        value: state.format,
                        options: [
                            { value: 'csv', label: 'CSV (Excel / Hojas de cálculo)' },
                            { value: 'json', label: 'JSON (Respaldo estructurado)' }
                        ]
                    })
                })
            }
        ];

        modalServiceV2.showModal({
            id: 'export-report-modal',
            scope: 'module',
            size: 'lg',
            layout: 'nav-left',
            header: {
                left: { icon: 'bi-cloud-arrow-down-fill', title: 'Exportar Reporte Maestro', subtitle: 'Generador de documentos operativos', badge: { text: 'ERP', tone: 'primary' } },
                right: { showGlobalControls: { ai: false, help: true, resize: true, more: false } }
            },
            body: {
                navTitle: 'Reportes',
                navSectionLabel: 'Configuración',
                preserveState: true,
                navCards: [
                    { id: 'exp-guide', icon: 'bi-file-earmark-spreadsheet', badge: 'GUÍA', badgeTone: 'info', title: 'Formatos Compatibles', desc: 'Exporta en CSV para Excel o JSON para respaldo técnico.', actionLabel: 'Elegir formato', targetView: 'format' },
                    { id: 'exp-news', icon: 'bi-megaphone-fill', badge: 'NUEVO', badgeTone: 'primary', title: 'Snapshot Cambiario', desc: 'Cada reporte incluye la tasa BCV vigente al momento.', actionLabel: 'Ver novedades', targetView: 'whats-new' }
                ],
                whatsNew: { label: 'Novedades', render: () => '<div class="p-2"><h6 class="fw-bold">Novedades de Reportes</h6><p class="small text-muted mb-0">Ahora los reportes incluyen la referencia exacta de tasa BCV vigente para evitar desfases contables.</p></div>' },
                docs: { label: 'Documentación', shortLabel: 'Docs', render: () => '<div class="p-2"><h6 class="fw-bold">Guía de Exportación</h6><p class="small text-muted mb-0">Usa CSV para abrir directamente en Excel o Google Sheets con codificación UTF-8.</p></div>' },
                views
            },
            footer: {
                left: '<span class="x-small text-muted">Exportación local segura sin consumir cuota de red.</span>',
                right: `${renderButton({ variant: 'ghost', size: 'sm', pill: true, label: 'Cancelar', action: 'ui:close_modal' })}${renderButton({ id: 'btn-generate-export', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-download', label: 'Generar y Descargar' })}`
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Configura alcance, datos y formato antes de descargar.', 3500),
            onOpen: (ctx) => {
                modalCtx = ctx;
                $on(ctx.modalEl, 'change', (e) => {
                    if (e.target.id === 'exp-scope') state.scope = $val('#exp-scope', state.scope);
                    if (e.target.id === 'exp-range') state.range = $val('#exp-range', state.range);
                    if (e.target.id === 'exp-format') state.format = $val('#exp-format', state.format);
                    if (e.target.id === 'exp-inc-rates') state.includeRates = $checked('#exp-inc-rates', true);
                    if (e.target.id === 'exp-inc-audit') state.includeAudit = $checked('#exp-inc-audit', false);
                }, { signal: ctx.signal });

                $on(ctx.modalEl, 'click', (e) => {
                    if (!e.target.closest('#btn-generate-export')) return;
                    const payload = buildExportPayload(state);
                    const stamp = new Date().toISOString().slice(0, 10);
                    if (state.format === 'json') {
                        downloadBlob(`buca-reporte-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8;');
                    } else {
                        const csv = [
                            'campo,valor',
                            `fecha,${payload.generatedAt}`,
                            `unidad,"${payload.tenant}"`,
                            `alcance,${payload.scope}`,
                            `tasa_bcv,${payload.rateSnapshot?.rate ?? 'N/A'}`
                        ].join('\n');
                        downloadBlob(`buca-reporte-${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
                    }
                    eventBus.emit('ui:notification_hud', { title: 'Reporte descargado', message: `Archivo ${state.format.toUpperCase()} generado correctamente.`, type: 'success' });
                    ctx.close();
                }, { signal: ctx.signal });
            }
        });
    }
};

export default ExportReportModal;
