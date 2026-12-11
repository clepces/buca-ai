# Auditoría Integral UI, UX, IXD & Arquitectura — Header, Workspace, TelemetryService y ModalServiceV2

- **Fecha:** 2026-12-10
- **Rama base auditada:** `main` (`1b8e0cb`)
- **Alcance:** Header Stack (`1016 × 648` y breakpoints), Módulo `workspace/`, Diseño de `TelemetryService`, `ModalServiceV2` y alineación con `refactor-perfil-modal-v2.md`.

---

## 1. Auditoría del Header Stack (`1016 × 648` y Responsividad)

### 1.1 Problema Crítico Detectado (`1016 × 648` — Corte en el borde derecho)
En la captura de `1016 × 648`, el botón del avatar de usuario (`SA`) y el borde derecho de `.header-right` quedan **cortados fuera del viewport**.

- **Causa raíz exacta en código:**
  1. `src/shared/styles/neural/layout/header/_topbar_core.scss#L71`:
     `.header-left-identity` tiene `flex-shrink: 0;` explícito. Aunque tiene `min-width: 0`, `flex-shrink: 0` impide que la zona izquierda ceda espacio cuando la suma de `[Logo] + [Workspace PROPIETARIO ↨] + [El Rey de las Chaquetas C.A ↨]` + `.header-right` supera los `1016px`.
  2. `src/shared/styles/neural/layout/header/_topbar_brand.scss#L127`:
     `.header-crumb-selector` tiene `max-width: min(290px, 36vw)`. En `1016px`, `36vw = 365px`, por lo que el selector de negocio + badge `PAUSADA` + chevron ocupa ~`290px`, sumado a `Workspace PROPIETARIO` (~`200px`) y el logo (~`44px`) = **~550px** solo a la izquierda.
  3. `src/shared/ui/layouts/components/topbar-template.js#L73-L115`:
     `.header-right` contiene `Feedback` (con texto desde `sm` = `576px`), `Buscar...` (texto desde `md` = `768px`), `Ctrl K` (desde `lg` = `992px`), 4 botones circulares (`?`, `💡`, `>_`, `✨`) y el Avatar `SA` = **~500px**. Total: `550 + 500 + padding (48px) ≈ 1098px > 1016px`.

> **Cuadro de Diálogo — Header `1016 × 648`**
> - **Nota / Apuntes:** El problema aparece justo entre `768px` (`md`) y `1140px`, porque `Feedback` ya muestra texto desde `576px` y `Buscar...` + `Ctrl K` se muestran desde `768px`/`992px`, mientras los dos selectores breadcrumb están completos.
> - **Sugerencia / Idea:** Aplicar contracción progresiva por prioridades (el Avatar `SA` y el selector de negocio nunca deben cortarse; los textos secundarios `Feedback` y `<kbd>Ctrl K</kbd>` deben colapsar antes).
> - **Correcciones propuestas (CSS + Template):**
>   1. En `_topbar_core.scss`: cambiar `.header-left-identity` de `flex-shrink: 0` a `flex: 1 1 auto; min-width: 0; overflow: hidden;` y poner `flex-shrink: 0` en `.header-right` para blindar que el avatar `SA` jamás salga de pantalla.
>   2. En `_topbar_brand.scss`: permitir que `.header-crumb-selector` se encoja (`min-width: 0; flex-shrink: 1;`) y reducir `--label` en rango `768px–1180px` (`max-width: clamp(90px, 14vw, 165px)`).
>   3. En `topbar-template.js`: mostrar texto `"Feedback"` y `<kbd>Ctrl K</kbd>` solo desde `xl` (`d-none d-xl-inline`) en lugar de `sm`/`lg`, dejando íconos limpios en `768px–1199px`.
>   4. En móvil (`< 768px`): actualmente `.header-breadcrumb-ctx` tiene `d-none d-md-flex`, ocultando por completo el selector de Workspace y Negocio en móviles. Se sugiere exponer un selector compacto de negocio o acceso rápido dentro del `ProfilePanel` / drawer móvil.

---

## 2. Auditoría del Módulo `workspace/` (Limpieza de Código Muerto y Desacoplamiento)

### 2.1 Inventario de Código Muerto y Mal Ubicado

| Archivo | Estado Actual | Diagnóstico | Acción Recomendada |
| :--- | :--- | :--- | :--- |
| `src/modules/workspace/pages/DashboardPage.js` | **0 referencias** en todo `src/` | Página legacy abandonada. | **Eliminar.** |
| `src/modules/workspace/logic/FinanceManager.js` | **0 referencias** en todo `src/` | Lógica financiera antigua reemplazada por `src/modules/finance/`. | **Eliminar.** |
| `src/modules/workspace/components/PerformanceModal.js` + `PerformanceD3Dashboard.js` + `components/performance/*` + `templates/_performance.js` | Acoplado a `ModalService` v1 dentro de `workspace/` | El motor gráfico BENE es global del sistema, no exclusivo del Workspace. | **Migrar** a `ModalServiceV2` (`size: 'full'`) y mover a `src/shared/ui/components/performance/`. |
| `src/modules/workspace/components/TelemetryComponent.js` | Datos mock hardcoded (`Bs. 889,58`), colores hex hardcoded (`#2563eb`), usa `ModalService` v1 | No refleja tasas reales ni permite reutilización en otros módulos. | **Reemplazar** por consumidor del nuevo `TelemetryService`. |
| `src/modules/workspace/pages/WorkspacePage.js#L98` | `destroy()` solo destruye `BusinessHub` | Faltan `destroy()` de `BannerComponent`, `WorkspaceNavRibbon` y futuros widgets con listeners. | **Completar teardown** en `WorkspacePage.destroy()` para 0 fugas de memoria. |

