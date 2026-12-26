# Auditoría de Importaciones Cruzadas y Desacoplamiento Clean Core (H-13)

> **Ruta:** `info/auditoria-agent-ai-import-cruzada.md`  
> **Rama:** `feature/profile-modal-audit-polish`  
> **Referencia:** Hallazgo `H-13` de `info/auditoria-agent-ai.md`  
> **Modo:** Documentación y plan de ejecución por lotes (sin aplicar refactorización masiva aún).

---

## 1. Qué es una importación cruzada (y por qué importa)

En una arquitectura **Clean Core de 3 capas**:
- **`src/core/`** (núcleo): no debería conocer módulos de negocio (`src/modules/*`) ni componentes visuales (`src/shared/ui/*`).
- **`src/modules/*`** (dominios): cada módulo (`auth`, `business`, `finance`, `profile`, `workspace`) debería ser independiente. Si `profile` importa archivos internos de `auth`, cambiar `auth` puede romper `profile`.
- **`src/shared/`** (compartido): utilidades, layouts y componentes UI reutilizables que sí pueden usarse desde `modules/`.

Actualmente hay **0 ciclos estáticos**, **3 ciclos dinámicos**, **4 acoplamientos estáticos `core -> modules`**, **11 importaciones cruzadas entre módulos hermanos** y **18 importaciones `core -> shared/ui` (excluyendo `logger.js` y `dom.js`)**.

---

## 2. Inventario Exacto de `core -> modules` (9 en total)

| # | Archivo origen | Línea | Import destino | Tipo | ¿Problema? | Acción sugerida |
|---:|---|---:|---|---|---|---|
| 1 | `src/core/kernel.js` | 24 | `src/modules/auth/services/AuthService.js` | Estática | **SÍ (viola `architect.md`)** | Registrar un proveedor de sesión en `core` o disparar verificación mediante contrato/puerto (`authProvider`) en `ModuleLoader.load('auth')`. |
| 2 | `src/core/router/guards.js` | 3 | `src/modules/auth/services/SupabaseProvider.js` | Estática | **SÍ** | Inyectar `getAssuranceLevel` desde `auth` al arrancar (`RouterGuards.registerAALChecker(fn)`), o leer `supabase.auth.mfa` directamente desde `src/core/config/supabase.js`. |
| 3 | `src/core/router/routes.js` | 7 | `src/modules/workspace/routes.js` | Estática | **SÍ** | Cada módulo registra sus propias rutas al cargarse vía `router.addRoutes(...)` en `index.js`. |
| 4 | `src/core/router/routes.js` | 8 | `src/modules/auth/routes.js` | Estática | **SÍ** | Ídem: `auth/index.js` registra sus rutas al inicializarse en `Kernel.boot()`. |
| 5 | `src/core/ModuleLoader.js` | 13 | `src/modules/workspace/index.js` | Dinámica | No (esperada) | Carga perezosa oficial. |
| 6 | `src/core/ModuleLoader.js` | 14 | `src/modules/auth/index.js` | Dinámica | No (esperada) | Carga perezosa/eager oficial. |
| 7 | `src/core/ModuleLoader.js` | 15 | `src/modules/finance/index.js` | Dinámica | No (esperada) | Carga perezosa oficial. |
| 8 | `src/core/ModuleLoader.js` | 16 | `src/modules/business/index.js` | Dinámica | No (esperada) | Carga perezosa oficial. |
| 9 | `src/core/ModuleLoader.js` | 17 | `src/modules/profile/index.js` | Dinámica | No (esperada) | Carga perezosa oficial. |

---

## 3. Inventario Exacto de Importaciones Cruzadas entre Módulos Hermanos (11)

### Grupo A — `profile -> auth` (8 importaciones, las más frecuentes)

| # | Origen | Línea | Destino | Propuesta |
|---:|---|---:|---|---|
| 1 | `src/modules/profile/components/MFAEnrollmentModal.js` | 3 | `src/modules/auth/services/AuthService.js` | Exponer acciones MFA en `auth/index.js` (contrato público) o mover operaciones de Supabase Auth a `src/core/services/auth-client.js`. |
| 2 | `src/modules/profile/components/MFAEnrollmentModal.js` | 4 | `src/modules/auth/services/SupabaseProvider.js` | Ídem: usar adaptador compartido en `src/core/` o puerto de identidad registrado por `auth`. |
| 3 | `src/modules/profile/components/profile-modal.js` | 7 | `src/modules/auth/services/UserService.js` | **Nota de dominio:** `UserService` maneja el perfil de usuario (`profiles` y `worker_profile`), por lo que pertenece lógicamente a `profile` o a `src/shared/services/`, no a `auth`. |
| 4 | `src/modules/profile/components/profile-modal.js` | 8 | `src/modules/auth/services/SupabaseProvider.js` | Ídem fila 2. |
| 5 | `src/modules/profile/logic/profile-general-controller.js` | 5 | `src/modules/auth/services/UserService.js` | Ídem fila 3. |
| 6 | `src/modules/profile/logic/profile-security-controller.js` | 5 | `src/modules/auth/services/AuthService.js` | Ídem fila 1. |
| 7 | `src/modules/profile/logic/profile-security-controller.js` | 6 | `src/modules/auth/services/SupabaseProvider.js` | Ídem fila 2. |
| 8 | `src/modules/profile/logic/profile-worker-controller.js` | 5 | `src/modules/auth/services/UserService.js` | Ídem fila 3. |

