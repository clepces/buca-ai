/**
 * @fileoverview RateController - Gestión de Tasas sobre ModalServiceV2 (6 vistas, RBAC, Anti-Depreciación).
 * @module modules/finance/controllers/RateController
 */
import { eventBus } from '@/core/eventBus/index.js';
import { Validators as Validator } from '@/shared/utils/validators.js';
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { ForexManager } from '@/core/services/forex/forex-manager.js';
import { DOLAR_VZLA_KEY, CDN_BASE, API_BASE } from '@/core/services/forex/forex-types.js';
import { FinanceRepository } from '../services/FinanceRepository.js';
import { sessionState } from '@/core/state/session.js';
import { RateCalculatorHelper } from './RateCalculatorHelper.js';
import { renderRateOverviewTab } from '../components/rate-modal/rate-overview-tab.js';
import { renderRateCalculatorTab } from '../components/rate-modal/rate-calculator-tab.js';
import { renderRateInterventionsTab, renderRateHistoryTab } from '../components/rate-modal/rate-tables-tab.js';
import { renderRateProvidersTab, renderRateSettingsTab, renderRateWhatsNew, renderRateDocs } from '../components/rate-modal/rate-config-tab.js';
import { FloatingCalculator } from '../components/rate-modal/floating-calculator.js';
import { KeyboardShortcuts } from '@/core/services/KeyboardShortcuts.js';
import { $id, $$, $on, $mount, $text, $val, downloadBlob } from '@/shared/utils/dom.js';
import { Logger } from '@/shared/utils/logger.js';

