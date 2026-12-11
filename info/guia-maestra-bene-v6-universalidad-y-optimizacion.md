# Guía Maestra BENE v6: Nomenclatura `data-bne-*`, Universalidad Multi-CSS y Optimización Extrema

- **Fecha:** 2026-12-10
- **Objetivo:** Servir como guía definitiva de ejecución por **Grupos, Fases y Etapas**, resolver cómo BENE v6 funciona sobre **cualquier CSS o framework externo**, y definir las **utilidades compartidas** para eliminar código repetido y maximizar el rendimiento.

---

## 1. Tabla Canónica de Nomenclatura (`data-bne-*`) — HTML5, CSS y JS

Para cumplir estrictamente con HTML5, `markuplint`, `HTMLElement.dataset` y evitar colisiones entre `bene-*`, `bne-*`, `beme-*` y `data-buca-perf`:

| Legacy / Inconsistente | Canónico Oficial (`v6`) | Acceso JS (`dataset`) | Selector CSS |
| :--- | :--- | :--- | :--- |
| `data-buca-perf` / `bene-perf` / `bne-perf` | **`data-bne-perf="L0\|L1\|L2\|L3"`** | `el.dataset.bnePerf` | `[data-bne-perf="L0"]` |
| `bene-effect` / `.glass-*` | **`data-bne-effect="glassmorphic\|..."`** | `el.dataset.bneEffect` | `[data-bne-effect="glassmorphic"]` |
| `bene-theme` / `data-theme` (puente) | **`data-bne-theme="light\|dark\|oled"`** | `el.dataset.bneTheme` | `[data-bne-theme="dark"]` |
| `bene-motion` | **`data-bne-motion="fluid\|eco\|static"`** | `el.dataset.bneMotion` | `[data-bne-motion="static"]` |
| `bene-contain` | **`data-bne-contain="strict\|content\|none"`** | `el.dataset.bneContain` | `[data-bne-contain="strict"]` |
| `bene-layer` | **`data-bne-layer="base\|overlay\|nested"`** | `el.dataset.bneLayer` | `[data-bne-layer="nested"]` |
| `.buca-thermal-throttle` | **`data-bne-thermal="nominal\|serious\|critical"`** | `root.dataset.bneThermal` | `[data-bne-thermal="critical"]` |
| `.engine-suspended` | **`data-bne-suspended="true\|false"`** | `root.dataset.bneSuspended` | `[data-bne-suspended="true"]` |
| `bene-debug` | **`data-bne-debug="true\|false"`** | `root.dataset.bneDebug` | `html[data-bne-debug="true"]` |
| `bene-ignore` | **`data-bne-ignore`** | `el.dataset.bneIgnore` | `[data-bne-ignore]` |

---

## 2. Universalidad: ¿Cómo Funciona BENE v6 sobre Cualquier CSS o Framework del Mercado?

El reto planteado: *si un proyecto usa Bootstrap, Tailwind CSS, Material, o un CSS propio externo, cada framework define sus propios fondos (`bg-white`, `.card`), sombras (`shadow-sm`) y colores. ¿Cómo aplica BENE v6 sus efectos sin pelear contra esos frameworks ni romperlos?*

### La Solución: Arquitectura de 3 Capas con `@layer` y Adaptador de Tokens

```mermaid
flowchart TB
    Host["Cualquier CSS Base del Mercado\n(Bootstrap / Tailwind / Material / BUCA Base)"]
    LayerOrder["@layer host-base, bene-tokens, bene-effects;"]
    BeneCore["BENE v6 Core (100% Ciego al Framework)\nSolo escribe data-bne-* y --bne-*-factor en :root"]
    Adapter["BeneTokenAdapter (Puente CSS)\n--bne-bg: var(--surface-solid, var(--bs-body-bg, Canvas))"]
    Effects["@layer bene-effects\n[data-bne-effect='glassmorphic'] { ... }"]

    Host --> LayerOrder
    BeneCore -->|"Atributos + Vars"| Effects
    Adapter -->|"Resuelve colores del host"| Effects
    LayerOrder --> Effects
```

1. **Cero `!important` gracias a `@layer`:**
   - El CSS del framework externo vive en `@layer host-base;` (o sin capa si se importa primero).
   - Los efectos de BENE v6 viven en `@layer bene-effects;` declarada **al final**.
   - Cuando `data-bne-perf` está en `L1–L3`, `@layer bene-effects` decora limpiamente encima de `.card` (Bootstrap) o `rounded-xl` (Tailwind) **sin tocar padding, grid, ni display**.
   - Cuando `data-bne-perf="L0"` o BENE está desactivado, las reglas de efecto no aplican y **el CSS del framework original toma el control automáticamente** con 0 conflictos.
