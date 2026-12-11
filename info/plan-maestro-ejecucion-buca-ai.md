# Plan Maestro de Ejecución — B.U.C.A. AI (Consolidado Final)

- **Fecha:** 2026-12-10
- **Rama base actual:** `main` (`1b8e0cb`, `v1.2.0-alpha`)
- **Objetivo:** Consolidar **todas** las auditorías realizadas en un único plan ordenado por **Grupos, Fases y Etapas**, listo para iniciar la codificación sin regresiones, sin fugas de memoria y con máxima optimización.

---

## 1. Arquitectura de BENE v6: Micro-Kernel + Plugins (Anti-Fugas, Anti-Bug)

A diferencia de BENE v5 (una clase monolítica `GraphicsEngine` con constructor pesado y monitores acoplados), **BENE v6** se diseñará bajo el patrón **Micro-Kernel + Plugins Desmontables** (`createBeneCore({ env, plugins })`):

```mermaid
flowchart TB
    Env["PlatformAdapter (env)\nEn BUCA: src/core/utils/ (runOnIdle, $onWindow, isBrowser)\nEn externo: globalThis fallback"]
    Core["BeneCore (~150 líneas)\nEstado + BeneAttributeBridge + AbortController + use()/unuse()"]
    Plugins["Plugins Removibles (cada uno con su AbortSignal)"]
    P1["fps-burst-plugin (PerformanceObserver longtask)"]
    P2["thermal-guard-plugin (ComputePressure / Battery)"]
    P3["memory-guard-plugin (performance.memory + fallback)"]
    P4["viewport-zone-plugin (IntersectionObserver único)"]
    P5["os-media-plugin (prefers-reduced-motion/transparency)"]
    P6["telemetry-bridge-plugin (exporta a TelemetryService)"]
    UI["UI Declarativa (shared/ui)\nModalServiceV2 + TelemetryService\n(lee getSnapshot() y getControlSchema())"]

    Env --> Core
    Core --> Plugins
    P1 & P2 & P3 & P4 & P5 & P6 --> Plugins
    Core -->|"data-bne-* + --bne-*-factor\nen @layer bene-effects"| DOM["Cualquier CSS Base\n(BUCA / Bootstrap / Tailwind)"]
    Core -->|"getSnapshot() / getControlSchema()"| UI
```

### Reglas de Oro de Escalabilidad y Cero Fugas
1. **Separación Core vs Shared:** `src/core/engine/` nunca importa ni renderiza HTML. `src/shared/ui/` consume `getSnapshot()` y `getControlSchema()`.
2. **Plugins con `AbortSignal`:** Al llamar `beneCore.unuse('fps-burst')` o `beneCore.destroy()`, el `AbortController` del plugin aborta todos sus observers, timers y listeners automáticamente.
3. **Presupuesto de Efectos (`data-bne-layer`):** Máximo 2 capas `backdrop-filter` simultáneas; cualquier nodo `nested` dentro de otra capa apaga su blur en CSS puro para evitar colapsar la vista.
4. **Universalidad `@layer`:** `@layer host-base, bene-tokens, bene-effects;` permite decorar Bootstrap, Tailwind o CSS propio sin `!important` ni hex hardcoded.

---

## 2. Plan de Ejecución Pendiente (Ordenado para Codificar)

### Grupo 1 — Estabilidad Inmediata, Header & Limpieza de Workspace
1. **Etapa 1.1 — Fix Header Responsive (`1016 × 648`):**
   - Corregir `flex-shrink` en `src/shared/styles/neural/layout/header/_topbar_core.scss`, `_topbar_brand.scss` y contracción de etiquetas en `topbar-template.js` para que el avatar `SA` nunca se corte.
2. **Etapa 1.2 — Disable Total BENE v5 + Puente CSS Base Sólido:**
   - Convertir `src/core/engine/engine.js` en stub *No-Op* seguro (`L0` sólido por defecto, 0 monitores activos).
   - Reubicar `HUDFeedbackManager.js` a `src/shared/ui/services/HUDFeedbackManager.js`.
   - Mapear `.glass-panel` / `.glass-surface` / `.glass-card` en `_mixins.scss` y `_panels-base.scss` a `--surface-solid` sin `backdrop-filter` (cero ruptura de selectores JS).
3. **Etapa 1.3 — Limpieza de `workspace/`:**
   - Eliminar archivos muertos (`DashboardPage.js`, `FinanceManager.js`).
   - Completar `WorkspacePage.destroy()` (`BannerComponent.destroy()`, `WorkspaceNavRibbon.destroy()`).

### Grupo 2 — `TelemetryService v1.0` & `ModalService` (`v2.1` → `v2.2`, normalizando nombre sin sufijo `V2`)
4. **Etapa 2.1 — Implementar `TelemetryService v1.0`:**
   - Crear `src/core/services/telemetry-service.js` (lógica hueca, `getSnapshot`, `renderPinControl`, `bindPinControls`) + `src/shared/ui/templates/ui-telemetry-card.js` (`@container`) + `_telemetry-cards.scss`.
   - Conectar `forex-manager.js`, reemplazar `TelemetryComponent.js` en Workspace, y unificar `rate-overview-tab.js` (`Usar USD BCV`) y `rate-config-tab.js` (`workspaceAnchored`).
