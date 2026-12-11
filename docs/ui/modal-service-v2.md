# ModalService v2.*.* (`src/shared/ui/services/modal/`)

> **Estado:** Activo en producción (14+ consumidores) con evolución planificada `v2.0 -> v2.2`  
> **Principios:** Clean Core Vanilla JS ES6+, máx. 300 líneas/archivo, montaje seguro vía `$mount()`, limpieza determinística vía `AbortSignal`, base CSS sólida sin `glass`/`backdrop-filter` legacy.

---

## 1. Arquitectura y Grafo de Componentes

```mermaid
flowchart TD
    Caller["Módulo Consumidor\n(Profile, Business, RateController, etc.)"] -->|"showModal(options)"| V2["ModalServiceV2\n(modal-service-v2.js)"]
    V2 -->|"normaliza opciones v1/v2"| Bridge["normalizeModalOptions\n(modal-legacy-bridge.js)"]
    V2 -->|"hidrata slots & alerts"| Renderer["ModalRenderer\n(modal-renderer.js)"]
    V2 -->|"vistas, nav & carousel"| Nav["ModalNavController\n(modal-nav-controller.js)"]
    Nav -->|"tarjetas laterales"| Carousel["ModalNavCarousel\n(modal-nav-carousel.js)"]
    V2 -->|"Tab / Shift+Tab / Esc"| Trap["ModalFocusTrap\n(modal-focus-trap.js)"]
    V2 -->|"aborta listeners al cerrar"| Signal["AbortController.signal"]
```

### Inventario de Archivos Actuales

| Archivo | Rol | Límite / Estado |
| :--- | :--- | :--- |
| `src/shared/ui/services/modal/modal-service-v2.js` | Orquestador (`ModalServiceV2`), ciclo de vida, eventos globales y tamaños | 293 líneas (al límite de 300; **no engordar**) |
| `src/shared/ui/services/modal/modal-renderer.js` | Montaje atómico (`$mount`), skeleton de carga y `notifyHeader` | Activo |
| `src/shared/ui/services/modal/modal-nav-controller.js` | Control de `nav-left`, `nav-right`, `nav-top`, `preserveState` y `onEnter({ signal })` | Activo |
| `src/shared/ui/services/modal/modal-nav-carousel.js` | Tarjetas promocionales/guía en el sidebar del modal | Activo |
| `src/shared/ui/services/modal/modal-focus-trap.js` | Aislamiento de foco WCAG | Activo |
| `src/shared/ui/services/modal/modal-legacy-bridge.js` | Adaptador de opciones v1 -> v2 (**a retirar**) | Legacy Bridge |
| `src/shared/ui/services/ModalService.js` | Wrapper v1 (**a retirar**) | Legacy |
| `src/shared/styles/neural/components/ui-modal/` | Estilos `_ui-modal-shell.scss`, `_ui-modal-body-footer.scss` y parciales | Activo |

---

## 2. API Pública Verificada (`ModalServiceV2`)

```js
import modalServiceV2 from '@/shared/ui/services/modal/modal-service-v2.js';
```

| Método | Firma | Descripción |
| :--- | :--- | :--- |
| `init` | `init({ registerBusHandlers = true } = {})` | Registra listeners globales (`ui:close_modal`, `ui:open_modal`, `router:navigate`, `auth:logout`, `Escape`, backdrop). Idempotente. |
| `showModal` | `showModal(rawOptions = {})` | Cierra/limpia instancia previa (`_teardownInstance('replace')`), normaliza opciones y monta el modal. |
| `hideModal` | `hideModal(reason = 'programmatic')` | Ejecuta `onBeforeClose` si aplica, aborta `signal`, limpia `ResizeObserver` y oculta el modal. |
| `setSize` | `setSize(size)` | Cambia tamaño dinámico: `'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'`. |
| `setLoading` | `setLoading(flag)` | Alterna el skeleton de carga en `body.skeleton`. |
| `notifyHeader` | `notifyHeader(type, message, durationMs)` | Muestra alerta temporal en `header.center` (`'info' | 'success' | 'warning' | 'error'`). |
| `isOpen` | `isOpen(modalId = null)` | Indica si hay un modal abierto (o uno específico por `id`). |
| `isShortcutLocked` | `isShortcutLocked()` | Indica si un modal bloquea atajos globales. |
| `destroy` | `destroy()` | Libera todos los listeners globales y limpia instancias activas. |

### Ciclo de Vida de una Vista (`AbortSignal`)

```mermaid
sequenceDiagram
    participant C as Consumidor
    participant M as ModalServiceV2
    participant N as ModalNavController
    C->>M: showModal({ body: { views: [...] } })
    M->>M: _teardownInstance('replace') -> abort() previo
    M->>M: Crea nuevo AbortController (signal)
    M->>N: Renderiza vista inicial
    N->>C: onEnter({ signal, setView, notifyHeader })
    Note over C: Registra $on(el, 'click', fn, { signal })
    C->>N: Usuario cambia de pestaña
    N->>N: Aborta signal de la vista saliente (o preserva si preserveState: true)
    N->>C: onEnter({ signal: newSignal }) en nueva vista
    C->>M: hideModal() / Escape / router:navigate
    M->>M: _modalAbort.abort() -> 0 listeners huérfanos
```

---

