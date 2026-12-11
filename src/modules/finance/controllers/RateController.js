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
                views: RATE_VIEW_DEFS.map((v) => ({
                    ...v,
                    render: () => '<div class="rate-mount"></div>',
                    onEnter: ({ panel, signal }) => {
                        this.activeTab = v.id;
                        renderActiveView(panel, v.id);
                        if (v.id === 'calculator') RateCalculatorHelper.bind(this.financialData, this.currentRate, { signal });
                    }
                }))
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
                    $val('#manual-rate-input', String(this.financialData?.bcv?.current?.usd || this.currentRate || 0));
                });
                const offAnchorEur = eventBus.on('finance:anchor_eur', () => {
                    $val('#manual-rate-input', String(this.financialData?.bcv?.current?.eur || 0));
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
                        activeModalSignal = ctx.signal;
                await syncAll();

                const offAnchorUsd = eventBus.on('finance:anchor_usd', () => {
                    $val('#manual-rate-input', String(this.financialData?.bcv?.current?.usd || this.currentRate || 0));
                });
                const offAnchorEur = eventBus.on('finance:anchor_eur', () => {
                    $val('#manual-rate-input', String(this.financialData?.bcv?.current?.eur || 0));
                });
                ctx.signal?.addEventListener('abort', () => {
                    offAnchorUsd();
                    offAnchorEur();
                }, { once: true });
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
                    } else if (e.target.id === 'cfg-default-buffer') {
                        this.protectionPct = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                        try { localStorage.setItem(BUFFER_PREF_KEY, String(this.protectionPct)); } catch { /* absorb */ }
                        ctx.notifyHeader('info', `Margen base guardado: ${this.protectionPct}%`, 1800);
                    } else if (e.target.id === 'cfg-ws-currency') {
                        try { localStorage.setItem(WS_CURRENCY_KEY, e.target.value); } catch { /* absorb */ }
                        ctx.notifyHeader('info', `Divisa Workspace: ${e.target.value}`, 1800);
                    } else if (e.target.id === 'cfg-sync-interval') {
                        try { localStorage.setItem(SYNC_MIN_KEY, e.target.value); } catch { /* absorb */ }
                        eventBus.emit('finance:settings_updated');
                        ctx.notifyHeader('info', `Intervalo BCV: cada ${e.target.value} min`, 1800);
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