5. **Etapa 2.2 — `ModalService` (`v2.1` → `v2.2`) + Refactor Perfil (`info/refactor-perfil-modal-v2.md`):**
   - Implementar plantillas base limpias (`ui-section-card.js`, `ui-subtabs.js`, `ui-keyvalue-meta.js`, `modal-empty-state.js`).
   - Añadir `body.navAvatar` y `body.navWidth` opt-in en `ModalNavController`.
   - Ejecutar fases del modal de Perfil (migrando `MFAEnrollmentModal.js` a `v2.1`) y migrar `PerformanceModal.js` a `src/shared/ui/components/performance/` usando `ModalService` + `getControlSchema()`.
   - En `v2.2` (al retirar los 7 consumidores legacy v1): renombrar/normalizar `ModalServiceV2` → `ModalService` como nombre único oficial.

### Grupo 3 — Nomenclatura `data-bne-*`, Motor BENE v6 & Limpieza Final de Docs
6. **Etapa 3.1 — Migración `data-buca-perf` → `data-bne-perf` y `.glass-*` → `.ui-*`:**
   - Actualizar `index.html`, `PerformanceStorage.js`, `preloader-controller.js`, SCSS y templates JS (`TopBar.js`, `FloatingPanelManager.js`, etc.).
7. **Etapa 3.2 — Implementación Modular BENE v6 (Opcional / Opt-in):**
   - Crear `BeneCore` + `BeneAttributeBridge` + `ObserverRegistry` + plugins removibles y `@layer bene-effects`.
8. **Etapa 3.3 — Cierre Documental y Git:**
   - Eliminar `docs/bene/5.3.0/` y `docs/bene/migration-inventory.md`; actualizar `README.md`, `CHANGELOG.md`, `AGENTS.md`, `docs/README.md`.
   - Validar `npm run lint`, `npm run type-check`, `npm test` y `npm run build` tras cada etapa.

---

## 3. Anatomía de `src/core/engine/` (`graphics.js`) y Expansión de `src/core/utils/` (0 `window.*` / 0 `document.*`)

### 3.1 Estructura Modular Tipo Rompecabezas (`src/core/engine/`)
Siguiendo el estándar de `docs/modules/core-modules.md`, cada pieza se acopla/desacopla limpiamente (`< 300 líneas`, `kebab-case`):

```text
src/core/engine/
  ├── index.js                      # Singleton + export unificado
  ├── graphics.js                   # Clase GraphicsEngine (constructor, init, use, unuse, applyTier, getSnapshot, getControlSchema, destroy)
  ├── bene-attribute-bridge.js      # Batching rAF para data-bne-* y --bne-*-factor vía core/utils
  ├── bene-observer-registry.js     # Registro único de PerformanceObserver / IntersectionObserver + AbortController
  ├── bene-control-schema.js        # Descriptor declarativo exportado hacia UI (ModalService / TelemetryService)
  ├── constants/
  │     └── bene-tiers.js           # L0..L3 y pesos de efectos
  └── plugins/                      # Piezas enchufables (cada una recibe { bridge, observers, signal, setState })
        ├── fps-burst-plugin.js
        ├── thermal-guard-plugin.js
        ├── memory-guard-plugin.js
        ├── viewport-zone-plugin.js
        ├── os-media-plugin.js
        └── telemetry-bridge-plugin.js
```

### 3.2 Contrato de la Clase en `graphics.js`
- `constructor({ env, plugins = [] } = {})`: Inicializa estado (`profile: 'L0'`, `plugins: new Map()`, `abortController: null`), conecta `env` (por defecto `src/core/utils/`). **Cero llamadas al DOM en el constructor.**
- `init()`: Crea `AbortController`, arranca `BeneAttributeBridge`, carga preferencias locales y registra cada plugin con `use(plugin)`. Idempotente.
- `use(plugin)` / `unuse(id)`: Enchufa o desenchufa un plugin en caliente; al hacer `unuse(id)` aborta el `AbortSignal` exclusivo de ese plugin sin afectar al resto.
- `applyTier(tier, { manual = false } = {})`: Valida `L0–L3`, actualiza estado y delega al `BeneAttributeBridge`.
- `getSnapshot()` / `getControlSchema()`: Exportan datos puros y arreglo de controles para la UI.
- `destroy()`: Desmonta todos los plugins, aborta el `AbortController` maestro, vacía observers y deja estado limpio.

### 3.3 Expansión de `src/core/utils/` (Verificada sin colisiones con `src/shared/utils/dom.js`)
Para garantizar **0 llamadas directas a `window.*` o `document.*`** dentro de `src/core/engine/`:

| Helper a agregar en `src/core/utils/` | Reemplaza llamada directa a | Colisión con `dom.js` / `utils` |
| :--- | :--- | :---: |
| `setRootDataset(key, value)` / `getRootDataset(key)` | `document.documentElement.dataset.*` | ✅ 0 colisiones |
| `setRootCssVar(name, value)` | `document.documentElement.style.setProperty` | ✅ 0 colisiones |
| `matchMediaQuery(query)` / `onMediaQueryChange(q, fn, signal)` | `window.matchMedia(...)` | ✅ 0 colisiones |
| `isDocumentHidden()` / `onVisibilityChange(fn, signal)` | `document.hidden` / `visibilitychange` | ✅ 0 colisiones |
| `requestFrame(cb)` / `cancelFrame(id)` | `window.requestAnimationFrame` | ✅ 0 colisiones |
| `getHardwareCapabilities()` | `navigator.deviceMemory`, `hardwareConcurrency`, `connection`, `devicePixelRatio` | ✅ 0 colisiones |
| `createOffscreenCanvas()` | `document.createElement('canvas')` | ✅ 0 colisiones |

*(Ya existen en `src/core/utils/`: `isBrowser`, `runOnIdle`, `$onWindow`, `$offWindow`, `getViewportWidth`, `getViewportHeight`, `sleep`, `withTimeout`).*
