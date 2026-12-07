# Auditoría ERP: Módulo `business`, Tabla `public.businesses` y Centro de Comando

> **Estado:** Auditoría y Planificación (Sin modificaciones estructurales aplicadas todavía)  
> **Alcance:** `src/modules/business/`, `src/modules/workspace/services/BusinessService.js`, Supabase (`public.businesses`)  
> **Principios:** Cumplimiento legal/fiscal ERP, aislamiento multi-tenant RLS, `$0.00 Cost Guard`, Snapshot Pattern.

---

## 1. Inventario Actual (`public.businesses` y `BusinessRepository.js`)

Actualmente la tabla `public.businesses` y [BusinessRepository.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/services/BusinessRepository.js) manejan **23 columnas**:
- **Identidad y tenant:** `id` (`biz_...`), `owner_id`, `name` (Razón Social), `commercial_name`, `rif`, `category`, `status`, `created_at`, `updated_at`.
- **Ubicación & Contacto:** `phone`, `email`, `state`, `city`, `line1`, `reference`, `zip_code`.
- **Parámetros Fiscales & Pagos:** `currency_base`, `currency_tx`, `iva_apply`, `iva_general`, `igtf_apply`, `igtf_general`, `igtf_manual_override`, `payment_methods` (`jsonb`, actualmente `{}` sin UI).

> [!WARNING]
> **Brecha detectada:** Para un ERP comercial real con facturación y POS, faltan campos legales críticos (régimen tributario, numeración/series de documentos, municipio, país, agente de retención) y `payment_methods` aún no tiene interfaz de configuración en Ficha & Fiscal ni en el Wizard.

---

## 2. Auditoría de Campos: Obligatorios vs. Necesarios vs. Opcionales

### 2.1 Campos Obligatorios Legales (Imprescindibles para Facturar y Cumplir Ley Fiscal)
| Campo | Estado Actual | Tipo Sugerido | Por qué es obligatorio |
| :--- | :--- | :--- | :--- |
| `name` (Razón Social) | Existe | `text` (NOT NULL) | Denominación legal exacta ante el ente tributario (SENIAT / SII / DIAN). |
| `rif` (Registro Fiscal) | Existe (sin strict check en DB) | `text` | Identificador tributario obligatorio en todo comprobante. Debe validarse formato y evitar duplicados activos por `owner_id`. |
| `entity_type` | **Falta** | `text` (`juridica` \| `natural` \| `gubernamental` \| `firma_personal`) | Determina reglas de retención, prefijo de RIF (`J`, `V`, `E`, `G`) y obligaciones contables. |
| `tax_regime` | **Falta** | `text` (`ordinario` \| `contribuyente_especial` \| `formal` \| `exento`) | Define si el comercio actúa como **Contribuyente Especial** (agente de retención IVA/IGTF) o régimen ordinario. |
| `country` & `municipality` | **Faltan** (solo `state`, `city`, `line1`) | `text` | En facturación legal el domicilio fiscal completo requiere país, estado, municipio/parroquia y dirección exacta. |
| `line1`, `state`, `city` | Existen | `text` | Domicilio fiscal principal impreso en encabezados de facturas y notas de crédito. |
| `currency_base`, `currency_tx` | Existen | `text` | Anclaje contable en divisa (`USD`/`EUR`) y moneda de curso/transacción (`VES`/`USD`). |
| `iva_apply`, `iva_general`, `igtf_apply`, `igtf_general`, `igtf_manual_override` | Existen | `bool` / `numeric` | Reglas base de cálculo de impuestos y absorción IGTF. |
| `invoice_prefix` & `invoice_next_number` | **Faltan** | `text` / `bigint` | Numeración correlativa legal de facturas/recibos (ej. `FAC-`, `000001`). Sin esto el POS no puede emitir documentos legales. |

