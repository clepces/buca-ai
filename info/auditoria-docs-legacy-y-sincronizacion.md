# Auditoría de Documentación (`docs/`): Legacy, Sincronización y Pendientes

> **Propósito:** Mantener sincronizada la carpeta `docs/` con el estado real del código en `src/`, identificando qué documentación está al día, qué ya fue corregido/eliminado en código y qué documentos siguen desactualizados.

---

## 1. Documentos Desactualizados o con Referencias Legacy en `docs/`

| Documento en `docs/` | Qué dice (Desactualizado / Legacy) | Estado Real en `src/` | Acción Pendiente en `docs/` |
| :--- | :--- | :--- | :--- |
| `docs/ui/components-catalog.md` | Referencia `v1.1.8-alpha`, rutas viejas (`src/shared/components/`, `src/shared/layout/`, `ModalService.js`), `#modal-base`, `AppHeader.js`, `WorkspaceNavRibbon.js`, `Dock.js`. | Todo migró a `src/shared/ui/` (`ModalServiceV2`, `#ui-modal-root`, `TopBar.js`, `ribbon-template.js`, `DockableNavbar.js`). | **Reescribir** catálogo con rutas reales v1.2+ y templates `ui-*`. |
| `docs/ui/modal-service-v2.md` | Lista `ModalService.js` (v1) como activo "a retirar"; aún no documenta `modal-nav-scroll.js`, `modal-nav-avatar.js`, `Ctrl+B`, carrusel vertical `↑↓`, atajos `1–9` (`enableNumericShortcuts`) ni `ModalNavController` unificado. | `ModalService.js` v1 ya no existe; `ModalServiceV2` + `modal-nav-scroll.js` + `modal-nav-avatar.js` están activos en producción. | **Actualizar** inventario de archivos, atajos globales y modos de `Nav`. |
| `docs/services/telemetry-service.md` | Lista `TelemetryComponent.js` y `rate-overview-tab.js` como legacy/duplicado a migrar; no documenta `ui-telemetry-sparkline.js`, `segments`, `splitBar`, `projectionStartIdx`, `defaultIdx`, `Nested Card` ni `counter-animator.js`. | `TelemetryComponent.js` fue reemplazado; `TelemetryService` ya opera en `Workspace`, `RateController` y `BusinessHub` (`business.units`). | **Sincronizar** sección 1 (eliminar tabla de migración ya completada) y documentar nuevas primitivas visuales. |
| `docs/bene/attribute-migration.md` | Define transición dual `data-buca-perf` + `bene-perf` hasta EOL `v5.9.9` y reescritura `v6.0.0`. | En `src/` aún convive `data-buca-perf` en `_mixins.scss`, `_eco-mode.scss`, `_panels-*.scss`, `ui.js` y `PerformanceStorage.js`. | Mantener guía vigente hasta ejecutar limpieza final `v6.0.0`. |
| `docs/architecture/audit-auth-business-rates.md` | Registra hallazgos previos de Auth, Business y Tasas. | Varias correcciones ya aplicadas (`RateController` XL, `FinanceModule` sync no bloqueante, `Comercios` `.select('*')`). | Marcar ítems ya resueltos como completados. |

---

## 2. Qué Legacy ya fue Eliminado o Corregido en Código (Sincronizado)

* **`ModalService.js` (v1):** Eliminado de `src/shared/ui/services/` (solo queda `modal-legacy-bridge.js` para opciones legacy).
* **`TelemetryComponent.js` (hardcoded):** Reemplazado por `TelemetryService` + `ui-telemetry-card.js` + `ui-telemetry-sparkline.js`.
* **Atributos `style` inline en `ui-telemetry-card.js` y `advisor-panel-view.js`:** Eliminados y migrados a SCSS (`data-pct` y `.advisor-list--fixed`).
* **Texto legacy `Fijación Oficial SENIAT` en EUR BCV y `public.finance_rates` en footer:** Corregidos a lenguaje de usuario (`Banco Central de Venezuela`, `Tasas guardadas y sincronizadas`).
* **Bug `$mount` en `<tbody>` (`src/shared/utils/dom.js`):** Corregido con `range.selectNodeContents(el)`.

---

## 3. Plan de Sincronización de `docs/`

1. Actualizar `docs/ui/components-catalog.md` eliminando referencias a `ModalService` v1 y rutas antiguas de `src/shared/`.
2. Actualizar `docs/ui/modal-service-v2.md` con `modal-nav-scroll.js`, `modal-nav-avatar.js`, `Ctrl+B` y `enableNumericShortcuts`.
3. Actualizar `docs/services/telemetry-service.md` con `ui-telemetry-sparkline.js`, `splitBar`, `segments`, `Nested Card` y `counter-animator.js`.
4. Archivar o marcar como completadas las auditorías históricas dentro de `docs/architecture/` cuando se cierre el hito actual.
