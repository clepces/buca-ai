# Auditoría Engine UI, BENE v6 y Ubicación Definitiva de Servicios y Utilidades

> **Ruta:** `info/auditoria-agent-ai-engine-ui.md`  
> **Rama:** `feature/profile-modal-audit-polish`  
> **Referencias:** `docs/bene/6.0.0/README.md`, `docs/modules/module-lifecycle-controller.md` (`UMCL v4.0`), `info/auditoria-agent-ai.md`, `info/auditoria-agent-ai-import-cruzada.md`  
> **Principio rector:** **Una sola ubicación definitiva por archivo.** Cero puentes temporales, cero capas de compatibilidad (`legacy-bridge`), cero "aquí o allá".

---

## 1. Pregunta clave: ¿Debe BENE v6 manejar la UI (`TopBar`, `Dock`, `Layouts`, `ModalService`, `Preloader`)?

### Respuesta corta: **NO.**

Según el propio manifiesto de **`docs/bene/6.0.0/README.md`**, la gran evolución de **BENE v6.0.0** consiste en ser un **Motor Ciego (*Blind Engine*)**:

- **Qué SÍ hace BENE v6 (`src/core/engine/`):**
  1. Mide hardware en tiempo real (`FPSMonitor`, `ThermalGuard`, `MemoryGuard`, red DRP).
  2. Calcula multiplicadores numéricos y el nivel de rendimiento (`L0`–`L3`).
  3. Escribe **únicamente** atributos semánticos `data-bne-*` (`data-bne-perf="L0"`) y variables CSS en `:root` (`--bene-fps-factor`).
  4. Se detiene por completo al pasar a segundo plano (`visibilitychange`) o tras 5s de inactividad (`AutoSleepGuard`).
- **Qué NO debe hacer jamás BENE v6:**
  - NO debe renderizar `TopBar`, `DockableNavbar`, `MainLayout` ni `AuthLayout`.
  - NO debe abrir ni cerrar modales (`ModalService`).
  - NO debe registrar botones ni `data-action` (`SharedActions`, `TooltipService`).
  - NO debe controlar flujos de negocio ni rutas.

> **¿Por qué?** Si metes la UI dentro de BENE v6, vuelves a cometer el mismo error de la v5: mezclas **medición de rendimiento** con **pintado de interfaz**. Cuando BENE necesite apagarse, entrar en `L0 Eco` o actualizarse a v6, terminaría rompiendo el header, el menú o los modales.

### Qué mejoras SÍ valen la pena diseñar en BENE v6 (beneficio global real)

| Mejora BENE v6 | Beneficio real para toda la app | Regla respetada |
| :--- | :--- | :--- |
| **1. `AutoSleepGuard` (`visibilitychange` + 5s idle)** | 0% de CPU cuando el usuario no mueve el ratón o cambia de pestaña (ideal para laptops/móviles ERP). | `BENE-RULE-003` |
| **2. `bene-sensor` desacoplado** | Permite mostrar FPS/RAM/estado en el `PerformanceModal` o dev HUD leyendo solo datos numéricos sin bloquear el hilo principal. | `BENE-RULE-002` |
| **3. `@layer bene-effects` en CSS** | Separa CSS base sólido (`L0`) de efectos visuales (Glass, Bento, etc.) sin `!important` ni `element.style`. | `BENE-RULE-001` |
| **4. `PanicSwitch` → `data-bne-perf="L0"`** | Si la GPU/batería cae por debajo del umbral, apaga desenfoques de golpe con **una sola línea** en `<html>`. | `BENE-RULE-001` |
| **5. `prefers-reduced-transparency` + `prefers-reduced-motion` integrados** | BENE respeta automáticamente las preferencias del sistema operativo del usuario. | `BENE-RULE-001` |

---

## 2. ¿Por qué las utilidades puras deben ir en `core/utils/` y qué pasa con `dom.js`?

Imagina una pirámide de **3 pisos** donde la flecha solo puede apuntar **hacia abajo**:

```text
   modules/   (Piso 3 — Negocio: auth, finance, business, profile, workspace)
       ↓
   shared/    (Piso 2 — UI reutilizable: botones, modales, layouts, SCSS)
       ↓
   core/      (Piso 1 — Cimientos puros: kernel, router, eventBus, utils puros)
```

- **Hoy en el código real:**
  - `src/core/` importa `src/shared/utils/logger.js` en **28 archivos** (60 totales con `src/` + `tests/`).
  - `src/core/` importa `src/shared/utils/dom.js` en **9 archivos** (89 totales con `src/` + `tests/`).
- **Por qué eso causa desorden:** porque el **Piso 1 (`core`)** está pidiendo cosas al **Piso 2 (`shared`)**.

### Decisión definitiva para `logger.js` y `dom.js` (sin dudas)

| Archivo | ¿Qué hace? | Ubicación DEFINITIVA | Motivo exacto |
| :--- | :--- | :--- | :--- |
| **`logger.js`** | Imprime registros estructurados con redacción de secretos (no usa HTML de negocio ni SCSS). | **`src/core/utils/logger.js`** | Es infraestructura pura del sistema; todos los pisos lo necesitan. *(Se mantiene la excepción de bootstrap en `src/core/config/environment.js`.)* |
| **`dom.js`** | Manipulación nativa de bajo nivel (`$id`, `$`, `$$`, `$mount`, `$on`, `$create`, `DocumentFragment`). | **`src/core/utils/dom.js`** | `Router`, `ActionDispatcher`, `ThemeManager`, `Kernel` y `DeviceFingerprint` necesitan manipular el DOM base sin depender de `shared/ui/`. Lo **único** puramente visual que no es DOM base (`setButtonLoading`, `setButtonContent`) puede vivir en `src/shared/ui/primitives/ui-button.js` (pero mover `dom.js` primero ya resuelve las 9 dependencias `core -> shared`). |
| **`security.js`** | `escapeHTML()` (protección XSS de strings). | **`src/core/utils/security.js`** | Función pura sin dependencias UI; usada en `telemetry`, modales y plantillas. |

> **¿Mover `logger.js`, `dom.js` y `security.js` rompe la app?**  
> **No rompe la lógica**, porque el código interno no cambia — **pero SÍ exige actualizar la ruta de import en los 60/89 archivos al mismo tiempo** (en un solo commit limpio, sin dejar archivos "puente" vacíos). Luego se valida inmediatamente con `npm run lint && npm run type-check && npm test && npm run build`.

---

## 3. Ubicación Única Definitiva de Cada Archivo en Conflicto (Cero "Aquí o Allá")

Manteniendo estrictamente las **3 capas Clean Core** (`src/core/`, `src/shared/`, `src/modules/` — sin inventar carpetas `src/app/` nuevas):

