# Auditoría de Documentación, Raíz Markdown y Desactivación Total de BENE v5.*.* (Migración a CSS Base + v6)

- **Fecha:** 2026-12-10
- **Modo:** Auditoría de solo lectura (sin modificaciones al código ni a archivos fuera de `info/`)
- **Rama auditada:** `main` (`1b8e0cb`, `package.json` = `1.2.0-alpha`)

---

## 1. Auditoría de Archivos Markdown en la Raíz del Proyecto

| Archivo | Estado | Hallazgos Exactos | Acción Recomendada |
| :--- | :---: | :--- | :--- |
| `README.md` | ⚠️ Desactualizado | Badge de versión muestra `1.1.24-alpha` (la app está en `1.2.0-alpha`); describe el motor gráfico BNE v5 como activo y no enlaza `modal-service-v2.md` ni `telemetry-service.md`. | **Actualizar** badge a `1.2.0-alpha`, ajustar descripción de UI Base Limpia / BENE v6. |
| `CHANGELOG.md` | ⚠️ Desactualizado | Última entrada registrada es `[1.1.24-alpha] - 2026-11-26`. Faltan `1.2.0-alpha` (ERP Fiscal, Command Center 5 fases, Breadcrumb Supabase, HUD Position, Advisor Realtime). | **Agregar** sección `[1.2.0-alpha]` manteniendo historial anterior. |
| `AGENTS.md` | ⚠️ Corrección menor | Regla 4 (`BNE-RULE-001`) aún asume `backdrop-filter: blur(...)` activo y menciona fallback `[data-buca-perf="L0"]` legacy. | **Actualizar** Regla 4 hacia CSS Base Sólido por defecto y atributo único `bne-perf`. |
| `CONTRIBUTING.md` | ✅ Estable (menor) | Estándares Vanilla JS, 300 líneas, `kebab-case` siguen vigentes; revisar si menciona BNE v5 en secciones inferiores. | **Conservar** con ajuste menor de versión/BENE. |
| `SECURITY.md` | ✅ Estable | Políticas RLS `InitPlan O(1)` y RPCs vigentes y alineadas con Supabase. | **Conservar** sin cambios mayores. |

---

## 2. Auditoría de `docs/` (Legacy a Eliminar vs Estable con Correcciones)

| Ruta en `docs/` | Clasificación | Diagnóstico | Acción Recomendada |
| :--- | :---: | :--- | :--- |
| `docs/bene/5.3.0/README.md`<br>`docs/bene/5.3.0/scss-tokens.md` | 🔴 **LEGACY** | Documentan el motor BNE v5.3.0 que se va a desactivar por completo. | **Eliminar** carpeta `docs/bene/5.3.0/` tras completar el *Disable Total* de BNE v5. |
| `docs/bene/migration-inventory.md` | 🟡 **TEMPORAL** | Inventario de transición `data-buca-perf` → `bne-perf` (22 coincidencias). | **Conservar durante la migración** como checklist y **eliminar** al llegar a 0 usos de `data-buca-perf`. |
| `docs/bene/attribute-migration.md` | 🟡 **TEMPORAL** | Guía de migración de atributos v5 → v6. | **Conservar** hasta finalizar Fase 3; luego archivar o resumir en `docs/bene/6.0.0/`. |
| `docs/bene/6.0.0/*` (10 archivos) | ✅ **VIGENTE (Objetivo)** | Especificación del futuro motor BENE v6 basado en atributos (`bne-perf`). | **Conservar** y alinear `performance-modal-ui.md` cuando `PerformanceModal` migre a `ModalServiceV2`. |
| `docs/README.md` | ⚠️ **Corrección menor** | Contiene referencias a versiones `1.1.*` y no indexa `docs/ui/modal-service-v2.md` ni `docs/services/telemetry-service.md`. | **Actualizar índice** y versión global a `1.2.0-alpha`. |
| `docs/ui/components-catalog.md` | ⚠️ **Corrección menor** | Referencia componentes legacy (`ModalService` v1 / `TelemetryComponent`). | **Actualizar** apuntando a `ModalServiceV2` y `TelemetryService`. |
| `docs/events/event-catalog.md` | ⚠️ **Corrección menor** | Faltan eventos nuevos (`header:open_biz_selector`, `ui:hud_position_changed`, `telemetry:*`) y menciona `1.1.*`. | **Actualizar** catálogo de eventos. |
| `docs/architecture/*`, `docs/database/*`, `docs/modules/*`, `docs/security/*`, `docs/api/*`, `docs/notifications/*` | ✅ **Estable (menor)** | Estructura limpia; solo actualizar pies/cabeceras `1.1.*` → `1.2.0-alpha` y menciones puntuales a `TelemetryComponent` en `core-modules.md`. | **Conservar** con ajustes menores de versión. |