### 2.2 Campos Necesarios de Operación ERP (Cobros, POS, Retenciones y Auditoría)
| Campo | Estado Actual | Tipo Sugerido | Uso en el ERP |
| :--- | :--- | :--- | :--- |
| `payment_methods` | Existe (`jsonb`, `{}`) | `jsonb` | **Urgente darle UI** en Ficha & Fiscal: habilitar Pago Móvil, Transferencia, Zelle, Efectivo USD/VES, Punto de Venta, con datos de cobro (banco, teléfono, cuenta). |
| `is_retention_agent` | **Falta** | `boolean` (default `false`) | Indica si la empresa retiene IVA (75% / 100%) o ISLR a proveedores. |
| `retention_iva_default` | **Falta** | `numeric` (default `75`) | Porcentaje por defecto al registrar compras de proveedores. |
| `billing_email` | **Falta** (solo `email`) | `text` | Correo dedicado para envío de facturas PDF y avisos fiscales, separado del correo comercial general. |
| `timezone` | **Falta** | `text` (default `'America/Caracas'`) | Crítico para cierres de caja Z/X, cortes diarios y timestamps contables exactos por sucursal. |
| `control_number_prefix` | **Falta** | `text` | Serie de número de control fiscal si el país/imprenta digital lo exige. |

### 2.3 Campos Opcionales (Branding, Sucursales y Comodidad Operativa)
| Campo | Estado Actual | Tipo Sugerido | Uso |
| :--- | :--- | :--- | :--- |
| `commercial_name` | Existe | `text` | Nombre de fantasía o marca comercial si difiere de la Razón Social. |
| `category` | Existe | `text` | Rubro comercial (Ferretería, Retail, Alimentos, Servicios). |
| `reference`, `zip_code` | Existen | `text` | Referencia geográfica y código postal. |
| `logo_url` | **Falta** | `text` | Logo de la unidad comercial para el ticket/factura PDF y tarjetas del Workspace. |
| `invoice_footer_note` | **Falta** | `text` | Leyenda legal al pie del ticket (ej. *"Gracias por su compra. Garantía de 7 días"*). |
| `website` / `social_links` | **Falta** | `text` / `jsonb` | Presencia digital en comprobantes y directorio. |
| `branch_code` | **Falta** | `text` (ej. `'SEDE-01'`) | Identificador corto cuando el `owner` opera múltiples sucursales bajo un mismo RIF o grupo. |

---

## 3. Relación entre Ubicación & Contacto del Negocio y el `owner` (Propietario)

### El problema de acoplamiento
Un mismo `owner_id` puede administrar 1 o múltiples unidades comerciales (ej. *"El Rey de las Chaquetas C.A"* y *"Mega Center C.A"*), y además tiene sus propios datos personales en `public.profiles` (teléfono personal, correo de acceso, domicilio personal). **Nunca** deben vincularse por referencia viva, porque si el dueño cambia su teléfono o domicilio personal, alteraría los datos fiscales de sus empresas.

### Estrategia Recomendada (Desacoplamiento + Herencia Opcional)
1. **Copia puntual en el alta (Wizard):** Al registrar una nueva unidad comercial, incluir un botón/switch opcional: *"Importar teléfono y ubicación desde mi perfil de propietario"*. Esto copia los valores como texto independiente en `businesses` (Snapshot), sin enlace vivo.
2. **Representante Legal / Contacto Administrativo (`legal_representative` `jsonb`):** Agregar un objeto opcional en `businesses`:
   ```json
   { "name": "", "tax_id": "", "role": "Representante Legal", "phone": "", "email": "" }
   ```
   Así, aunque el `owner_id` sea el dueño de la cuenta en BUCA AI, la empresa puede tener un gerente o representante legal distinto en su ficha oficial.