### Grupo B — `business -> workspace` (1 importación)

| # | Origen | Línea | Destino | Propuesta |
|---:|---|---:|---|---|
| 9 | `src/modules/business/components/BusinessHub.js` | 10 | `src/modules/workspace/services/BusinessService.js` | **Inversión clara:** `BusinessService` es del dominio `business`, no de `workspace`. Moverlo a `src/modules/business/services/` (o fusionar responsabilidades con `BusinessRepository`). |

### Grupo C — `workspace -> finance / business` (2 importaciones)

| # | Origen | Línea | Destino | Propuesta |
|---:|---|---:|---|---|
| 10 | `src/modules/workspace/pages/WorkspacePage.js` | 21 | `src/modules/finance/services/finance-telemetry-publisher.js` | `WorkspacePage` emite `eventBus.emit('finance:sync-rates')` (como ya hace `Kernel`), y el módulo `finance` publica sus tarjetas a `TelemetryService`. |
| 11 | `src/modules/workspace/pages/WorkspacePage.js` | 30 | `src/modules/business/components/BusinessHub.js` | `business` registra un slot/widget en un `WidgetRegistry` (en `core` o `shared`) o expone `renderBusinessHub` vía contrato registrado; así `workspace` es un verdadero *Thin Shell* satélite. |

---

## 4. Acoplamientos `core -> shared/ui` relevantes (18, excluyendo `logger.js` y `dom.js`)

- **`src/core/kernel.js`:** importa `TopBar.js`, `DockableNavbar.js`, `MainLayout.js`, `AuthLayout.js` (dyn), `modal-service-v2.js`, `shared-actions.js`, `tooltip-service.js`, `preloader-controller.js`.  
  *(Aceptable temporalmente mientras `Kernel` sea también el bootstrap de UI, o separar en `src/app/bootstrap-ui.js` en el futuro.)*
- **`src/core/services/telemetry-service.js`:** importa `ui-telemetry-card.js`, `ui-telemetry-sparkline.js`, `ui-button.js`, `counter-animator.js`, `security.js`.  
  *(Recomendado separar: `telemetry-store.js` en `core/` sin DOM, y `telemetry-renderer.js` en `shared/ui/`.)*
- **`src/core/services/KeyboardShortcuts.js`:** importa `drilldown-menu.js` y `modal-service-v2.js`.  
  *(Mover el hook de cierre a un evento `ui:escape_pressed` en `EventBus`.)*
- **`src/core/router/RouteConfig.js`:** importa `Error404.js`, `Error401.js`, `Error500.js` (dyn).  
  *(Riesgo bajo; las páginas de error son vistas globales de fallback.)*

---

## 5. Dependencias Circulares Dinámicas (3)

1. `src/core/ModuleLoader.js` → `src/modules/workspace/index.js` → `src/core/router/router.js` → `src/core/ModuleLoader.js`
2. `src/core/router/RouteConfig.js` → `src/shared/pages/Error404.js` → `src/core/router/router.js` → `src/core/router/RouteConfig.js`
3. `src/core/router/RouteConfig.js` → `src/shared/pages/Error500.js` → `src/core/router/router.js` → `src/core/router/RouteConfig.js`

*Ninguna es un ciclo estático de evaluación ES Module (por eso no rompen el arranque actual), pero se resuelven al usar `eventBus.emit('router:navigate', ...)` en `Error404`/`Error500` y `workspace/index.js` en lugar de importar `router` directamente.*

---

## 6. Plan de Ejecución Recomendado (Orden Seguro, Riesgo Bajo → Alto)

| Paso | Lote | Riesgo | Qué se hace | Validación |
|---:|---|---|---|---|
| **1** | Eliminar ciclos dinámicos | Bajo | Cambiar `router.navigate(...)` en `Error404.js`, `Error500.js` y `workspace/index.js` por `eventBus.emit('router:navigate', { path })`. | `npm test` + `npm run build` |
| **2** | `workspace -> finance` | Bajo | Reemplazar llamada directa a `publishFinanceTelemetry` en `WorkspacePage.js:21` por evento `finance:sync-rates`. | `npm test` + prueba visual |
| **3** | Reubicar `BusinessService` | Medio | Mover `workspace/services/BusinessService.js` a `business/services/` (o facade compatible temporal) y actualizar imports. | `npm run lint` + `npm test` + `npm run build` |
| **4** | Reubicar `UserService` | Medio | Mover lógica de perfil de `auth/services/UserService.js` a `profile/services/` (o `shared/services/`). | `npm run lint` + `npm test` + `npm run build` |
| **5** | Contrato `core` ↔ `auth` | Medio-Alto | Inyectar `authProvider` en `Kernel` y `aalChecker` en `RouterGuards`; cada módulo registra sus rutas al cargarse. | `npm test` (incl. `kernel-boot`, `password-reset`, `mfa-*`) |
| **6** | `WidgetRegistry` para `workspace` | Medio | Permitir que `business` registre `BusinessHub` en `workspace` sin import estático desde `WorkspacePage.js`. | `npm run build` + prueba visual |
| **7** | Separar `telemetry-service.js` | Bajo-Medio | Dividir estado/publicación (`core/`) de renderizado DOM (`shared/ui/`). | `npm run lint` + `npm run build` |

> **Recomendación:** Ejecutar **1 lote por sesión/PR**, validando siempre `npm run lint && npm run type-check && npm test && npm run build` antes de pasar al siguiente.