---

## 3. Auditoría Técnica: Desactivación Total de BENE v5.*.* y Migración a CSS Base

### 3.1 Grafo de Dependencias Actual vs Arquitectura Objetivo (Cero Cables Picados)

```mermaid
flowchart TB
    subgraph Hoy["Estado Actual (Acoplado BNE v5 + Glass)"]
        K1["kernel.js\ninit / scan / calibrate / destroy"] --> GE["GraphicsEngine v5.3.0\n(src/core/engine/*)"]
        PM1["PerformanceModal.js\nPerformanceD3Dashboard.js"] --> GE
        HTML1["index.html + Preloader\ndata-buca-perf"] --> SCSS1["56 archivos con .glass-*\ny backdrop-filter"]
    end

    subgraph Puente["Paso Intermedio Seguro (Cero Ruptura)"]
        K2["kernel.js"] --> STUB["GraphicsEngine No-Op / Disabled\n(perfil fijo 'L1' / solid, 0 monitores)"]
        HTML2["index.html\nbne-perf='L0' / base sólida"] --> SCSS2[".glass-panel / .glass-surface\nmapeados a --surface-solid (sin blur)"]
    end

    subgraph Final["Estado Final Limpio (CSS Base + BENE v6 Ready)"]
        K3["kernel.js\n(sin motor v5)"] --> CSS["CSS Base Sólido (.ui-surface, .ui-panel)\n+ atributos bne-perf (v6)"]
        HUD["HUDFeedbackManager.js\n(movido a shared/ui/services/)"] --> CSS
        PM2["PerformanceModal (v2)\n(movido a shared/ui/components/)"] --> CSS
    end

    Hoy -->|"Fase 1 & 2"| Puente
    Puente -->|"Fase 3 & 4"| Final
```

### 3.2 Inventario Completo de Acoplamientos Detectados en `src/`, `index.html` y `tests/`

#### A. Consumidores JS de `GraphicsEngine` (`src/core/engine/*`)
1. `src/core/kernel.js`:
   - `L13`: `import GraphicsEngine from '@/core/engine/engine.js'`
   - `L69`: `await GraphicsEngine.init()`
   - `L76`: `GraphicsEngine.scan()`
   - `L142`: `eventBus.on('engine:recalibrate', () => GraphicsEngine.calibrate())`
   - `L155`: `PerformanceStorage.recordLoadTime(performance.now(), GraphicsEngine.profile)`
   - `L306`: `GraphicsEngine?.destroy?.()`
2. `src/modules/workspace/components/PerformanceModal.js` & `PerformanceD3Dashboard.js`:
   - Leen `GraphicsEngine.profile`, `GraphicsEngine.VERSION`, `GraphicsEngine.getCurrentStats()` y llaman `GraphicsEngine.applyTier(profile)`.
3. `src/core/engine/services/HUDFeedbackManager.js`:
   - **Alerta de reubicación:** Es el gestor de toasts HUD de toda la app, pero vive dentro de `src/core/engine/services/` y consulta `.buca-thermal-throttle` en `L127`. **No debe eliminarse**; debe moverse a `src/shared/ui/services/HUDFeedbackManager.js` y quitar la dependencia de `.buca-thermal-throttle`.