3. **Separación clara en UI (`Ficha & Fiscal`):**
   - **Identidad Legal & Tributaria:** Razón Social, RIF, Tipo de Entidad, Régimen, Agente de Retención.
   - **Ubicación Fiscal & Contacto Comercial:** País, Estado, Municipio, Ciudad, Dirección Fiscal, Teléfono Comercial, Correo de Facturación, Representante.
   - **Parámetros Fiscales, Series & Métodos de Pago:** Monedas, IVA/IGTF, Prefijo/Correlativo de Facturas, UI de `payment_methods`.

---

## 4. Plan de Implementación Sugerido (Por Fases)
1. **Fase 1 (Base de Datos):** Migración SQL en `public.businesses` agregando las columnas faltantes con valores por defecto seguros (`DEFAULT`) para no romper los registros existentes.
2. **Fase 2 (UI de `payment_methods` + Campos Legales):** Incorporar en `command-center-detail-view.js` (y en el Wizard) la configuración visual de `payment_methods`, `tax_regime`, `entity_type`, `municipality` y `invoice_prefix`/`invoice_next_number`.
3. **Fase 3 (Validaciones & Snapshots):** Actualizar `BusinessRepository.js` y `BusinessService.js` (Zod) validando campos obligatorios antes de habilitar el módulo POS/Facturación para esa unidad.

---

## 5. Auditoría Post-Refactor (5 Fases del Centro de Comando)

> **Alcance auditado:** `command-center-modal.js`, `command-center-views.js`, `command-center-detail-view.js`, `command-center-extra-views.js`, `BusinessRepository.js`, `_command-center.scss`.

### 5.1 Defectos de Lógica, UX e IXD Detectados

