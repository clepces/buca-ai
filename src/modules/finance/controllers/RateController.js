/**
 * @fileoverview RateController - Gestión de Tasas sobre ModalServiceV2 (6 vistas, RBAC, Anti-Depreciación).
 * @module modules/finance/controllers/RateController
 */
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { ForexManager } from '@/core/services/forex/forex-manager.js';
import { DOLAR_VZLA_KEY, CDN_BASE, API_BASE } from '@/core/services/forex/forex-types.js';
import { applyManualErpRate, bindRateContentInputs } from './rate-controller-actions.js';
import { RateCalculatorHelper } from './RateCalculatorHelper.js';
import { renderRateWhatsNew, renderRateDocs } from '../components/rate-modal/rate-config-tab.js';
import { RATE_VIEW_DEFS, renderRateViewHtml } from '../components/rate-modal/rate-views-registry.js';
import { FloatingCalculator } from '../components/rate-modal/floating-calculator.js';
import { TelemetryService } from '@/core/services/telemetry-service.js';
import { publishFinanceTelemetry } from '../services/finance-telemetry-publisher.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { $id, $$, $on, $mount, $text, $val, downloadBlob } from '@/shared/utils/dom.js';
import { Logger } from '@/shared/utils/logger.js';

const WS_TELEMETRY_KEY = 'buca_workspace_rate_telemetry_v1';
const BCV_WATCHER_KEY = 'buca_bcv_watcher_v1';
const BUFFER_PREF_KEY = 'buca_rate_buffer_pct_v1';
const WS_CURRENCY_KEY = 'buca_ws_currency_v1';
const SYNC_MIN_KEY = 'buca_bcv_sync_min_v1';
const fmtMoney = (n) => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const RateController = {
    currentRate: 0,
    financialData: null,
    activeTab: 'overview',
    protectionPct: (() => { try { return Number(localStorage.getItem(BUFFER_PREF_KEY)) || 0; } catch { return 0; } })(),
    interventionFilterDate: '',
    apiConfig: { apiKey: DOLAR_VZLA_KEY, cdnBase: CDN_BASE, apiBase: API_BASE, provider: 'dolarvzla' },

    _getRole() {
        const s = sessionState.get() || {};
        return s.currentRole || s.user?.platform_role || 'user';
    },
    _isAdmin() { return ['super_admin', 'admin'].includes(this._getRole()); },
    _isSuperAdmin() { return this._getRole() === 'super_admin'; },
    _readFlag(key) { try { return localStorage.getItem(key) !== 'false'; } catch { return true; } },
    _readPref(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } },

    async show(initialTab = 'overview') {
        this.activeTab = ['overview', 'calculator', 'interventions', 'history', 'providers', 'config'].includes(initialTab) ? initialTab : 'overview';
        let modalCtx = null;

        let activeModalSignal = null;

        const renderActiveView = (panel, viewId) => {
            const html = renderRateViewHtml({
                viewId,
                financialData: this.financialData,
                currentRate: this.currentRate,
                protectionPct: this.protectionPct,
                interventionFilterDate: this.interventionFilterDate,
                role: this._getRole(),
                apiConfig: this.apiConfig,
                floatingOpen: FloatingCalculator.isOpen(),
                floatingSize: FloatingCalculator.getSize(),
                workspaceAnchored: this._readFlag(WS_TELEMETRY_KEY),
                bcvWatcher: this._readFlag(BCV_WATCHER_KEY),
                wsCurrency: this._readPref(WS_CURRENCY_KEY, 'USD'),
                syncMinutes: this._readPref(SYNC_MIN_KEY, '10'),
                formatMoney: fmtMoney
            });
            $mount(panel, html);
            if (viewId === 'overview') {
                const slot = $id('rate-telemetry-slot');
                if (slot) {
                    TelemetryService.mountSlot({
                        container: slot,
                        surface: 'rate-modal',
                        domain: 'finance',
                        ids: ['forex.usd_bcv', 'forex.eur_bcv', 'forex.usdt_p2p'],
                        density: 'compact-grid',
                        signal: activeModalSignal
                    });
                }
            }
        };

        const renderHeaderPill = () => {
            const slot = $id('rate-header-status');
            if (!slot) return;
            const isFallback = this.financialData?.bcv?._provider === 'offline-fallback';
            const bcvUsd = Number(this.financialData?.bcv?.current?.usd || this.currentRate || 0);
            const floatClose = FloatingCalculator.isOpen()
                ? renderButton({ id: 'btn-header-close-fcalc', variant: 'ghost', size: 'xs', pill: true, iconLeft: 'bi-x-circle', label: 'Flotante', attrs: { 'data-tooltip': 'Cerrar calculadora flotante' } })
                : '';
            $mount(slot, `<div class="d-flex align-items-center justify-content-center gap-2 flex-wrap"><span class="badge ${isFallback ? 'bg-warning-subtle text-warning border-warning-subtle' : 'bg-success-subtle text-success border-success-subtle'} border rounded-pill px-2 py-1 x-small font-monospace">${isFallback ? 'CONTINGENCIA' : 'EN VIVO'} · Bs. ${fmtMoney(bcvUsd)}</span>${floatClose}</div>`);
        };

        const refreshBtn = renderButton({ id: 'btn-refresh-rate-header', variant: 'ghost', size: 'xs', iconLeft: 'bi-arrow-repeat', ariaLabel: 'Sincronizar en vivo', attrs: { 'data-tooltip': 'Sincronizar en vivo (R)' } });
        const applyBtn = renderButton({ id: 'btn-apply-rate', variant: 'primary', size: 'sm', pill: true, iconLeft: 'bi-check2-circle', label: 'Aplicar Tasa a ERP' });

        modalServiceV2.showModal({
            id: 'finance-rate-modal',
            scope: 'module',
            size: 'xl',
            layout: 'nav-left',
            mobileMode: 'fullscreen',
            loading: true,
            header: {
                left: { icon: 'bi-currency-exchange', title: 'Gestión de Tasas', subtitle: 'Mercado de Cambio & Telemetría', badge: { text: 'FINANZAS', tone: 'primary' } },
                center: { html: '<div id="rate-header-status"></div>' },
                right: { html: refreshBtn, showGlobalControls: { ai: true, help: true, resize: true, more: false } }
            },
            body: {
                activeView: this.activeTab,
                preserveState: false,
                navTitle: 'Finanzas',
                navSectionLabel: 'Mercado',
                navCards: [
                    { id: 'rate-docs', icon: 'bi-shield-check', badge: 'GUÍA', badgeTone: 'info', title: 'Protección Cambiaria', desc: 'Fórmula anti-depreciación, ventana BCV 5–8 PM y modo contingencia.', actionLabel: 'Ver guía', targetView: 'docs' },
                    { id: 'rate-news', icon: 'bi-megaphone-fill', badge: 'NUEVO', badgeTone: 'primary', title: 'Novedades de Tasas', desc: 'Calculadora flotante arrastrable y detección de fines de semana.', actionLabel: 'Ver novedades', targetView: 'whats-new' },
                    { id: 'rate-formula', icon: 'bi-book', badge: 'DOCS', badgeTone: 'secondary', title: 'Documentación', desc: 'Criterios de redondeo, margen de protección y fuentes BCV/P2P.', actionLabel: 'Leer docs', targetView: 'docs' }
                ],
                whatsNew: { label: 'Novedades', tooltip: 'Novedades de Gestión de Tasas', render: renderRateWhatsNew },
                docs: { label: 'Documentación', shortLabel: 'Docs', tooltip: 'Seguridad y Fórmula Cambiaria', render: renderRateDocs },
                views: RATE_VIEW_DEFS.map((v) => ({
                    ...v,
                    render: () => '<div class="rate-mount"></div>',
                    onEnter: ({ panel, signal }) => {
                        activeModalSignal = signal;
                        this.activeTab = v.id;
                        renderActiveView(panel, v.id);
                        if (v.id === 'calculator') RateCalculatorHelper.bind(this.financialData, this.currentRate, { signal });
                    }
                }))
            },
            footer: {
                left: '<span class="x-small text-muted"><i class="bi bi-cloud-check me-1" aria-hidden="true"></i>Tasas guardadas y sincronizadas con tu cuenta</span>',
                right: `${renderButton({ variant: 'ghost', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' })}${applyBtn}`
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Atajos: 1–6 Vistas · R Sincronizar · F Calc. Flotante · Esc Cerrar', 3500),
            onOpen: async (ctx) => {
                modalCtx = ctx;
                const unsubFloat = eventBus.on('finance:floating_calc_changed', () => {
                    renderHeaderPill();
                    if (this.activeTab === 'calculator' && ctx.contentEl) {
                        renderActiveView(ctx.contentEl, 'calculator');
                        RateCalculatorHelper.bind(this.financialData, this.currentRate, { signal: ctx.signal });
                    }
                });
                ctx.signal.addEventListener('abort', () => unsubFloat?.(), { once: true });

                const syncAll = async () => {
                    ctx.setLoading(true);
                    try {
                        const data = await ForexManager.loadAllFinancialData();
                        if (!modalServiceV2.isOpen('finance-rate-modal')) return;
                        this.financialData = data;
                        if (data.bcv?.current?.usd) this.currentRate = Number(data.bcv.current.usd);
                        publishFinanceTelemetry(data, this.currentRate);
                        this._syncDomDisplays(this.currentRate);
                    } catch (err) {
                        Logger.error({ layer: 'MODULE', role: 'CLASS', target: 'RateController', message: 'Error cargando datos cambiarios.', data: err?.message || err });
                    } finally {
                        if (modalServiceV2.isOpen('finance-rate-modal')) {
                            ctx.setLoading(false);
                            renderHeaderPill();
                            renderActiveView(ctx.contentEl, this.activeTab);
                            if (this.activeTab === 'calculator') RateCalculatorHelper.bind(this.financialData, this.currentRate, { signal: ctx.signal });
                        }
                    }
                };

                activeModalSignal = ctx.signal;
                await syncAll();

                const offAnchorUsd = eventBus.on('finance:anchor_usd', () => {
                    const usd = String(this.financialData?.bcv?.current?.usd || this.currentRate || 0);
                    $val('#manual-rate-input', usd);
                    ctx.notifyHeader('info', `USD BCV (Bs. ${fmtMoney(usd)}) cargado. Pulsa Aplicar Tasa a ERP para guardar.`, 2800);
                });
                const offAnchorEur = eventBus.on('finance:anchor_eur', () => {
                    const eur = String(this.financialData?.bcv?.current?.eur || 0);
                    $val('#manual-rate-input', eur);
                    ctx.notifyHeader('info', `EUR BCV (Bs. ${fmtMoney(eur)}) cargado. Pulsa Aplicar Tasa a ERP para guardar.`, 2800);
                });
                ctx.signal?.addEventListener('abort', () => {
                    offAnchorUsd();
                    offAnchorEur();
                }, { once: true });

                $on(ctx.modalEl, 'click', async (e) => {
                    if (e.target.closest('#btn-refresh-rate-header')) { ForexManager.clearCache(); await syncAll(); return; }
                    if (e.target.closest('#btn-header-close-fcalc')) { FloatingCalculator.close(); return; }
                    if (e.target.closest('#btn-anchor-usd')) { $val('#manual-rate-input', String(this.financialData?.bcv?.current?.usd || this.currentRate || 0)); return; }
                    if (e.target.closest('#btn-anchor-eur')) { $val('#manual-rate-input', String(this.financialData?.bcv?.current?.eur || 0)); return; }
                    if (e.target.closest('#btn-anchor-protected')) {
                        const bcv = Number(this.financialData?.bcv?.current?.usd || this.currentRate || 0);
                        $val('#manual-rate-input', (bcv * (1 + (Number(this.protectionPct) || 0) / 100)).toFixed(2));
                        return;
                    }
                    if (e.target.closest('#btn-toggle-floating-calc')) {
                        if (FloatingCalculator.isOpen()) FloatingCalculator.close();
                        else {
                            const bcv = this.financialData?.bcv?.current || {};
                            const usdt = this.financialData?.usdt?.current || {};
                            const size = $val('#floating-calc-size-select') || 'medium';
                            FloatingCalculator.open({ usd: bcv.usd || this.currentRate, eur: bcv.eur, usdt: usdt.average, size });
                        }
                        return;
                    }
                    if (e.target.closest('#btn-toggle-ws-telemetry')) {
                        const next = !this._readFlag(WS_TELEMETRY_KEY);
                        try { localStorage.setItem(WS_TELEMETRY_KEY, String(next)); } catch { /* absorb */ }
                        await TelemetryService.setTargetEnabled(['forex.usd_bcv', 'forex.eur_bcv', 'forex.usdt_p2p'], 'workspace-strip', next);
                        renderActiveView(ctx.contentEl, 'config');
                        ctx.notifyHeader('info', next ? 'Telemetría anclada en Workspace.' : 'Telemetría oculta en Workspace.', 2200);
                        return;
                    }
                    if (e.target.closest('#btn-toggle-bcv-watcher')) {
                        const next = !this._readFlag(BCV_WATCHER_KEY);
                        try { localStorage.setItem(BCV_WATCHER_KEY, String(next)); } catch { /* absorb */ }
                        eventBus.emit('finance:settings_updated');
                        renderActiveView(ctx.contentEl, 'config');
                        return;
                    }
                    if (e.target.closest('#btn-save-api-config') && this._isSuperAdmin()) {
                        const key = ($val('#api-key-input') || '').trim();
                        this.apiConfig.apiKey = key;
                        ForexManager.updateConfig({ apiKey: key });
                        ctx.notifyHeader('success', 'Configuración de proveedores guardada.', 2200);
                        return;
                    }
                    if (e.target.closest('#btn-reset-api-config') && this._isSuperAdmin()) {
                        this.apiConfig.apiKey = DOLAR_VZLA_KEY;
                        ForexManager.updateConfig({ apiKey: DOLAR_VZLA_KEY });
                        renderActiveView(ctx.contentEl, 'providers');
                        return;
                    }
                    const copyBtn = e.target.closest('[data-copy-target]');
                    if (copyBtn) {
                        const txt = $id(copyBtn.dataset.copyTarget)?.textContent?.trim();
                        if (txt && navigator.clipboard?.writeText) {
                            await navigator.clipboard.writeText(txt);
                            ctx.notifyHeader('success', `Copiado: ${txt}`, 1600);
                        }
                        return;
                    }
                    if (e.target.closest('#btn-export-rate-history')) {
                        const rows = (this.financialData?.history || []).slice(0, 7);
                        const csv = ['fecha,usd,eur', ...rows.map((r) => `${r.date || ''},${r.usd || 0},${r.eur || 0}`)].join('\n');
                        downloadBlob(`buca-historial-tasas-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
                        return;
                    }
                    const applyBtnEl = e.target.closest('#btn-apply-rate');
                    if (applyBtnEl) {
                        await applyManualErpRate({ controller: this, applyBtnEl, ctx });
                    }
                }, { signal: ctx.signal });

                bindRateContentInputs({
                    controller: this,
                    ctx,
                    renderActiveView,
                    fmtMoney,
                    keys: { BUFFER_PREF_KEY, WS_CURRENCY_KEY, SYNC_MIN_KEY }
                });

                KeyboardShortcuts.bindScope(ctx.modalEl, {
                    r: () => $id('btn-refresh-rate-header')?.click(),
                    f: () => $id('btn-toggle-floating-calc')?.click()
                }, { signal: ctx.signal });
            }
        });
    },

    hide() { modalServiceV2.requestClose('programmatic'); },

    _syncDomDisplays(newRate) {
        const formatted = fmtMoney(newRate);
        $$('.live-bcv-mini-pill span, .pill-amount').forEach((el) => $text(el, `Bs. ${formatted}`));
        $$('#global-bcv-rate, .bcv-rate-value, .rate-bcv-display').forEach((el) => $text(el, Number(newRate || 0).toFixed(2)));
    }
};

export default RateController;