4. `tests/`: No hay dependencias directas bloqueantes en los tests actuales, pero `kernel-boot.test.js` ejecuta `Kernel.boot()`, por lo que si `GraphicsEngine` desaparece sin actualizar `kernel.js` o dejar un stub seguro, `Kernel.boot()` fallaría o caería en el `catch` de fallback.

#### B. Atributos Legacy (`data-buca-perf`, `buca-thermal-throttle`, `data-buca-tier`)
Detectados en **24 archivos**:
- **HTML / JS:** `index.html#L39`, `src/shared/ui/overlays/preloader-controller.js#L73`, `src/core/storage/PerformanceStorage.js#L123,L131`, `src/modules/workspace/pages/DashboardPage.js` (archivo muerto).
- **SCSS (20 archivos):** `_eco-mode.scss` (15 usos), `_variables.scss` (4), `_preloader-splash.scss` (4), `_global.scss` (3), `_modals-shell.scss` (4), `_business-card.scss` (3), `_carousel.scss` (3), `_auth_forms.scss` (2), `_overlay-card.scss` (2), `_badges.scss` (3), `_workspace_widgets.scss` (2), `_command-center.scss` (1), `_rate-floating-calc.scss` (1), `_banner.scss` (1), `_animations.scss` (1), `_ui-modal-body-footer.scss` (1), `_tooltips.scss` (1), `_dock-items.scss` (1), `_workspace_grid.scss` (1).

#### C. Clases `.glass-*` y `backdrop-filter` (**56 archivos** en `src/`)
- **Concentración principal en SCSS:** `_panels-responsive.scss` (9), `_modals-shell.scss` (8), `_mixins.scss` (8), `_eco-mode.scss` (7), `_panels-base.scss` (7), `layout/_huds.scss` (7), `_global.scss` (6), `_skeletons.scss` (6), `_overlay-card.scss` (6), `_preloader-skeleton.scss` (4), `_dock-items.scss` (4), `_elements.scss` (4), `_workspace_widgets.scss` (4), `_auth_forms.scss` (4), `_auth_card.scss` (3), `_modals-tabs-misc.scss` (3), etc.
- **Templates JS que usan `.glass-panel` / `.glass-surface`:** `TopBar.js` (4), `SystemWidgets.js` (3), `breadcrumb-panels.js` (2), `BusinessHub.js` (2), `QuickActionsControl.js` (2), `module-placeholder-page.js` (2), `FloatingPanelManager.js`, `feedback-panel.js`, `LanguagePanel.js`, `NotificationsPanel.js`, `ProfilePanel.js`, `help-panel.js`, `advisor-panel.js`, `TelemetryComponent.js`, `SystemHealthMonitor.js`, `RecentActivity.js`.

---

## 4. Plan de Ejecución por Fases (Cero Errores, Sin Romper la UI)

> [!CAUTION]
> **Por qué NO se debe borrar `.glass-*` ni `core/engine/*` de golpe:**  
> `TopBar.js`, `FloatingPanelManager.js`, `BusinessHub.js` y todos los paneles del header buscan el selector `.glass-panel` en el DOM (`$('.app-header .glass-panel')`). Si borras esa clase de golpe sin puente de compatibilidad, **los paneles del header y los dropdowns dejan de abrirse**.

### Fase 0 — Punto de Salvado Local (Git)
- Confirmar `main` limpia y crear rama aislada `refactor/disable-bene-v5-base-css`.

