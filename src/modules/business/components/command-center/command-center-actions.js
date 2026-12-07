/**
 * @fileoverview command-center-actions - Handlers delegados del Centro de Comando (Mantiene modal <= 300 líneas).
 * @module modules/business/components/command-center/command-center-actions
 */
import { eventBus } from '@/core/eventBus/index.js';
import { sessionState } from '@/core/state/session.js';
import { DrilldownMenu } from '@/shared/ui/components/drilldown-menu/drilldown-menu.js';
import { $val, $checked, $id, $mount, downloadBlob, setButtonLoading } from '@/shared/utils/dom.js';
import { BusinessRepository } from '../../services/BusinessRepository.js';
import { BusinessOperationsRepository } from '../../services/business-operations-repository.js';
import { validateRifFormat, renderFiscalPreviewCard } from './command-center-detail-view.js';
import { readPaymentMethodsFromDom } from './command-center-payments.js';

export function refreshFiscalSimulator() {
    const box = $id('cc-fiscal-preview');
    if (!box) return;
    const html = renderFiscalPreviewCard({
        ivaApply: $checked('cc-d-iva-apply', true),
        ivaPct: Number($val('cc-d-iva-pct', '16')),
        igtfApply: $checked('cc-d-igtf-apply', true),
        igtfPct: Number($val('cc-d-igtf-pct', '3')),
        absorbIgtf: $checked('cc-d-igtf-absorb', false)
    });
    const tmp = document.createElement('div');
    $mount(tmp, html);
    if (tmp.firstElementChild) box.replaceWith(tmp.firstElementChild);
}

export function exportBusinessesList(list = [], format = 'csv') {
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
        downloadBlob(`buca-unidades-${date}.json`, JSON.stringify(list, null, 2), 'application/json;charset=utf-8;');
        return list.length;
    }
    const cols = ['id', 'name', 'commercial_name', 'rif', 'entity_type', 'tax_regime', 'category', 'municipality', 'city', 'state', 'currency_base', 'currency_tx', 'invoice_prefix', 'status'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...list.map((b) => cols.map((c) => esc(b[c])).join(','))].join('\n');
    downloadBlob(`buca-unidades-${date}.csv`, csv, 'text/csv;charset=utf-8;');
    return list.length;
}

export function openExportDrilldown(triggerEl, list, ctx) {
    if (!list.length) { ctx.notifyHeader('warning', 'No hay unidades comerciales para exportar.', 2000); return; }
    DrilldownMenu.open({
        triggerEl, title: 'Exportar Unidades',
        items: [{ id: 'csv', label: 'Exportar CSV (.csv)', icon: 'bi-filetype-csv' }, { id: 'json', label: 'Exportar JSON (.json)', icon: 'bi-filetype-json' }, { id: 'copy', label: 'Copiar Resumen', icon: 'bi-clipboard-check' }],
        onSelect: async (it) => {
            if (it.id === 'csv') { const n = exportBusinessesList(list, 'csv'); ctx.notifyHeader('success', `CSV exportado (${n} unidad/es).`, 1800); }
            else if (it.id === 'json') { const n = exportBusinessesList(list, 'json'); ctx.notifyHeader('success', `JSON exportado (${n} unidad/es).`, 1800); }
            else if (it.id === 'copy' && navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(list.map((b) => `${b.commercial_name || b.name} (${b.rif || 'Sin RIF'}) [${b.status || 'active'}]`).join('\n'));
                ctx.notifyHeader('success', `Resumen copiado (${list.length} unidad/es).`, 1800);
            }
        }
    });
}

