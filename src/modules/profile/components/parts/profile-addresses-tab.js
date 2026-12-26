/**
 * @fileoverview profile-addresses-tab - Domicilio Personal y Facturación Personal en 2 columnas.
 * @module modules/profile/components/parts/profile-addresses-tab
 */
import { renderSectionCard } from '@/shared/ui/templates/ui-section-card.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { DOC_TYPES, PHONE_CODES, parseDocId, parsePhone } from '../../logic/profile-field-parsers.js';

export function ProfileAddressesTab(generalData = {}) {
    const home = (generalData.home_address && typeof generalData.home_address === 'object') ? generalData.home_address : {};
    const bill = (generalData.billing_address && typeof generalData.billing_address === 'object') ? generalData.billing_address : {};
    const billDoc = parseDocId(bill.tax_id || generalData.tax_id || '');
    const billTel = parsePhone(bill.phone || generalData.phone || '');

    const homeHtml = `
        <div class="row g-3">
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-country', label: 'País', value: home.country || 'Venezuela', placeholder: 'Ej. Venezuela', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-state', label: 'Estado / Región', value: home.state || '', placeholder: 'Ej. Carabobo', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-city', label: 'Ciudad', value: home.city || '', placeholder: 'Ej. Valencia', className: 'mb-0' })}</div>
            <div class="col-12 col-md-8">${renderField({ id: 'addr-home-line1', label: 'Dirección Residencial', value: home.line1 || '', placeholder: 'Av., urbanización o edificio', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-home-zip', label: 'Código Postal', value: home.zip_code || '', placeholder: '2001', className: 'mb-0' })}</div>
            <div class="col-12">${renderField({ id: 'addr-home-reference', label: 'Punto de Referencia', value: home.reference || '', placeholder: 'Ej. Frente a la plaza', className: 'mb-0' })}</div>
        </div>
    `;

    const copyBtn = renderButton({
        id: 'btn-copy-home-to-billing',
        variant: 'outline',
        size: 'xs',
        pill: true,
        iconLeft: 'bi-copy',
        label: 'Copiar domicilio'
    });

    const billingHtml = `
        <div class="row g-3">
            <div class="col-12">${renderField({ id: 'addr-bill-name', label: 'Nombre o Razón Social', value: bill.legal_name || '', placeholder: 'Ej. Juan Pérez', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-bill-doc-type', type: 'select', label: 'Tipo Doc.', value: billDoc.type, options: DOC_TYPES, className: 'mb-0' })}</div>
            <div class="col-12 col-md-8">${renderField({ id: 'addr-bill-tax', label: 'Número de Documento / RIF', value: billDoc.num, placeholder: 'Ej. 25616593', className: 'mb-0' })}</div>
            <div class="col-12 col-md-4">${renderField({ id: 'addr-bill-phone-code', type: 'select', label: 'País', value: billTel.code, options: PHONE_CODES, className: 'mb-0' })}</div>
            <div class="col-12 col-md-8">${renderField({ id: 'addr-bill-phone', type: 'tel', label: 'Teléfono de Contacto', value: billTel.num, placeholder: 'Ej. 414-0712245', className: 'mb-0' })}</div>
            <div class="col-12">${renderField({ id: 'addr-bill-line1', label: 'Dirección para Recibos', value: bill.line1 || generalData.fiscal_address || '', placeholder: 'Av. / Calle / Edificio', className: 'mb-0' })}</div>
        </div>
    `;

    return `
        <form id="form-profile-addresses" class="d-flex flex-column gap-3">
            <div class="row g-3">
                <div class="col-12 col-xl-6">
                    ${renderSectionCard({
                        icon: 'bi-house-door-fill',
                        title: 'Domicilio Personal',
                        description: 'Ubicación residencial privada (no se comparte en comercios).',
                        className: 'h-100',
                        content: homeHtml
                    })}
                </div>
                <div class="col-12 col-xl-6">
                    ${renderSectionCard({
                        icon: 'bi-receipt-cutoff',
                        title: 'Datos para Recibos Personales',
                        description: 'Opcional para honorarios personales.',
                        headerActions: copyBtn,
                        className: 'h-100',
                        content: billingHtml
                    })}
                </div>
            </div>
        </form>
    `;
}

export default ProfileAddressesTab;