| Pieza actual | Problema hoy | Ubicación DEFINITIVA ÚNICA | Qué se elimina (cero compatibilidad temporal) |
| :--- | :--- | :--- | :--- |
| **UI Bootstrap en `src/core/kernel.js`** (`TopBar`, `DockableNavbar`, `MainLayout`, `AuthLayout`, `ModalService`, `SharedActions`, `TooltipService`, `PreloaderController`) | `Kernel` importa 8 archivos visuales de `shared/ui/`. | **`src/shared/ui/shell-bootstrap.js`** (se inicializa desde `src/main.js` y escucha eventos `kernel:layout-sync-required` / `kernel:boot:progress` del `EventBus`). | Quitar los 8 imports UI de `src/core/kernel.js`. |
| **`src/core/services/telemetry-service.js`** (230 líneas mezclando datos + HTML) | `core/` importa `ui-telemetry-card.js`, `ui-telemetry-sparkline.js`, `ui-button.js`, `counter-animator.js`. | Dividir en 2 piezas limpias:<br/>• **Datos y preferencias:** `src/core/services/telemetry-store.js` (0 imports de DOM/UI).<br/>• **Renderizado de tarjetas:** `src/shared/ui/services/telemetry-renderer.js`. | Eliminar `src/core/services/telemetry-service.js` y actualizar sus consumidores en el mismo lote. |
| **`src/shared/ui/services/modal/modal-service-v2.js`** (29 archivos lo referencian como `V2`) | Nombre heredado `V2` + puente muerto `modal-legacy-bridge.js` (ningún llamador en `src/` usa ya `micro`/`mini`/`xxl` ni `legacyHtml`). | **`src/shared/ui/services/modal/modal-service.js`** exportando **`ModalService`** / **`modalService`** con JSDoc completo. | **Eliminar** `modal-service-v2.js` y **`modal-legacy-bridge.js`**; quitar ramas `legacyHtml` en `modal-renderer.js:64,104`; actualizar los 29 archivos. |
| **`src/modules/workspace/services/BusinessService.js`** | `BusinessHub` (en `business`) importa de `workspace`, inversión de dominio. | **`src/modules/business/services/business-service.js`** (dominio `business`). | Eliminar `src/modules/workspace/services/BusinessService.js`. |
| **`src/modules/auth/services/UserService.js`** | `profile` importa `UserService` desde `auth` 3 veces, pero `UserService` gestiona `profiles` y `worker_profile`. | **`src/modules/profile/services/user-service.js`** (dominio `profile`). | Eliminar `src/modules/auth/services/UserService.js` (y revisar `ProfileService.js` huérfano para fusionar o retirar). |
| **`AuthService.js` y `SupabaseProvider.js` usados desde `core/` y `profile/`** | `kernel.js:24`, `guards.js:3` y `profile/` importan archivos internos de `auth/`. | **Contrato de identidad en `src/core/services/auth-contract.js`** (o inyección de puertos: `Kernel.registerAuthProvider(...)` y `RouterGuards.registerAALChecker(...)` desde `auth/index.js`). | Quitar imports estáticos `core -> modules/auth` en `kernel.js` y `guards.js`. |
| **`src/core/router/routes.js`** | Importa estáticamente `workspace/routes.js` y `auth/routes.js`. | **Auto-registro:** cada módulo llama `router.addRoutes(routes)` dentro de su `ModuleInit()`. | Dejar `src/core/router/routes.js` solo con metadata base o eliminarlo si no aporta nada. |
| **`src/core/services/KeyboardShortcuts.js`** | Importa `drilldown-menu.js` y `modal-service-v2.js` desde `shared/ui/`. | Emitir `eventBus.emit('ui:escape_pressed')` desde `KeyboardShortcuts.js` y escucharlo en `ModalService` y `DrilldownMenu`. | Quitar ambos imports `shared/ui` de `KeyboardShortcuts.js`. |
| **`src/shared/pages/Error404.js` y `Error500.js`** | Importan `router` directamente creando ciclos dinámicos con `RouteConfig.js`. | Emitir `eventBus.emit('router:navigate', { path: '/' })` en sus botones. | Quitar import de `router` en páginas de error. |
| **`src/modules/workspace/pages/WorkspacePage.js`** | Importa `finance-telemetry-publisher.js` (`finance`) y `BusinessHub.js` (`business`). | Emitir `eventBus.emit('finance:sync-rates')` y renderizar el slot `'workspace:business-hub'` desde **`src/core/module/widget-registry.js`**. | Quitar ambos imports cruzados de `WorkspacePage.js`. |

---

## 4. Impacto de `UMCL v4.0` sobre el Código Actual (Quién tiene conflicto hoy)