2. **Adaptador de Variables de Superficie (Sin Hex Hardcoded):**
   BENE v6 **nunca** define colores propios (`#fff`, `#0f172a`). Usa una cadena de fallback hacia los tokens del organismo host:
   ```css
   :root {
     --bne-host-bg: var(--surface-solid, var(--bs-body-bg, Canvas));
     --bne-host-border: var(--border-subtle, var(--bs-border-color, GrayText));
   }
   ```
3. **Detección de Capacidad del Host (Sin `getComputedStyle` en bucle):**
   BENE no escanea el CSS de cada elemento en JS. El host simplemente marca qué nodos aceptan efectos (`data-bne-effect="glassmorphic"`) o usa un selector de opt-in en CSS (`@layer bene-effects { .card, .ui-card { ... } }`).

---

## 3. Nuevas Utilidades para Eliminar Código Repetido y Maximizar Optimización

En lugar de repetir `setAttribute`, `AbortController`, `IntersectionObserver` y cálculos de fallback en cada monitor o componente:

| Utilidad Nueva Propuesta | Problema que Elimina | Optimización Concreta |
| :--- | :--- | :--- |
| **`BeneAttributeBridge`** | Múltiples módulos llamando `documentElement.setAttribute` / `style.setProperty` por separado. | Agrupa cambios en **un único `requestAnimationFrame`** (batching) y cuantiza `--bne-fps-factor` (`Δ >= 0.05`, min `250ms`) → **-90% recálculos de estilo**. |
| **`ObserverRegistry`** | Cada guard (`FPS`, `Thermal`, `ViewportZone`, `GhostSanitizer`) creando sus propios observers y timers sin teardown unificado. | Un solo `IntersectionObserver` + un `PerformanceObserver('longtask')` + un `AbortController` maestro. `stop()` limpia todo en O(1). |
| **`BeneTokenMixin` (SCSS)** | 20 archivos SCSS repitiendo bloques `[data-bne-perf="L0"] { backdrop-filter: none; ... }`. | Un único `@mixin bne-surface($effect)` que genera el efecto y su degradación `L0` + `@media (prefers-reduced-transparency)` en un solo lugar. |
| **`BeneTelemetryBridge`** | `PerformanceModal` y `TelemetryComponent` duplicando lectura de métricas. | BENE v6 publica `fps`, `tier`, `thermal` y `memory` directo en `TelemetryService` → una sola fuente de verdad. |

---

## 4. Guía de Ejecución por Grupos, Fases y Etapas

### Grupo A — Contención Inmediata y Base Sólida (Sin Riesgo)
- **Fase 1 (Disable BENE v5):** Activar stub *No-Op* en `src/core/engine/engine.js`, reubicar `HUDFeedbackManager.js` a `src/shared/ui/services/`.
- **Fase 2 (Puente CSS Base):** Eliminar `backdrop-filter` por defecto y mapear `.glass-panel` / `.glass-surface` a `--surface-solid` en `_mixins.scss` y `_panels-base.scss`.
- **Fase 3 (Fix Header `1016 × 648`):** Corregir `flex-shrink` en `_topbar_core.scss`, `_topbar_brand.scss` y `topbar-template.js`.

### Grupo B — Limpieza de Workspace y Telemetría Universal
- **Fase 4 (Limpieza `workspace/`):** Eliminar `DashboardPage.js`, `FinanceManager.js`; completar `WorkspacePage.destroy()`; mover `PerformanceModal.js` a `src/shared/ui/components/performance/` (migrado a `ModalServiceV2`).
- **Fase 5 (`TelemetryService v1.0`):** Implementar `telemetry-service.js` + `ui-telemetry-card.js` (`@container`), conectar `forex-manager.js`, `rate-overview-tab.js` (`Usar USD BCV`), `rate-config-tab.js` (`renderPinControl`) y retirar `TelemetryComponent.js`.

### Grupo C — Nomenclatura `data-bne-*`, Clases `.ui-*` y BENE v6
- **Fase 6 (Estandarización HTML5):** Migrar `data-buca-perf` → `data-bne-perf` en `index.html`, `PerformanceStorage.js`, `preloader-controller.js` y SCSS.
- **Fase 7 (Renombrado Semántico):** Reemplazar `.glass-*` en templates JS por `.ui-panel` / `.ui-surface` / `.ui-card` actualizando `FloatingPanelManager.js` y `TopBar.js`.
- **Fase 8 (Motor BENE v6 Universal):** Implementar `BeneAttributeBridge`, `ObserverRegistry` (`longtask`), `@layer bene-effects`, media queries nativas (`prefers-reduced-*`) y retirar `docs/bene/5.3.0/` + `docs/bene/migration-inventory.md`.
