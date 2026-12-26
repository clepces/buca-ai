/**
 * @fileoverview profile-addresses-controller - Controlador de Domicilio y Dirección Fiscal.
 * @module modules/profile/logic/profile-addresses-controller
 */
import { $id, $val, $on, setButtonLoading } from '@/shared/utils/dom.js';
import { sessionState } from '@/core/state/session.js';
import { getSupabase, supabase } from '@/core/config/supabase.js';
import { formatDocId, formatPhone } from './profile-field-parsers.js';

export const ProfileAddressesController = {
    bind({ signal, notify, markDirty, clearDirty } = {}) {
        const form = $id('form-profile-addresses');
        if (!form) return;

        $on(form, 'input', () => markDirty?.('addresses'), { signal });

        const copyBtn = $id('btn-copy-home-to-billing');
        if (copyBtn) {
            $on(copyBtn, 'click', () => {
                const composed = [
                    $val('#addr-home-line1'),
                    $val('#addr-home-city'),
                    $val('#addr-home-state'),
                    $val('#addr-home-country')
                ].filter(Boolean).join(', ');
                $val('#addr-bill-line1', composed);
                markDirty?.('addresses');
                notify?.('info', 'Domicilio copiado a dirección de facturación.', 2200);
            }, { signal });
        }

        $on(form, 'submit', async (e) => {
            e.preventDefault();
            const uid = sessionState.get().user?.uid;
            if (!uid) return;

            const submitBtn = $id('btn-save-profile-addresses');
            setButtonLoading(submitBtn, true, 'Guardando...');
            try {
                const home_address = {
                    country: $val('#addr-home-country').trim(),
                    state: $val('#addr-home-state').trim(),
                    city: $val('#addr-home-city').trim(),
                    line1: $val('#addr-home-line1').trim(),
                    zip_code: $val('#addr-home-zip').trim(),
                    reference: $val('#addr-home-reference').trim()
                };
                const billing_address = {
                    legal_name: $val('#addr-bill-name').trim(),
                    tax_id: formatDocId($val('#addr-bill-doc-type'), $val('#addr-bill-tax')),
                    line1: $val('#addr-bill-line1').trim(),
                    phone: formatPhone($val('#addr-bill-phone-code'), $val('#addr-bill-phone'))
                };

                const client = getSupabase() || supabase;
                const { error } = await client
                    .from('profiles')
                    .update({
                        home_address,
                        billing_address,
                        tax_id: billing_address.tax_id || undefined,
                        fiscal_address: billing_address.line1 || undefined,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', uid);

                if (error) throw error;
                clearDirty?.('addresses');
                notify?.('success', 'Direcciones guardadas correctamente.', 2500);
            } catch (err) {
                notify?.('error', err?.message || 'No se pudo guardar las direcciones.', 3500);
            } finally {
                setButtonLoading(submitBtn, false);
            }
        }, { signal });
    }
};

export default ProfileAddressesController;
