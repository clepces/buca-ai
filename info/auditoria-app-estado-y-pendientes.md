# Auditoría General de la App: Estado Actual, Fallos y Pendientes

> **Consolidado:** Unifica todos los hallazgos vigentes de lógica, UI, UX, IxD, bugs, fugas y roadmap tras las correcciones recientes en `ModalServiceV2`, `TelemetryService`, `RateController`, `AdvisorPanel`, `ExportReportModal` y `ProfileModal`.

---

## 1. Estado General de Módulos Críticos

| Área | Estado Actual | Observaciones |
| :--- | :--- | :--- |
| **`ModalServiceV2` & `Nav`** | 🟢 Operativo | Soporta `nav-left/right/top`, `Ctrl+B`, atajos `1–9` (`enableNumericShortcuts`), carrusel vertical `↑↓`, drag/scroll horizontal sin barra nativa, y `AbortSignal`. |
| **`TelemetryService`** | 🟢 Operativo | Diseño **Nested Card over Tinted Footer Tray**, `segments` dinámicos (`BCV/USDT`), `sparkline` SVG con `Target` y tooltip, `splitBar`, animación `counter-animator.js` y `business.units`. |
| **`RateController` & `Finance`** | 🟢 Operativo | Modal `xl`, carrusel 3 tarjetas (`Anterior`, `Actual`, `Predictiva`), `EUR BCV` con historial real, sincronización BCV no bloqueante con `advisors:push`. |
| **`AdvisorPanel`** | 🟢 Operativo | Alto fijo (`.advisor-list--fixed`), agrupación de repetidos (`×N`), límite de 6 ítems y vista de detalle con descripción en tarjeta. |
| **`ProfileModal`** | 🟡 Parcial | `Actividad` (`$mount` en `<tbody>`), `Comercios` (`.select('*')`), `PIN` (2 col), `2FA` (2 col), `Contraseña` (2 col), `Dispositivos` (enrolar) listos; faltan funciones BD en `grayscale`. |

---

## 2. Bugs, Fugas y Deuda Técnica Detectada (Por Corregir)

1. **Límite de 300 líneas (`AGENTS.md`) excedido en:**
   * `src/modules/profile/components/profile-modal.js` (~375 líneas)
   * `src/modules/profile/logic/profile-worker-controller.js` (~376 líneas)
   * `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss` (~450 líneas)
2. **Modales `<dialog>` nativos fuera de `ModalServiceV2`:**
   * `profile-worker-controller.js` (L180, L264, L278) usa `<dialog>.showModal()` nativo en lugar de un panel inline o `ui-confirm-dialog.js`.
3. **Focus Trap con paneles flotantes fuera de `#app`:**
   * `src/shared/ui/services/modal/modal-focus-trap.js` solo aplica `inert` a `#app`; overlays hermanos en `document.body` (como `FloatingCalculator`) no quedan bloqueados al `Tab` cuando hay un modal abierto.
4. **Botones HTML `<button>` crudos sin `renderButton()` en `src/shared/ui/`:**
   * Presentes en `advisors-table-view.js`, `feedback-panel.js`, `help-panel.js`, `LanguagePanel.js`, `NotificationsPanel.js`, `ProfilePanel.js`, `topbar-template.js` y `DockableNavbar.js`.
5. **`shortLabel` faltante en `whatsNew` / `docs`:**
   * Revisar `GlobalDocsModal`, `CommandCenterModal` y `SupportCenterModal` para asegurar `shortLabel: 'Docs'` o `'Ayuda'` en sidebars estrechos.

---

## 3. Pendientes de Implementación (UI / Lógica / BD / IA)

### A. Telemetría Avanzada & Utilidades `ui-*.js`
* **Nuevas primitivas/templates pendientes:** `ui-badge.js`, `ui-stat-pill.js`, `ui-list-row.js`, `ui-confirm-dialog.js`.
* **Nuevas capacidades en `TelemetryService`:**
  * Gráfica de columnas en pista (`viz: 'barTrack'`, estilo `Failed Syncs` / `Cash Runway`).
  * Selector contextual `...` por tarjeta (`DrilldownMenu` para cambiar rango `7d / 14d / 30d` y comparativa).
  * Publicar métricas reales desde **POS**, **Inventario** y **Salud de APIs**.
* **UI Polish en Telemetría:** Badge de frescura en vivo en el footer tray, skeleton loading inicial y ajuste fino en modo oscuro.

### B. Modal de Perfil (Bloques `disabled` + `grayscale` por conectar a Supabase)
* **Seguridad → PIN Operativo:** Rotación programada (`30/60/90` días), último uso operativo, política de bloqueo tras 3 fallos, aprobación dual en montos altos, OTP operativo de 10 min y **Guardia Inteligente IA**.
* **Seguridad → 2FA / Contraseña / Respaldo:** Passkeys (WebAuthn), códigos de respaldo descargables, historial de claves, correo secundario verificado, alertas de nuevo inicio y **Bloqueo de Emergencia**.
* **Sesiones y Equipos:** Tabla `user_sessions` multi-equipo en Supabase y registro de `Accesos Intentados / Denegados` desde `activity_log` con IP enmascarada.
* **Preferencias:** `Inicio y Flujo de Trabajo` (vista inicial al entrar), `Accesibilidad y Movimiento Reducido` y `Limpiar caché local`.

### C. Módulos ERP en Roadmap (`Workspace` & `Business`)
* Vistas operativas para `Punto de Venta (POS)`, `Clientes & CRM`, `Facturación Fiscal SENIAT` y `Trazabilidad por Lotes`.
* Asistente IA en `CommandCenter` (diagnóstico automático, sugerencia de permisos y respaldo snapshot cifrado).

### D. Migración Legacy BENE v6
* Completar transición `data-buca-perf` → `bne-perf` / `data-bne-*` en `_mixins.scss`, `_eco-mode.scss`, `_panels-*.scss`, `core/state/ui.js` y `PerformanceStorage.js` al cerrar ventana v5.9.9.
* Limpiar `_dropdowns.scss`, `_modals.scss` legacy y `modal-legacy-bridge.js` cuando no queden consumidores v1.
