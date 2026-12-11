/**
 * @fileoverview rate-overview-tab - Telemetría cambiaria en vivo, alertas, anti-depreciación y anclaje ERP.
 * @module modules/finance/components/rate-modal/rate-overview-tab
 */
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';

export function renderRateOverviewTab({
    usdVal,
    usdtAvg,
    protectionPct,
    protectedRate,
    currentRate,
    isFallback,
    formatMoney
}) {
    const alertBanner = isFallback ? `
        <div class="alert alert-warning d-flex align-items-start gap-2 mb-0 py-2 px-3 rounded-3" role="alert">
            <i class="bi bi-exclamation-triangle-fill mt-1 flex-shrink-0" aria-hidden="true"></i>
            <div class="x-small">
                <strong>Modo Contingencia (Tasa Anterior):</strong> Sin conexión con proveedores BCV. Verifica o ingresa manualmente la tasa oficial antes de valorar inventario o cobrar en caja.
            </div>
        </div>
    ` : `
        <div class="alert alert-info d-flex align-items-start gap-2 mb-0 py-2 px-3 rounded-3" role="status">
            <i class="bi bi-info-circle-fill mt-1 flex-shrink-0" aria-hidden="true"></i>
            <div class="x-small">
                <strong>Ventana BCV (5:00 PM – 8:30 PM):</strong> El sistema verifica cambios automáticamente y te notifica en Asesores. Para proteger márgenes ante brecha cambiaria, usa el margen anti-depreciación.
            </div>
        </div>
    `;

    const anchorProtBtn = renderButton({ id: 'btn-anchor-protected', variant: 'primary', size: 'xs', pill: true, iconLeft: 'bi-shield-check', label: 'Aplicar Protegida', attrs: { 'data-tooltip': 'Calcular y cargar tasa protegida' } });

    const manualField = renderField({
        id: 'manual-rate-input',
        type: 'number',
        label: 'Tasa Operativa ERP (Bs. / USD)',
        value: String(currentRate || usdVal || ''),
        placeholder: 'Ej. 930.00',
        hint: 'Valor global aplicado a cálculos de tu unidad comercial.',
        className: 'mb-0'
    });

    const bufferField = renderField({
        id: 'rate-protection-pct',
        type: 'number',
        label: 'Margen Anti-Depreciación (%)',
        value: String(protectionPct),
        placeholder: '0.00',
        className: 'mb-0'
    });

    return `
        <div class="d-flex flex-column gap-3">
            ${alertBanner}

            <div id="rate-telemetry-slot"></div>

            <div class="rate-card-surface">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
                    <div>
                        <h3 class="h6 mb-0 fw-bold text-main">Protección Anti-Depreciación &amp; Tasa ERP</h3>
                        <span class="x-small text-muted">Fórmula verificable manualmente para resguardar capital ante brecha cambiaria</span>
                    </div>
                    ${anchorProtBtn}
                </div>
                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        ${bufferField}
                        <div id="rate-formula-preview" class="x-small text-muted mt-1 font-monospace">
                            Fórmula: ${formatMoney(usdVal)} × (1 + ${Number(protectionPct).toFixed(2)}%) = Bs. ${formatMoney(protectedRate)}
                        </div>
                    </div>
                    <div class="col-12 col-md-6">${manualField}</div>
                </div>
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2 pt-2 border-top x-small text-muted">
                    <span>Impacto en producto de <strong>$100 USD</strong>:</span>
                    <span id="rate-impact-preview" class="font-monospace">BCV: <strong class="text-main">Bs. ${formatMoney(100 * usdVal)}</strong> · Protegida: <strong class="text-primary">Bs. ${formatMoney(100 * protectedRate)}</strong> · P2P: <strong class="text-warning">Bs. ${formatMoney(100 * usdtAvg)}</strong></span>
                </div>
            </div>

            <div class="rate-card-surface rate-dev-card d-flex align-items-center justify-content-between gap-2">
                <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-stars text-primary fs-5" aria-hidden="true"></i>
                    <div>
                        <strong class="d-block small text-main">Proyección IA de Brecha Cambiaria</strong>
                        <span class="x-small text-muted">Sugerencia automática de cobertura basada en volatilidad de 30 días.</span>
                    </div>
                </div>
                <span class="badge bg-secondary-subtle text-secondary border rounded-pill px-2 py-1 x-small flex-shrink-0">EN DESARROLLO</span>
            </div>
        </div>
    `;
}

export default renderRateOverviewTab;