| Severidad | Vista / Archivo | Problema Detectado | Impacto / Solución Requerida |
| :--- | :--- | :--- | :--- |
| **🟠 Media** | `Equipo & Staff` ([command-center-extra-views.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-extra-views.js#L71), [command-center-modal.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-modal.js)) | El switch `[data-cc-toggle-staff]` se renderiza en la tabla, pero **no existe listener `change`** ni método `BusinessRepository.updateStaffStatus()`. Además, `staff.user_id` muestra el UUID crudo en vez del correo/nombre del usuario. | Agregar `updateStaffStatus(uid, staffId, status)` en `BusinessRepository`, conectar el evento `change` y crear vista/join con `public.profiles` para mostrar `email` y nombre. |
| **🟠 Media** | `Equipo & Staff` ([command-center-modal.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-modal.js#L224)) | El botón `+ Asignar` (`[data-cc-assign-role]`) solo dispara una notificación informativa. | Implementar modal/formulario de asignación con búsqueda de usuario por correo (vía RPC `SECURITY DEFINER`) y selección de unidad comercial + rol (`manager` / `worker`). |
| **🟠 Media** | `Ficha & Fiscal` ([command-center-modal.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-modal.js#L200-L221)) | `Guardar Cambios` persiste sin bloquear si `validateRifFormat()` falla o si `IVA %` / `IGTF %` están fuera de `[0, 100]`. | Validar antes de llamar `updateBusiness()` y mostrar alerta en cabecera si el RIF o los porcentajes son inválidos. |
| **🟡 Baja** | `Salud & Sync` ([command-center-extra-views.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-extra-views.js#L132-L136)) | La barra **"Integridad Local vs. Nube"** muestra `100% Sincronizado` de forma fija sin reflejar estado offline (`latencyMs === null`) o `tenantId` huérfano. | Calcular estado real: `100%` si `latencyMs !== null` y el `tenantId` activo existe en `items`; `Desconectado / Caché Local` si falla la sonda. |
| **🟡 Baja** | `Matriz Fiscal` ([command-center-detail-view.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-detail-view.js#L130-L157)) | Se eliminó el acceso directo a `Ficha & Fiscal` desde cada fila al añadir la columna `Impacto al Consumidor`. | Hacer clicable el nombre de la unidad (`data-cc-action="detail"`) para abrir su ficha con un clic. |
| **🟡 Baja** | `Unidades` ([command-center-views.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/components/command-center/command-center-views.js#L92-L110)) | En la cara trasera (`...`), `Tel` y `Correo` no son copiables con clic y el botón `Exportar` exporta siempre todo sin distinguir si hay filtro activo. | Añadir `data-cc-copy` en `Tel` y `Correo` de la cara trasera y ofrecer en `Exportar` la opción de exportar vista filtrada. |

### 5.2 Estado de Arquitectura, Rendimiento y Seguridad Verificado ✅
- ✅ **Cero fugas de memoria:** `onClose()` ejecuta `DrilldownMenu.close(false)` y cancela `unsubCreated` / `unsubRegistered`; todos los `$on` y `KeyboardShortcuts.bindScope` usan `{ signal: ctx.signal }`.
- ✅ **Altura fija y sin layout shift:** `.cc-business-card` mantiene `height: 280px` y transición `ccCardSwap` tanto en cara frontal como trasera.
- ✅ **Aislamiento RLS en mutaciones:** `updateBusiness`, `updateBusinessStatus` y `updateIgtfAbsorption` filtran por `.eq('id', businessId).eq('owner_id', uid)`.

---

## 6. Requerimientos de Base de Datos y Lógica Faltante para el Centro de Comando Completo

Para llevar el **Centro de Comando → Negocios** a nivel ERP de producción, se requiere solicitar/aplicar en Supabase:

1. **Migración en `public.businesses` (Columnas Legales & POS):**
   - `entity_type text DEFAULT 'juridica'`, `tax_regime text DEFAULT 'ordinario'`, `country text DEFAULT 'VE'`, `municipality text DEFAULT ''`, `is_retention_agent boolean DEFAULT false`, `retention_iva_default numeric DEFAULT 75`, `invoice_prefix text DEFAULT 'FAC-'`, `invoice_next_number bigint DEFAULT 1`, `billing_email text DEFAULT ''`, `timezone text DEFAULT 'America/Caracas'`, `logo_url text DEFAULT ''`, `invoice_footer_note text DEFAULT ''`, `legal_representative jsonb DEFAULT '{}'::jsonb`.
   - Índice único parcial recomendado: `UNIQUE (owner_id, rif)` cuando `rif <> ''` para evitar comercios duplicados con el mismo RIF.
2. **UI para `payment_methods` (`jsonb` existente):**
   - Nuevo bloque en `Ficha & Fiscal` para activar/configurar Pago Móvil, Transferencia, Zelle, Efectivo USD/VES y Punto de Venta por unidad.
3. **Soporte Multi-Usuario en `public.staff`:**
   - RPC `SECURITY DEFINER` `invite_staff_member(p_business_id text, p_email text, p_role text)` que resuelva `auth.users`/`public.profiles` sin exponer correos ajenos por RLS, y vista/select enriquecido con `email` y `full_name`.
4. **Nueva Pestaña Recomendada — `Bitácora & Auditoría` (`public.activity_log`):**
   - Consultar `activity_log` filtrado por `tenant_id` (con `.range(0, 19)` bajo `$0.00 Cost Guard`) para ver cambios de tasa, ediciones fiscales y pausas de unidad directamente dentro del Centro de Comando.
5. **Nueva Pestaña Recomendada — `Sucursales & Cajas POS` (`public.pos_terminals`):**
   - Tabla hija por `business_id` para registrar cajas, series de facturación independientes y estados de apertura/cierre Z.

---

## 7. Auditoría de Compatibilidad y Riesgos Detectados Pre-Inicio (Verificado contra Supabase)

> **Propósito:** Garantizar cero regresiones ("cero cable picado ni interfaz rota") antes de ejecutar cambios de código o migraciones SQL.

### 7.1 Bug Oculto Confirmado en Vivo (`public.staff` — HTTP 400) 🔴
Al consultar el esquema real de PostgREST en Supabase (`rdvezglzxjjcfbodpfzo.supabase.co`):
- **`public.staff` columnas reales:** `id`, `business_id`, `user_id`, `role`, `created_at`, `updated_at`.
- **Columnas inexistentes:** `status`, `email`.
- **Problema actual en código:** [BusinessRepository.js](file:///c:/wamp64/www/Clepces/projects/buca-ai/src/modules/business/services/BusinessRepository.js#L167) consulta `.select('id, business_id, user_id, role, status, created_at')`, lo cual genera **HTTP 400 (`column staff.status does not exist`)** en cada carga del Centro de Comando cuando el usuario tiene negocios (capturado silenciosamente devolviendo `[]`).
- **Solución:**
  1. Inmediata (código): Quitar `status` del `SELECT` actual hasta que exista en BD, o agregar `status text NOT NULL DEFAULT 'active'` en la migración SQL de `public.staff` junto con `email` / vista con `public.profiles`.

### 7.2 Esquema Verificado de `public.activity_log` (`tenant_id` vs `business_id`) ✅
- **Columnas reales:** `id`, `tenant_id`, `user_id`, `action`, `title`, `details`, `category`, `created_at` (`business_id` **no existe**).
- **¿Por qué `tenant_id` y no `business_id`? (Sin duplicación):** `activity_log` y `finance_rates` registran tanto eventos globales del usuario (`tenant_id = 'default'` / `'PERSONAL'`) como eventos de una empresa (`tenant_id = 'biz_...'`). En cambio, `staff` y futuras tablas hijas (`pos_terminals`) usan `business_id` porque dependen estrictamente de una empresa (`FK -> public.businesses(id)`). **No se debe agregar `business_id` a `activity_log`** para evitar duplicar columnas.
- **Compatibilidad:** La futura pestaña **Bitácora & Auditoría** debe filtrar estrictamente por `.eq('tenant_id', bizId)` con `.range(0, 19)` (`$0.00 Cost Guard`).

### 7.3 Garantías de No-Ruptura ("Cero Cable Picado") al Iniciar
1. **Migración Aditiva Segura (`DEFAULT`):** Todas las columnas nuevas en `public.businesses` y `public.staff` llevarán `DEFAULT` no nulo para que `BusinessHub`, `BusinessService.js` y `BusinessWizardController.js` sigan funcionando sin fallos durante y después del despliegue.
2. **Límite de 300 líneas por archivo:** `command-center-modal.js` (264 líneas) está cerca del tope; los nuevos handlers (`payment_methods`, validación de guardado, staff, filtro en Matriz Fiscal) se extraerán a helpers dedicados (`command-center-actions.js` / `command-center-payments.js`) para mantener todos los archivos `<= 300` líneas.
3. **Sincronización de Contratos:** Cualquier campo nuevo en `BusinessRepository.updateBusiness()` se reflejará en `CreateBusinessInputSchema` de `BusinessService.js` para mantener coherencia entre módulos.
4. **Seguridad RLS $O(1)$:** Toda nueva tabla (`pos_terminals`) o RPC (`invite_staff_member`) aplicará `(SELECT auth.uid())`, `SECURITY DEFINER` y `SET search_path = public, pg_temp`.

---

## 8. Fase Final (Post-Implementación): Limpieza y Actualización de `docs/`

Una vez completadas todas las correcciones de código y migraciones SQL de BD:
1. **Depurar documentación legacy en `docs/`:** Revisar `docs/database/schema-and-tables.md` (actualizar `businesses`, `staff` y `activity_log` con las columnas reales verificadas), `docs/architecture/` y referencias obsoletas a `ModalService` legacy o `notifications:push`.
2. **Documentar lo nuevo:** Registrar la arquitectura del **Centro de Comando v2 (`ModalServiceV2`)**, la plantilla global `ui-pagination.js`, `ui-button.js` (`cornerBadge`), las nuevas columnas ERP/fiscales de `public.businesses`, y el flujo de `public.staff` + `public.activity_log`.
