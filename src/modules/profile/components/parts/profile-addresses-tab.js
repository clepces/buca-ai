/**
 * @fileoverview profile-addresses-tab - Domicilio Personal y Dirección de Facturación independientes.
 * @module modules/profile/components/parts/profile-addresses-tab
 */
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';

export function ProfileAddressesTab(generalData = {}) {
    const home = (generalData.home_address && typeof generalData.home_address === 'object') ? generalData.home_address : {};
    const bill = (generalData.billing_address && typeof generalData.billing_address === 'object') ? generalData.billing_address : {};

    const homeHtml = `
        <div class="row g-3">
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-country', label: 'País', value: home.country || 'Venezuela', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-state', label: 'Estado / Región', value: home.state || '', placeholder: 'Ej. Carabobo', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-city', label: 'Ciudad', value: home.city || '', placeholder: 'Ej. Valencia', className: 'mb-0' })}</div>
            <div class="col-12 col-md-8">${renderField({ id: 'addr-home-line1', label: 'Dirección Residencial', value: home.line1 || '', placeholder: 'Av., Urbanización, Edificio/Casa', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-zip', label: 'Código Postal', value: home.zip_code || '', placeholder: '2001', className: 'mb-0' })}</div>
        </div>
    `;

    const copyBtn = renderButton({
        id: 'btn-copy-home-to-billing',
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-copy',
        label: 'Copiar desde domicilio'
    });

    const billingHtml = `
        <div class="row g-3">
            <div class="col-12 col-md-6">${renderField({ id: 'addr-bill-name', label: 'Razón Social de Facturación', value: bill.legal_name || '', placeholder: 'Nombre o Razón Social', className: 'mb-0' })}</div>
            <div class="col-12 col-md-6">${renderField({ id: 'addr-bill-tax', label: 'RIF / NIT Fiscal', value: bill.tax_id || generalData.tax_id || '', placeholder: 'J-00000000-0', className: 'mb-0' })}</div>
            <div class="col-12 col-md-8">${renderField({ id: 'addr-bill-line1', label: 'Dirección Fiscal Completa', value: bill.line1 || generalData.fiscal_address || '', placeholder: 'Dirección registrada ante el SENIAT', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-bill-phone', label: 'Teléfono Fiscal', value: bill.phone || generalData.phone || '', placeholder: '+58 412 0000000', className: 'mb-0' })}</div>
        </div>
    `;

    return `
        <form id="form-profile-addresses" class="d-flex flex-column gap-3">
            ${renderSectionCard({
                icon: 'bi-house-door-fill',
                title: 'Domicilio Personal',
                description: 'Ubicación residencial privada del operador (no se imprime en facturas).',
                content: homeHtml
            })}
            ${renderSectionCard({
                icon: 'bi-receipt-cutoff',
                title: 'Dirección de Facturación / Fiscal',
                description: 'Datos fiscales independientes utilizados al emitir comprobantes.',
                headerActions: copyBtn,
                content: billingHtml
            })}
        </form>
    `;
}

export default ProfileAddressesTab;