const WS_TELEMETRY_KEY = 'buca_workspace_rate_telemetry_v1';
const BCV_WATCHER_KEY = 'buca_bcv_watcher_v1';
const fmtMoney = (n) => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const RateController = {
    currentRate: 0,
    financialData: null,
    activeTab: 'overview',
    protectionPct: 0,
    interventionFilterDate: '',
    apiConfig: { apiKey: DOLAR_VZLA_KEY, cdnBase: CDN_BASE, apiBase: API_BASE, provider: 'dolarvzla' },

    _isAdmin() { return ['super_admin', 'admin'].includes(sessionState.get()?.role || 'user'); },
    _readFlag(key) { try { return localStorage.getItem(key) !== 'false'; } catch { return true; } },

    async show(initialTab = 'overview') {
        this.activeTab = ['overview', 'calculator', 'interventions', 'history', 'providers', 'config'].includes(initialTab) ? initialTab : 'overview';
        let modalCtx = null;

        const renderActiveView = (panel, viewId) => {
            const bcv = this.financialData?.bcv?.current || {};
            const usdt = this.financialData?.usdt?.current || {};
            const usdVal = Number(bcv.usd || this.currentRate || 0);
            const eurVal = Number(bcv.eur || usdVal || 0);
            const usdtAvg = Number(usdt.average || usdVal || 0);
            const gapPct = FinanceRepository.calculateGap(usdVal, usdtAvg);
            const protectedRate = usdVal * (1 + (Number(this.protectionPct) || 0) / 100);
            const isFallback = this.financialData?.bcv?._provider === 'offline-fallback';

            let html = '';
            if (viewId === 'overview') {
                html = renderRateOverviewTab({
                    usdVal, eurVal, usdtAvg,
                    usdtBuy: Number(usdt.buy || usdtAvg),
                    usdtSell: Number(usdt.sell || usdtAvg),
                    gapPct,
                    protectionPct: this.protectionPct,
                    protectedRate,
                    currentRate: this.currentRate || usdVal,
                    isFallback,
                    providerName: this.financialData?.bcv?._provider,
                    formatMoney: fmtMoney
                });
            } else if (viewId === 'calculator') {
                html = renderRateCalculatorTab({
                    usdVal, eurVal, usdtAvg,
                    floatingOpen: FloatingCalculator.isOpen(),
                    floatingSize: FloatingCalculator.getSize(),
                    formatMoney: fmtMoney
                });
            } else if (viewId === 'interventions') {
                const list = this.financialData?.interventions?.list || [];
                html = renderRateInterventionsTab({
                    lastIntervention: this.financialData?.interventions?.current || list[0] || {},
                    interventionsList: list,
                    filterDate: this.interventionFilterDate,
                    usdVal,
                    formatMoney: fmtMoney
                });
            } else if (viewId === 'history') {
                html = renderRateHistoryTab({ history: this.financialData?.history || [], formatMoney: fmtMoney });
            } else if (viewId === 'providers') {
                html = renderRateProvidersTab({ isAdmin: this._isAdmin(), apiConfig: this.apiConfig });
            } else if (viewId === 'config') {
                html = renderRateSettingsTab({ workspaceAnchored: this._readFlag(WS_TELEMETRY_KEY), bcvWatcher: this._readFlag(BCV_WATCHER_KEY) });
            }

            $mount(panel, html);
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
            size: 'lg',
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
                    { id: 'rate-docs', badge: 'GUÍA', badgeTone: 'info', title: 'Protección Cambiaria', desc: 'Fórmula anti-depreciación, ventana BCV 5–8 PM y modo contingencia.', actionLabel: 'Ver guía', targetView: 'docs' }
                ],
                whatsNew: { label: 'Novedades', tooltip: 'Novedades de Gestión de Tasas', render: renderRateWhatsNew },
                docs: { label: 'Documentación', tooltip: 'Seguridad y Fórmula Cambiaria', render: renderRateDocs },
                views: [
                    { id: 'overview', label: 'Telemetría & Mercado', icon: 'bi-graph-up-arrow', render: () => '<div class="rate-mount"></div>', onEnter: ({ panel }) => { this.activeTab = 'overview'; renderActiveView(panel, 'overview'); } },
                    { id: 'calculator', label: 'Conversor & Flotante', icon: 'bi-calculator', render: () => '<div class="rate-mount"></div>', onEnter: ({ panel, signal }) => { this.activeTab = 'calculator'; renderActiveView(panel, 'calculator'); RateCalculatorHelper.bind(this.financialData, this.currentRate, { signal }); } },
                    { id: 'interventions', label: 'Intervenciones BCV', icon: 'bi-bank2', render: () => '<div class="rate-mount"></div>', onEnter: ({ panel }) => { this.activeTab = 'interventions'; renderActiveView(panel, 'interventions'); } },
                    { id: 'history', label: 'Historial 7 Días', icon: 'bi-clock-history', render: () => '<div class="rate-mount"></div>', onEnter: ({ panel }) => { this.activeTab = 'history'; renderActiveView(panel, 'history'); } },
                    { id: 'providers', label: 'Proveedores API', icon: 'bi-hdd-network', dividerBefore: true, render: () => '<div class="rate-mount"></div>', onEnter: ({ panel }) => { this.activeTab = 'providers'; renderActiveView(panel, 'providers'); } },
                    { id: 'config', label: 'Configuración', icon: 'bi-sliders', render: () => '<div class="rate-mount"></div>', onEnter: ({ panel }) => { this.activeTab = 'config'; renderActiveView(panel, 'config'); } }
                ]
            },
            footer: {
                left: '<span class="x-small text-muted"><i class="bi bi-shield-lock me-1" aria-hidden="true"></i>Persistencia validada en <code>public.finance_rates</code></span>',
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

                await syncAll();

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
                        renderActiveView(ctx.contentEl, 'config');
                        ctx.notifyHeader('info', next ? 'Telemetría anclada en Workspace.' : 'Telemetría oculta en Workspace.', 2200);
                        return;
                    }
                    if (e.target.closest('#btn-toggle-bcv-watcher')) {
                        const next = !this._readFlag(BCV_WATCHER_KEY);
                        try { localStorage.setItem(BCV_WATCHER_KEY, String(next)); } catch { /* absorb */ }
                        renderActiveView(ctx.contentEl, 'config');
                        return;
                    }
                    if (e.target.closest('#btn-save-api-config') && this._isAdmin()) {
                        const key = ($val('#api-key-input') || '').trim();
                        this.apiConfig.apiKey = key;
                        ForexManager.updateConfig({ apiKey: key });
                        ctx.notifyHeader('success', 'Configuración de proveedores guardada.', 2200);
                        await syncAll();
                        return;
                    }
                    if (e.target.closest('#btn-reset-api-config') && this._isAdmin()) {
                        this.apiConfig.apiKey = DOLAR_VZLA_KEY;
                        ForexManager.updateConfig({ apiKey: DOLAR_VZLA_KEY });
                        renderActiveView(ctx.contentEl, 'providers');
                        return;
                    }
                    if (e.target.closest('#btn-export-rate-history')) {
                        const rows = (this.financialData?.history || []).slice(0, 7);
                        const csv = ['fecha,usd,eur', ...rows.map((r) => `${r.date || ''},${r.usd || 0},${r.eur || 0}`)].join('\n');
                        downloadBlob(`buca-historial-tasas-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
                        return;
                    }
                    if (e.target.closest('#btn-apply-rate')) {
                        const val = parseFloat($val('#manual-rate-input') || String(this.currentRate));
                        if (!Validator.isValidRate(val) || val <= 0 || val >= 1000000) {
                            ctx.notifyHeader('danger', 'Ingresa una tasa válida (> 0 y < 1.000.000).', 2500);
                            return;
                        }
                        const tenantId = sessionState.get().tenantId || 'default';
                        const parallelRate = this.financialData?.usdt?.current?.average || null;
                        await FinanceRepository.saveRateSnapshot(tenantId, { rate: val, rateParallel: parallelRate, currency: 'USD', source: 'Manual/ERP' });
                        this.currentRate = val;
                        this._syncDomDisplays(val);
                        eventBus.emit('finance:rate_updated', { rate: val, isManual: true, timestamp: new Date().toISOString() });
                        ctx.notifyHeader('success', `Tasa ERP anclada a Bs. ${val.toFixed(2)}.`, 2500);
                    }
                }, { signal: ctx.signal });

                $on(ctx.contentEl, 'input', (e) => {
                    if (e.target.id === 'rate-protection-pct') {
                        this.protectionPct = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                        const usdVal = Number(this.financialData?.bcv?.current?.usd || this.currentRate || 0);
                        const usdtAvg = Number(this.financialData?.usdt?.current?.average || usdVal || 0);
                        const prot = usdVal * (1 + this.protectionPct / 100);
                        $text('rate-formula-preview', `Fórmula: ${fmtMoney(usdVal)} × (1 + ${this.protectionPct.toFixed(2)}%) = Bs. ${fmtMoney(prot)}`);
                        $mount('rate-impact-preview', `BCV: <strong class="text-main">Bs. ${fmtMoney(100 * usdVal)}</strong> · Protegida: <strong class="text-primary">Bs. ${fmtMoney(100 * prot)}</strong> · P2P: <strong class="text-warning">Bs. ${fmtMoney(100 * usdtAvg)}</strong>`);
                    }
                }, { signal: ctx.signal });

                $on(ctx.contentEl, 'change', (e) => {
                    if (e.target.id === 'rate-intervention-date') {
                        this.interventionFilterDate = e.target.value || '';
                        renderActiveView(ctx.contentEl, 'interventions');
                    } else if (e.target.id === 'floating-calc-size-select' && FloatingCalculator.isOpen()) {
                        const bcv = this.financialData?.bcv?.current || {};
                        const usdt = this.financialData?.usdt?.current || {};
                        FloatingCalculator.open({ usd: bcv.usd || this.currentRate, eur: bcv.eur, usdt: usdt.average, size: e.target.value });
                    }
                }, { signal: ctx.signal });

                KeyboardShortcuts.bindScope(ctx.modalEl, {
                    1: () => ctx.setView('overview'),
                    2: () => ctx.setView('calculator'),
                    3: () => ctx.setView('interventions'),
                    4: () => ctx.setView('history'),
                    5: () => ctx.setView('providers'),
                    6: () => ctx.setView('config'),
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