| Capa / Módulo | Conflicto con `UMCL v4.0` hoy | Qué se necesita hacer |
| :--- | :--- | :--- |
| **`src/core/`** | No existen `BaseModule`, `CapabilityRegistry` ni `WidgetRegistry`. | Crear `src/core/module/{base-module.js, capability-registry.js, widget-registry.js}` **sin** romper nada existente. |
| **`auth`** | Más cercano a `kind: 'view'` (tiene `routes.js`, `pages/`, `schemas/`, `constants/`), pero no hereda `BaseModule` ni usa `Module*`. | Adaptar `auth/index.js` para registrar sus propias rutas y su `authProvider` en `Kernel`/`RouterGuards`. |
| **`workspace`** | Hoy es `hub` pero importa directo de `finance` y `business`. | Convertir a `hub` puro consumiendo `EventBus` y `WidgetRegistry`. |
| **`business`** | Tiene `BusinessWizardController.js` en la raíz, le falta `constants/` (`MODULE_METADATA`) e importa `BusinessService` desde `workspace`. | Mover `BusinessService` adentro de `business/services/`, añadir `MODULE_METADATA` (`kind: 'modal'`). |
| **`finance`** | Usa `controllers/` en lugar de `logic/` y no tiene `constants/` (`MODULE_METADATA`). | Mover `controllers/` → `logic/` cuando se migre a `UMCL v4.0`, añadir `MODULE_METADATA` (`kind: 'modal'`). |
| **`profile`** | Tiene `ProfileController.js` en la raíz, importa `UserService`/`AuthService`/`SupabaseProvider` desde `auth` y le falta `constants/`. | Recibir `UserService` en `profile/services/`, usar `auth-contract` / `CapabilityRegistry` para MFA, añadir `MODULE_METADATA` (`kind: 'modal'`). |
| **`sandbox`** | No tiene `index.js` ni `constants/` ni ruta registrada. | Dejar como experimento aislado o marcar `status: 'pending'` en `MODULE_METADATA`. |
| **`src/core/engine/`** | BENE v5 está desactivado en `L0` (`engine.js`, 54 líneas). | **Cero conflicto** hoy. Cuando se construya BENE v6, solo debe emitir `data-bne-*` y variables CSS (sin tocar UI). |

---

## 5. Orden de Ejecución Limpio (De Raíz, Cero Cables Picados)

Cada lote se hace en un paso limpio, **sin dejar archivos de compatibilidad**, y se valida con `npm run lint && npm run type-check && npm test && npm run build`:

1. **Lote A — Normalizar `ModalService` (quitar `V2` y `legacy-bridge`):** renombrar `modal-service-v2.js` → `modal-service.js`, eliminar `modal-legacy-bridge.js`, añadir JSDoc completo y actualizar los 29 archivos.
2. **Lote B — Utilidades puras a `core/utils/`:** mover `logger.js`, `dom.js` y `security.js` a `src/core/utils/` y actualizar todos los imports en un solo paso. *(Con esto desaparecen 37+ violaciones `core -> shared` de golpe.)*
3. **Lote C — Separar Telemetría (`store` vs `renderer`):** dividir `telemetry-service.js` en `src/core/services/telemetry-store.js` (0 DOM) y `src/shared/ui/services/telemetry-renderer.js`.
4. **Lote D — Desacoplar `Kernel` de la UI (`shell-bootstrap.js`):** mover la orquestación de `TopBar`, `Dock`, `MainLayout`, `AuthLayout`, `ModalService`, `SharedActions`, `TooltipService` y `PreloaderController` a `src/shared/ui/shell-bootstrap.js` (arrancado desde `src/main.js`) y desacoplar `KeyboardShortcuts.js` vía `ui:escape_pressed`.
5. **Lote E — Limpiar ciclos y reubicar servicios de dominio:** quitar `router` de `Error404`/`Error500`, mover `BusinessService` → `modules/business/services/`, mover `UserService` → `modules/profile/services/`, y auto-registrar rutas por módulo.
6. **Lote F — Infraestructura `UMCL v4.0` + `WidgetRegistry`:** crear `BaseModule`, `CapabilityRegistry` y `WidgetRegistry` en `src/core/module/` para que `workspace` deje de importar `finance` y `business`.
7. **Lote G — BENE v6 (Motor Ciego):** recién cuando A–F estén estables, construir `FPSMonitor`, `ThermalGuard`, `MemoryGuard` y `AutoSleepGuard` dentro de `src/core/engine/`.

---

## 6. Auditoría Específica de Arranque (`main.js`, `kernel.js`, `ui-helper.js`, `system-helper.js`)

Inspección directa en código real antes de iniciar los Lotes A → G:

| Archivo | Líneas | Rol actual | Consumidores reales | Diagnóstico y acción exacta |
|---|---:|---|---|---|
| `src/main.js` | 111 | Entry point de Vite (`index.html:600`). Carga CSS global (`bootstrap-icons`, `main.scss`), registra SW + `online`/`offline`, llama `kernel.boot()` y `kernel.destroy()`. | `index.html:600` | **ROL CORRECTO.** En el futuro solo cambia la línea 8 al migrar a `lucide`. **Bug menor encontrado:** la línea 12 (`import '@/shared/ui/utils/ui-helper.js';`) es un import sin efecto (side-effect muerto); **eliminar en Lote D**. |
| `src/shared/ui/utils/ui-helper.js` | 51 | Exporta únicamente `ScrollManager` (bloqueo de scroll del viewport para modales/overlays). | `modal-service-v2.js:5` *(+ import muerto en `main.js:12`)* | **UBICACIÓN CORRECTA** (`shared/ui/utils/`). No mover a `core/`. |
| `src/core/utils/system-helper.js` | 212 | Abstracción de `window`, History API, `$onWindow`, `safeReload`, `getValidatedOrigin`. | `core/`, `shared/`, `main.js` | **UBICACIÓN CORRECTA** (0 imports hacia `shared/` o `modules/`). Nota: `getValidatedOrigin()` (`:186`) tiene orígenes hardcoded (`https://app.buca.com.ve`, `http://localhost:3000`); parametrizar desde `ENV` en lote futuro. |
| `src/shared/utils/logger.js` | 200 | Registro estructurado con redacción de secretos. | 60 archivos (28 en `core/`) | **Mover a `src/core/utils/logger.js`** (Lote B). |
| `src/shared/utils/dom.js` | 252 | Helpers DOM nativos (`$id`, `$`, `$$`, `$mount`, `$on`, etc.). Ya importa `isBrowser` desde `core/utils/system-helper.js`. | 89 archivos (9 en `core/`) | **Mover a `src/core/utils/dom.js`** (Lote B). |
| `src/core/kernel.js` | 294 | Orquestador de arranque + hoy acoplado a 8 imports UI de `shared/ui/`. | **Solo 3 archivos:** `src/main.js:11`, `tests/kernel-boot.test.js:14`, `tests/password-reset.test.js:347`. | **Bajo radio de impacto.** Al sacar la UI a `src/shared/ui/shell-bootstrap.js` (Lote D), solo hay que actualizar `main.js` y esos 2 archivos de prueba. |

### Conclusión sobre `src/app/`
**NO se creará `src/app/`.** `src/main.js` ya cumple el papel de punto de entrada y ensamblador global (`main.js` conecta `kernel` con `shell-bootstrap.js`), manteniendo estrictamente la arquitectura Clean Core de **3 capas**: `src/core/`, `src/shared/` y `src/modules/`.

### Orden listo para ejecutar
1. **Lote A:** Normalizar `ModalService` (`modal-service-v2.js` → `modal-service.js`, borrar `modal-legacy-bridge.js` y actualizar 29 archivos).
2. **Lote B:** Mover `logger.js`, `dom.js` y `security.js` → `src/core/utils/` (actualizar imports de raíz).
3. **Lote C:** Dividir `telemetry-service.js` → `src/core/services/telemetry-store.js` + `src/shared/ui/services/telemetry-renderer.js`.
4. **Lote D:** Quitar import muerto `ui-helper.js` en `main.js:12`, crear `src/shared/ui/shell-bootstrap.js`, limpiar imports UI de `kernel.js` y `KeyboardShortcuts.js`, y actualizar `tests/kernel-boot.test.js` y `tests/password-reset.test.js`.
5. **Lote E:** Eliminar ciclos dinámicos (`Error404`, `Error500`), mover `BusinessService` → `business/services/`, `UserService` → `profile/services/` y auto-registrar rutas por módulo.
6. **Lote F:** Crear `src/core/module/{base-module,capability-registry,widget-registry}.js` (`UMCL v4.0`).
7. **Lote G:** Desarrollar BENE v6 (Motor Ciego).
