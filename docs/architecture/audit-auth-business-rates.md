# Auditoría Técnica: `auth.users` vs `public.profiles`, Registro Comercial (`businesses`) y Gestión de Tasas

> **Documento:** `docs/architecture/audit-auth-business-rates.md`  
> **Estado:** Auditado y Remediado  

---

## 1. Esquema `auth.users` vs `public.profiles` (Supabase PostgreSQL)

| Dimensión | `auth.users` (Esquema `auth`) | `public.profiles` (Esquema `public`) |
| :--- | :--- | :--- |
| **Propiedad** | Motor GoTrue de Supabase Auth (solo lectura en Dashboard). | Tabla operativa de BUCA AI vinculada 1:1 por `id = auth.users.id`. |
| **Datos** | `id (uuid)`, `email`, `encrypted_password`, `email_confirmed_at`, `confirmation_token`, `recovery_token`, `last_sign_in_at`, `raw_app_meta_data`, `raw_user_meta_data`. | `id (uuid)`, `username`, `email`, `first_name`, `last_name`, `tax_id`, `platform_role`, `active_mode`, `mfa_enabled`, `subscription_master`. |
| **Control de Rol** | `role` (`"authenticated"`) e `is_super_admin` (`NULL`) son **internos de GoTrue/PostgreSQL**. | **`platform_role`** (`super_admin`, `admin`, `user`) protegido por trigger anti-escalada y almacenado en `sessionState.get().currentRole`. |

### Bug RBAC Corregido ✅
- ✅ `RateController._isAdmin()` leía `sessionState.get()?.role` (inexistente) en lugar de `sessionState.get()?.currentRole`. Corregido con diferenciación por nivel:
  - **`super_admin`:** Orquestación de proveedores, prueba de failover y edición de API Keys.
  - **`admin`:** Monitoreo de proveedores y prueba de failover (sin editar API Keys globales).
  - **`user`:** Solo lectura de fuente activa sin exposición de credenciales.

---

## 2. Error HTTP 400 en Registro Comercial (`POST /rest/v1/businesses?select=*`)

### Causa Raíz
1. `BusinessRepository.registerBusiness()` enviaba `id: 'biz_' + Date.now()` a `public.businesses.id`, cuya columna es **`uuid`** (`invalid input syntax for type uuid`).
2. El asistente enviaba 16 campos planos (`rif`, `commercial_name`, `category`, `address`, `iva_apply`, `igtf_apply`, etc.) en la raíz del `INSERT`, cuando `public.businesses` define `id (uuid)`, `owner_id (uuid)`, `name`, `fiscal_id`, `config (jsonb)` y `created_at`.

### Remediación Aplicada ✅
- ✅ Se delega la generación del `uuid` a PostgreSQL (`gen_random_uuid()`).
- ✅ Se mapea `rif` → `fiscal_id` y los metadatos operativos (`commercial_name`, `category`, dirección, teléfono, correo, IVA e IGTF) dentro de `config (jsonb)`.
- ✅ Se reemplaza el evento legacy `notifications:push` por `advisors:push` en `BusinessWizardController`.

---

## 3. Arquitectura de `balance` / `base` y Contingencia Cambiaria

- **`base` (Referencia Operativa):** Tasa BCV oficial + margen anti-depreciación opcional (`Tasa Protegida = BCV × (1 + Margen %)`), con modo contingencia explícito cuando los proveedores externos fallan (sin usar valores hardcoded silenciosos).
- **`balance` (Grado Militar — Dinero Real / Suscripciones):** Debe residir en tabla dedicada (`account_balances` + `balance_ledger` append-only) en centavos (`BIGINT`), con `SELECT` por `(SELECT auth.uid())` y mutaciones exclusivamente vía RPC `SECURITY DEFINER` con `idempotency_key`.

---

## 4. Nuevos Hallazgos Detectados en Auditoría Post-Cambio (Pendientes)

1. **🟠 Fallback `'guest_user'` en `BusinessWizardController.js` (`L184`):**
   - Si `sessionState.get()?.user?.uid` es nulo, `BusinessWizardController.handleSubmit()` asigna `'guest_user'` como `uid` y llama `BusinessRepository.registerBusiness(uid, data)`. Como `public.businesses.owner_id` es `uuid`, esto produciría un **HTTP 400** (`invalid input syntax for type uuid`). Debe bloquearse el envío si no existe un `uid` autenticado válido.
2. **🟡 Preferencias de `Configuración` aún no consumidas por `FinanceModule._startBcvWindowWatcher()`:**
   - `RateController` persiste `buca_bcv_watcher_v1` y `buca_bcv_sync_min_v1` en `localStorage`, pero `FinanceModule._startBcvWindowWatcher()` (`src/modules/finance/index.js`) aún usa un intervalo fijo de `10 min` sin leer dichas preferencias al arrancar o al cambiar.
3. **🟡 Lista estática de proveedores en `rate-config-tab.js`:**
   - `PROVIDERS` muestra `MontosVE API` como `ACTIVO` aunque `MONTOS_VE_KEY` no esté configurada en entorno (`ForexManager.init()` solo lo registra si existe clave). Debe reflejar el estado real de `ForexManager._adapters` (`ACTIVO` vs `SIN CLAVE`).