export async function handleSaveBusinessDetail({ btn, ctx, loadItems, currentBiz = null }) {
    const uid = sessionState.get()?.user?.uid;
    const bizId = btn?.dataset?.bizId;
    if (!uid || !bizId) return;

    const nameVal = $val('cc-d-name').trim();
    const rifVal = $val('cc-d-rif').trim().toUpperCase();
    const ivaVal = Number($val('cc-d-iva-pct', '16'));
    const igtfVal = Number($val('cc-d-igtf-pct', '3'));
    const retIvaVal = Number($val('cc-d-ret-iva', '75'));
    const invNext = Number($val('cc-d-inv-next', '1'));

    if (!nameVal) { ctx.notifyHeader('warning', 'La Razón Social es obligatoria.', 2200); return; }
    if (!validateRifFormat(rifVal).valid) { ctx.notifyHeader('warning', 'Corrige el formato del RIF (ej. J-12345678-9).', 2400); return; }
    if (Number.isNaN(ivaVal) || ivaVal < 0 || ivaVal > 100 || Number.isNaN(igtfVal) || igtfVal < 0 || igtfVal > 100) {
        ctx.notifyHeader('warning', 'Los porcentajes de IVA e IGTF deben estar entre 0% y 100%.', 2400);
        return;
    }
    if (Number.isNaN(retIvaVal) || retIvaVal < 0 || retIvaVal > 100) {
        ctx.notifyHeader('warning', 'El porcentaje de Retención IVA debe estar entre 0% y 100%.', 2400);
        return;
    }
    if (Number.isNaN(invNext) || invNext < 1) {
        ctx.notifyHeader('warning', 'El correlativo de factura debe ser mayor o igual a 1.', 2200);
        return;
    }

    setButtonLoading(btn, true, 'Guardando...');
    try {
        await BusinessRepository.updateBusiness(uid, bizId, {
            name: nameVal,
            commercial_name: $val('cc-d-commercial'),
            rif: rifVal,
            branch_code: $val('cc-d-branch', 'SEDE-01'),
            entity_type: $val('cc-d-entity-type', 'juridica'),
            tax_regime: $val('cc-d-tax-regime', 'ordinario'),
            category: $val('cc-d-category'),
            country: $val('cc-d-country', 'VE'),
            state: $val('cc-d-state'),
            municipality: $val('cc-d-municipality'),
            city: $val('cc-d-city'),
            line1: $val('cc-d-line1'),
            reference: $val('cc-d-ref'),
            zip_code: $val('cc-d-zip'),
            phone: $val('cc-d-phone'),
            email: $val('cc-d-email'),
            billing_email: $val('cc-d-billing-email'),
            timezone: $val('cc-d-timezone', 'America/Caracas'),
            legal_representative: { ...(currentBiz?.legal_representative && typeof currentBiz.legal_representative === 'object' ? currentBiz.legal_representative : {}), name: $val('cc-d-rep-name').trim(), role: currentBiz?.legal_representative?.role || 'Representante Legal' },
            currency_base: $val('cc-d-cbase'),
            currency_tx: $val('cc-d-ctx'),
            iva_apply: $checked('cc-d-iva-apply', true),
            iva_general: ivaVal,
            igtf_apply: $checked('cc-d-igtf-apply', true),
            igtf_general: igtfVal,
            igtf_manual_override: $checked('cc-d-igtf-absorb', false),
            is_retention_agent: $checked('cc-d-ret-agent', false),
            retention_iva_default: retIvaVal,
            invoice_prefix: $val('cc-d-inv-prefix', 'FAC-'),
            invoice_next_number: invNext,
            control_number_prefix: $val('cc-d-ctrl-prefix'),
            invoice_footer_note: $val('cc-d-footer-note'),
            payment_methods: readPaymentMethodsFromDom()
        });
        await loadItems();
        eventBus.emit('workspace:refresh_data');
        ctx.notifyHeader('success', 'Ficha fiscal y canales de pago actualizados.', 2200);
    } catch {
        ctx.notifyHeader('danger', 'No se pudo guardar los cambios. Verifique migración SQL o conexión.', 2600);
    } finally {
        setButtonLoading(btn, false);
    }
}

export async function handleInviteStaff({ btn, ctx, loadItems }) {
    const businessId = $val('cc-staff-biz');
    const email = $val('cc-staff-email').trim();
    const role = $val('cc-staff-role', 'worker');
    if (!businessId || !email) {
        ctx.notifyHeader('warning', 'Selecciona unidad comercial e ingresa el correo del colaborador.', 2200);
        return;
    }
    setButtonLoading(btn, true, 'Asignando...');
    try {
        await BusinessOperationsRepository.inviteStaffMember(businessId, email, role);
        await loadItems();
        ctx.notifyHeader('success', `Colaborador ${email} asignado como ${role.toUpperCase()}.`, 2200);
    } catch (err) {
        ctx.notifyHeader('danger', err?.message || 'No se pudo asignar al colaborador.', 2800);
    } finally {
        setButtonLoading(btn, false);
    }
}

export async function handleCreatePosTerminal({ btn, ctx, loadPos }) {
    const businessId = $val('cc-pos-biz');
    const code = $val('cc-pos-code').trim();
    const name = $val('cc-pos-name').trim();
    const invoicePrefix = $val('cc-pos-prefix', 'FAC-').trim();
    if (!businessId || !code || !name) {
        ctx.notifyHeader('warning', 'Completa unidad, código y nombre de la caja POS.', 2200);
        return;
    }
    setButtonLoading(btn, true, 'Creando...');
    try {
        await BusinessOperationsRepository.createPosTerminal({ businessId, code, name, invoicePrefix });
        await loadPos();
        ctx.notifyHeader('success', `Caja ${code.toUpperCase()} creada correctamente.`, 2000);
    } catch (err) {
        ctx.notifyHeader('danger', err?.message || 'No se pudo crear la caja POS.', 2500);
    } finally {
        setButtonLoading(btn, false);
    }
}