### Fase 1 — Disable Total Seguro del Runtime BENE v5.*.*
- En `src/core/engine/engine.js` (o `graphics.js`): activar bandera `BENE_V5_DISABLED = true` para convertir `init()`, `scan()`, `calibrate()`, `applyTier()` y `destroy()` en **no-op seguros** (sin `FPSMonitor`, `ThermalGuard`, `MemoryGuard`, `ResizeObserver` ni mutaciones DOM), retornando un estado estático `{ id: 'L0', tier: 'solid', version: 'disabled' }`.
- Reubicar `HUDFeedbackManager.js` fuera de `src/core/engine/services/` hacia `src/shared/ui/services/HUDFeedbackManager.js` y eliminar su lectura de `.buca-thermal-throttle`.
- **Resultado:** `kernel.js`, `TopBar.js` y `tests/` siguen funcionando con **0 errores** y **0 consumo de CPU/GPU** del motor v5.

### Fase 2 — Puente CSS Base Sólido (Cero Cables Picados)
- En `src/shared/styles/neural/abstracts/_mixins.scss`, `_global.scss`, `_panels-base.scss`, `_solid-panels.scss`, `_modals-shell.scss`:
  1. Eliminar todo `backdrop-filter` / `-webkit-backdrop-filter` y efectos `blur` por defecto.
  2. Hacer que `.glass-panel`, `.glass-surface`, `.glass-card` hereden **CSS base sólido limpio** (`background: var(--surface-solid)`, `border: 1px solid var(--border-subtle)`, `box-shadow: var(--shadow-sm)`).
- **Resultado:** Toda la interfaz pasa instantáneamente a CSS base limpio sin tocar ni romper un solo selector JS en los 56 archivos.

### Fase 3 — Migración de Atributos v5 → v6 (`data-buca-perf` → `bne-perf`)
- Actualizar `index.html`, `preloader-controller.js`, `PerformanceStorage.js` y los 20 parciales SCSS (empezando por `_eco-mode.scss`) para usar exclusivamente `bne-perf` (v6) y eliminar `data-buca-perf` / `buca-thermal-throttle`.

### Fase 4 — Limpieza Profunda de Templates y Retiro de `core/engine/*` Legacy
- Renombrar progresivamente `.glass-panel` / `.glass-surface` en los templates JS hacia `.ui-panel` / `.ui-surface` (actualizando `FloatingPanelManager.js` y `TopBar.js` en el mismo commit).
- Migrar `PerformanceModal.js` a `ModalServiceV2` (`size: 'full'`) en `src/shared/ui/components/performance/` mostrando estado *"Motor BENE v5 Desactivado — Modo Base Sólido"* hasta que BENE v6 sea activado.
- Eliminar los archivos obsoletos de `src/core/engine/` (`monitors/`, `safety/`, `profiles/`, `CalibrationService.js`, `DOMEffectsApplier.js`, `PanicModeManager.js`, etc.) y desconectar `GraphicsEngine` de `kernel.js`.

### Fase 5 — Limpieza Final de Documentación y Validación
- Eliminar `docs/bene/5.3.0/` y `docs/bene/migration-inventory.md`.
- Actualizar `README.md`, `CHANGELOG.md` (`1.2.0-alpha`), `AGENTS.md`, `docs/README.md`, `docs/ui/components-catalog.md` y `docs/events/event-catalog.md`.
- Validar `npm run lint`, `npm run type-check`, `npm test` y `npm run build` en verde después de cada fase.

---

## 5. Cuadro de Consejos y Advertencias Finales

> [!TIP]
> **Consejo de Oro:** Ejecuta las **Fases 1 y 2** primero. Con solo esas dos fases ya tienes el motor BENE v5 100% desactivado y toda la UI corriendo en CSS base sólido sin riesgo de romper ningún panel ni test. Las **Fases 3, 4 y 5** se hacen después de forma limpia y verificable.

> [!WARNING]
> **Cuidado con `PerformanceStorage.js`:** Al desactivar `GraphicsEngine.init()`, `PerformanceStorage` aún lee `data-buca-perf` en líneas 123 y 131. Actualízalo en Fase 3 a `bne-perf` con valor por defecto `'L0'` para evitar lecturas nulas.