> **Cuadro de Diálogo — Limpieza `workspace/`**
> - **Nota / Apuntes:** Mantener `DashboardPage.js` y `FinanceManager.js` confunde a futuros desarrolladores y agentes sobre dónde vive la lógica real.
> - **Sugerencia / Idea:** Al limpiar `workspace/`, dejar este módulo enfocado exclusivamente en la **orquestación de la vista principal** (`WorkspacePage`, `BannerComponent`, `WorkspaceNavRibbon`, `QuickActionsControl`, `RecentActivity`), mientras que los motores globales (`PerformanceModal` y `TelemetryService`) viven en `shared/` y `core/`.

---

## 3. Auditoría de `TelemetryService` (Diseño Hueco, Multi-Superficie y Optimización)

La especificación completa de arquitectura, contrato de datos, visibilidad por negocio/usuario y diseño responsivo `@container` quedó documentada en [telemetry-service.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/services/telemetry-service.md).

### 3.1 Cómo se conecta con el Gestor de Tasas (`rate-overview-tab.js`) y Workspace
- **Problema actual:** `TelemetryComponent.js` (Workspace) muestra tasas ficticias (`Bs. 889,58`) con carrusel de 3 variantes, mientras `rate-overview-tab.js` (Gestor de Tasas) renderiza manualmente 3 tarjetas similares (`USD BCV`, `EUR BCV`, `USDT Binance P2P`) con datos reales (`Bs. 938,40`) y botón `Usar USD BCV`. Son **dos implementaciones HTML/CSS separadas** para el mismo concepto visual.
- **Solución óptima:**
  1. `forex-manager` (o `FinanceModule`) publica sus 3 métricas reales (`forex.usd_bcv`, `forex.eur_bcv`, `forex.usdt_p2p`) hacia `TelemetryService`.
  2. `WorkspacePage` renderiza el **Strip de Telemetría** (`density: 'strip'`, mostrando variantes BCV / Histórico / Brecha con flechas `< >` + métricas de `pos` o `business`).
  3. `rate-overview-tab.js` invoca el mismo renderer (`TelemetryService.renderSlot({ containerId, ids: ['forex.usd_bcv', 'forex.eur_bcv', 'forex.usdt_p2p'], density: 'compact-grid', showActions: true })`) sin duplicar HTML ni CSS.

### 3.2 ¿Cuándo mejora el consumo de la app y qué estado mejora en el código?
1. **Reducción de peticiones externas y Supabase:** Al centralizar la publicación en `TelemetryService` sobre el caché `IndexedDB` + TTL de `forex-manager`, abrir Workspace y luego abrir el Gestor de Tasas **no repite consultas de red**.
2. **Menos memoria y cero fugas DOM:** Se reemplazan listeners aislados por un único listener delegado con `AbortSignal` por contenedor, limpiado en `destroy()` / `onEnter({ signal })`.
3. **Menos reflows (60 FPS):** Al ciclar una tarjeta (`< >`), solo se actualiza el nodo de esa tarjeta (`[data-telemetry-id="..."]`), no toda la grilla.
4. **Cero impacto en Supabase Free Tier (`$0.00 Cost Guard`):** La personalización de qué tarjetas mostrar/ocultar por negocio o usuario se guarda en `LocalDriver` (`IndexedDB`), sin tablas ni escrituras remotas.

---

## 4. Auditoría de `ModalServiceV2` y `refactor-perfil-modal-v2.md`

La documentación técnica oficial de `ModalServiceV2` quedó creada en [modal-service-v2.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/ui/modal-service-v2.md), alineada con [refactor-perfil-modal-v2.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/info/refactor-perfil-modal-v2.md):
- **Estado actual:** `ModalServiceV2` ya soporta 14+ modales productivos, pero aún conviven 7 consumidores legacy de `ModalService.js` (v1) y faltan las extensiones opt-in (`body.navAvatar` fuera de `.ui-modal__nav-header`, `ui-section-card.js`, `ui-subtabs.js`, `ui-keyvalue-meta.js`).
- **Recomendación de orden de ejecución:**
  1. **Fase 1 (Quick Win inmediato):** Corregir el corte del Header a `1016 × 648` (`_topbar_core.scss`, `_topbar_brand.scss`, `topbar-template.js`).
  2. **Fase 2 (Limpieza):** Eliminar `DashboardPage.js`, `FinanceManager.js` y completar `WorkspacePage.destroy()`.
  3. **Fase 3 (`ModalServiceV2` + `TelemetryService`):** Implementar plantillas base limpias (`ui-section-card`, `ui-telemetry-card`), `TelemetryService` y luego ejecutar las fases de [refactor-perfil-modal-v2.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/info/refactor-perfil-modal-v2.md).