## 3. Nomenclatura y Evolución `ModalService v2.*.*` (SemVer)

| Versión | Tipo | Cambios Planificados y Alcance | Estado |
| :--- | :---: | :--- | :---: |
| **`v2.0.x`** | Base actual | Shell `.ui-modal`, tamaños `xs..full`, `nav-left/right/top`, `preserveState`, `notifyHeader`, `AbortSignal`, puente v1. | ✅ Producción |
| **`v2.1.x`** | `MINOR` (Opt-in) | **Extensiones de Perfil y Modales Avanzados** (de `info/refactor-perfil-modal-v2.md`):<br>• `body.navAvatar`: avatar adaptable fuera de `.ui-modal__nav-header` (40px expandido / 32px colapsado / 26px navbar móvil) con fallback de iniciales vía `error` + `{ signal }`.<br>• `body.navWidth`: ancho configurable del sidebar.<br>• `header.center` enriquecido: indicadores interactivos (completitud %, nivel AAL2, sync).<br>• Plantillas limpias hermanas en `src/shared/ui/templates/`: `ui-section-card.js`, `ui-subtabs.js`, `ui-keyvalue-meta.js`, `modal-empty-state.js`. | ⏳ Planificado |
| **`v2.2.x`** | `MINOR` / Retiro Legacy | **Eliminación de deuda técnica v1:**<br>• Migración de los 7 consumidores legacy de `ModalService.js` (v1) a `ModalServiceV2`.<br>• Eliminación física de `ModalService.js` y `modal-legacy-bridge.js`.<br>• Integración nativa con `TelemetryService` para modales con métricas en vivo (ej. `RateController`, `PerformanceModal`). | ⏳ Pendiente |

---

## 4. Código Legacy vs Código Nuevo (Inventario de Migración)

### 4.1 Consumidores Legacy (`ModalService.js` v1 — Pendientes de Migrar)
Detectados actualmente importando `src/shared/ui/services/ModalService.js`:
1. `src/modules/profile/components/MFAEnrollmentModal.js` → **Migrar** a sub-pestaña de Seguridad 2FA dentro de `profile-modal.js` (`v2.1`).
2. `src/modules/workspace/components/PerformanceModal.js` → **Migrar** a `ModalServiceV2` (`size: 'full'`) y **mover** de `workspace/` a `src/shared/ui/components/performance/`.
3. `src/modules/workspace/components/TelemetryComponent.js` → **Eliminar/Reemplazar** por `TelemetryService` (`v1.0`) + `ModalServiceV2` para vista de detalle.
4. `src/modules/sandbox/SandboxController.js` → **Migrar** llamadas de prueba a `ModalServiceV2`.
5. `src/modules/auth/index.js` → **Desacoplar** (Auth usará páginas sin modal).
6. `src/core/kernel.js` → **Actualizar** referencia de bootstrap/teardown a `ModalServiceV2`.
7. `src/shared/ui/services/shared-actions.js` → **Actualizar** acciones globales a `ModalServiceV2`.

### 4.2 Consumidores Nativos Activos (`ModalServiceV2` — 14 archivos)
`profile-modal.js`, `business-wizard-modal.js`, `command-center-modal.js`, `RateController.js`, `export-report-modal.js`, `advisors-modal.js`, `ai-copilot-modal.js`, `audit-terminal-modal.js`, `global-docs-modal.js`, `feature-previews-modal.js`, `command-palette-modal.js`, `support-center-modal.js`, `KeyboardShortcuts.js`, `ModalService.js` (bridge).

---

## 5. Ideas, Consejos, Correcciones y Advertencias

> [!WARNING]
> **Advertencia de Límite de Líneas (`300` máx.):** `modal-service-v2.js` ya tiene **293 líneas**. No agregues lógica de `navAvatar` o `TelemetryService` dentro de `modal-service-v2.js`. Coloca `navAvatar` en `modal-nav-controller.js` (o un helper `modal-nav-avatar.js`) y mantén `modal-service-v2.js` debajo de 300 líneas.

> [!CAUTION]
> **Corrección a idea previa (Avatar dentro de `navHeaderHtml`):** En `_ui-modal-body-footer.scss`, cuando `data-nav-collapsed="true"` o `@container (max-width: 680px)` se activa, `.ui-modal__nav-header` recibe `display: none`. **Nunca** metas el avatar en `navHeaderHtml`; debe montarse como `.ui-modal__nav-avatar` independiente.

> [!IMPORTANT]
> **Regla Cero Regresiones:** Toda extensión (`navAvatar`, `navWidth`, `header.center` enriquecido) debe ser **100% opt-in** (si no se pasa en `options`, el DOM de los 14 modales existentes no cambia en absoluto).

- **Consejo de IXD:** Usa `KeyboardShortcuts.bindScope(ctx.modalEl, ..., { signal })` para atajos propios del modal (`Ctrl+S`, `Ctrl+1..8`) en lugar de listeners globales en `document`, evitando colisiones con `TopBar` (`Ctrl+K`, `Ctrl+B`).
- **Sugerencia CSS:** Cualquier plantilla nueva (`ui-section-card.js`, `ui-subtabs.js`) debe usar únicamente `--surface-solid`, `--border-subtle` y tokens neutros; prohibido usar `glass-*` o `backdrop-filter` hardcoded.
