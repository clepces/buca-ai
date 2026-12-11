# TelemetryService v1.0.0 — Arquitectura Universal de Telemetría Adaptativa

> **Estado:** Especificación Arquitectónica + Auditoría Completa de Código Legacy vs Nuevo  
> **Ubicación objetivo:** `src/core/services/telemetry-service.js` + `src/shared/ui/templates/ui-telemetry-card.js` + `src/shared/styles/neural/components/_telemetry-cards.scss`  
> **Principio Rector:** **Lógica Hueca (Provider–Consumer)** — `TelemetryService` no conoce módulos ni hardcodea métricas; solo recibe datos normalizados, aplica reglas de visibilidad contextual y los renderiza de forma adaptativa según el contenedor.

---

## 1. Auditoría Completa: ¿Quién usa Telemetría o Datos Hardcoded Hoy?

Se escaneó todo `src/` para distinguir **código legacy/duplicado a limpiar** vs **fuentes reales a conectar**:

| Archivo | Qué hace hoy | Clasificación | Acción en Refactor `v1.0` |
| :--- | :--- | :---: | :--- |
| `src/modules/workspace/components/TelemetryComponent.js` | 4 métricas **100% hardcoded** (`Bs. 889,58`, `Bs. 968,45`, `Bs. 1.025,50`, `Bs. 42.500`), colores hex hardcoded (`#2563eb`), `glass-surface`, usa `ModalService` v1 y no tiene `destroy()`. | 🔴 **LEGACY (Eliminar)** | Reemplazar por slot de `TelemetryService` en `WorkspacePage.js`. |
| `src/modules/workspace/styles/_telemetry.scss` | Estilos exclusivos para el strip antiguo de Workspace. | 🔴 **LEGACY (Migrar/Eliminar)** | Sustituir por parcial compartido `_telemetry-cards.scss` con `@container`. |
| `src/modules/finance/components/rate-modal/rate-overview-tab.js` | Renderiza manualmente 3 tarjetas (`USD BCV`, `EUR BCV`, `USDT Binance P2P`) con datos reales (`Bs. 938,40`) y botones `Usar USD BCV`. | 🟡 **DUPLICADO (Adaptar)** | Consumir `TelemetryService.renderSlot(...)` en modo `compact-grid` con acciones, eliminando HTML repetido. |
| `src/modules/finance/components/rate-modal/rate-config-tab.js` (`L91-L115`) | Ya posee un toggle `workspaceAnchored` (*"Telemetría en Workspace"*), pero desconectado del strip mock actual. | 🟢 **CONECTABLE** | Conectar directamente a `TelemetryService.setScopeVisibility('workspace-strip', ...)` vía `LocalDriver`. |
| `src/modules/business/components/command-center/command-center-extra-views.js` (`L102-L129`) | Lee tasa BCV manualmente con `readLiveRateTelemetry()` para salud multi-tenant. | 🟢 **CONECTABLE** | Leer snapshot vivo desde `TelemetryService.getMetric('forex.usd_bcv')` (sin parsear storage a mano). |
| `src/core/services/forex/forex-manager.js` | Fuente real de tasas BCV (`USD`, `EUR`) y `Binance P2P` con caché `IndexedDB` + TTL. | 🟢 **PROVEEDOR CORE** | Publicar métricas normalizadas hacia `TelemetryService` al inicializar o actualizar tasas. |
| `src/core/engine/graphics.js` (`#initTelemetrySync`) & `kernel.js` (`startTelemetry`) | Telemetría interna de FPS/GPU del motor gráfico BENE. | 🔵 **NO TOCAR (Sistema)** | Mantener separado: es telemetría técnica del hardware/engine, no KPIs de negocio. |
| `src/modules/workspace/pages/DashboardPage.js` & `logic/FinanceManager.js` | **0 referencias** en todo `src/`. | 🔴 **CÓDIGO MUERTO** | Eliminar físicamente durante la limpieza de `workspace/`. |

---

## 2. Arquitectura y Flujo de Datos (Grafos)

### 2.1 Patrón Provider–Consumer (Lógica Hueca)

```mermaid
flowchart LR
    subgraph Providers["Proveedores (Publican Datos)"]
        FM["forex-manager.js\n(USD BCV, EUR BCV, USDT P2P)"]
        POS["Módulo POS / Ventas\n(Facturación, Ticket Promedio)"]
        BIZ["BusinessService\n(Unidades Activas, Staff)"]
    end

    subgraph Core["TelemetryService v1.0 (Core Hueco)"]
        REG["Registro en Memoria\nMap<metricId, Metric>"]
        VIS["Filtro Contextual\n(business_id, user_id, surface)"]
        CACHE["Preferencias Locales\nLocalDriver (IndexedDB - $0.00)"]
        BUS["eventBus\ntelemetry:updated"]
    end

    subgraph Consumers["Superficies UI (Misma Plantilla Adaptativa)"]
        WS["WorkspacePage\n(density: 'strip')"]
        RM["RateController / rate-overview-tab\n(density: 'compact-grid' + acciones)"]
        CC["Command Center\n(density: 'inline-rail')"]
    end

    FM -->|"publish('forex.*')"| REG
    POS -->|"publish('pos.*')"| REG
    BIZ -->|"publish('business.*')"| REG
    REG --> VIS
    CACHE --> VIS
    VIS --> WS
    VIS --> RM
    VIS --> CC
    REG --> BUS
```

### 2.2 Ciclo de Renderizado Adaptativo y Delegación Segura

```mermaid
sequenceDiagram
    participant V as Vista / Modal
    participant TS as TelemetryService
    participant T as ui-telemetry-card.js
    participant DOM as Contenedor (@container)

    V->>TS: mountSlot({ container, surface, domain, ids, density, signal })
    TS->>TS: Filtra métricas por surface + business_id + preferencias LocalDriver
    TS->>T: Renderiza tarjetas según variants.length y density
    T->>DOM: $mount(container, html)
    TS->>DOM: $on(container, 'click', handler, { signal })
    Note over DOM: Click en < o > (ciclar variante)
    DOM->>TS: cycleVariant(metricId, dir)
    TS->>DOM: Actualiza SOLO [data-telemetry-id="..."] (sin re-render global)
    Note over DOM: Click en acción (ej. "Usar USD BCV")
    DOM->>TS: eventBus.emit(action.event, action.payload)
```

---

## 3. Contrato de Datos (`TelemetryMetric`)

```js
/**
 * @typedef {Object} TelemetryVariant
 * @property {string} label - Etiqueta superior (ej. 'Tasa Oficial BCV', 'Promedio 7D')
 * @property {string} value - Valor formateado (ej. 'Bs. 938,40')
 * @property {'up'|'down'|'stable'} [trend='stable']
 * @property {string} [trendText] - Texto de badge (ej. '+0.12%', 'Brecha +17.5%')
 * @property {string} [sub] - Subtítulo contextual (ej. 'DOLARAPI.COM · 1:00 PM')
 *
 * @typedef {Object} TelemetryAction
 * @property {string} label - Ej. 'Usar USD BCV' o 'Ajustar Tasa'
 * @property {string} event - Evento eventBus a emitir (ej. 'finance:anchor_usd')
 * @property {string} [icon] - Ej. 'bi-pin-angle'
 * @property {Object} [payload]
 *
 * @typedef {Object} TelemetryMetric
 * @property {string} id - Único (ej. 'forex.usd_bcv')
 * @property {string} domain - 'finance' | 'pos' | 'business' | 'system'
 * @property {string} title - Título corto
 * @property {string} [icon] - Clase bi-*
 * @property {string} [badgeText] - Badge de cabecera (ej. 'DOLARAPI.COM')
 * @property {'primary'|'success'|'warning'|'danger'|'neutral'} [badgeTone='neutral']
 * @property {TelemetryVariant[]} variants - >= 1 variante (si === 1, oculta flechas < >)
 * @property {number} [activeIdx=0]
 * @property {TelemetryAction} [action] - Botón/enlace de acción opcional
 * @property {{ surfaces?: string[], roles?: string[], businessIds?: string[] }} [scope]
 */
```

---

## 4. Responsividad Real y Adaptación por Contenedor (`@container`)

Para que **una sola tarjeta** funcione en Workspace (`1440px`, `1016 × 648`, móvil `375px`) y dentro de Modales (`rate-overview-tab.js`):

1. **Usar CSS Container Queries (`container-type: inline-size`)** en el wrapper `.ui-telemetry-slot` en lugar de depender solo de `@media (viewport)`:
   - Si el slot mide `> 980px` (Workspace Desktop): **4 columnas** (`repeat(auto-fit, minmax(230px, 1fr))`).
   - Si el slot mide `560px – 979px` (Workspace `1016 × 648` con sidebar o Modal XL): **2–3 columnas** equilibradas sin desbordes.
   - Si el slot mide `< 560px` (Móvil o Modal SM/MD): en modo `strip` usa **carrusel horizontal con `scroll-snap-type: x mandatory`** (evita 4 tarjetas apiladas ocupando toda la pantalla); en modo `compact-grid` apila a **1 columna** limpia.
2. **Densidad adaptativa automática (`data-density="strip | compact-grid | inline-rail"`):**
   - `strip`: muestra cabecera, badge, caja interna con `< >` (solo si `variants.length > 1`), puntos y enlace de acción.
   - `compact-grid` (Modales como Gestor de Tasas): reduce padding, oculta adornos redundantes, prioriza valor en `font-monospace` + botón píldora (`Usar USD BCV`).
3. **Regla `BNE-RULE-001`:** Cero hex hardcoded (`#2563eb`). Usar `--surface-solid`, `--border-subtle`, `--buca-blue`, `--text-main`, y si BENE v6 activa transparencias, incluir fallback sólido bajo `[bne-perf="L0"]`.

---

## 5. Ideas, Consejos, Correcciones a Ideas Previas y Advertencias

> [!WARNING]
> **Corrección importante a la idea de "guardar visibilidad por negocio/usuario en Supabase":**  
> Por la regla **`$0.00 Cost Guard`**, ocultar/mostrar o reordenar tarjetas de telemetría es una **preferencia visual de UI**. **NO debe crear tablas ni escribir en Supabase**. Debe persistirse en `LocalDriver` (`IndexedDB`) bajo una clave ligera `telemetry_prefs_${uid}` indexada por `tenantId || 'global'`.

> [!CAUTION]
> **Advertencia contra la sobrecarga del servicio:**  
> `TelemetryService` **NO** debe hacer `fetch` ni `setInterval` propios. Cada módulo/servicio (`forex-manager`, `POS`) ya tiene su propia cadencia y caché TTL; `TelemetryService` solo **recibe** los snapshots ya calculados y actualiza el DOM únicamente si el slot está montado en pantalla.

- **Consejo de Rendimiento (Cuándo mejora el consumo de la app):**
  1. **Al navegar entre Workspace y Modales (ej. Gestor de Tasas):** antes se duplicaban vistas HTML, CSS y lecturas; ahora comparten la misma instancia en memoria y el mismo caché TTL de `forex-manager` (**0 peticiones extra**).
  2. **Al interactuar con flechas `< >`:** parchear únicamente `[data-telemetry-id="${id}"]` reduce el trabajo de Layout/Paint a ~1 tarjeta en lugar de reconstruir todo el `#telemetry-strip`.
  3. **Al salir del Workspace (`WorkspacePage.destroy()`):** el `AbortController` desconecta todos los listeners de clic en un solo paso (`signal.abort()`), eliminando las fugas de memoria que tenía `TelemetryComponent.js`.
- **Idea de UX (Personalización Rápida):** Añadir un pequeño botón **"Configurar tarjetas"** (engranaje o menú `...`) junto al strip del Workspace para que el usuario/negocio marque con un switch qué tarjetas ver en esa unidad comercial, reutilizando la misma preferencia que `rate-config-tab.js` (`workspaceAnchored`).
- **Sugerencia de Seguridad:** Toda cadena (`title`, `value`, `sub`, `badgeText`) renderizada por `ui-telemetry-card.js` debe pasar por `escapeHTML()` de `@/shared/utils/security.js`.

---

## 6. Proyección de Widgets entre Modales y Vistas ("Pinning" sin HTML/CSS nuevo)

Para que **cualquier modal X** (ej. *Gestor de Tasas*, *POS*, *Inventario*, *Centro de Comando*) pueda:
1. Mostrar sus tarjetas internas usando `TelemetryService`.
2. Incluir en su pestaña de **Configuración** un control estándar para **activar o desactivar** si esas métricas se proyectan hacia **Workspace** u otro modal, **sin escribir HTML ni CSS repetido**.

```mermaid
flowchart LR
    ModalCfg["Modal X -> Vista Configuración\nTelemetryService.renderPinControl(...)"] -->|"Click toggle"| TS["TelemetryService\nsetTargetEnabled(ids, 'workspace-strip', true/false)"]
    TS -->|"Guarda preferencia"| LD["LocalDriver (IndexedDB)\npor tenantId / userId"]
    TS -->|"Emite evento"| BUS["eventBus: telemetry:visibility_changed"]
    BUS -->|"Auto-rehidrata slot"| WS["WorkspacePage\n(#telemetry-strip)"]
    BUS -->|"Auto-rehidrata slot"| Other["Otro Modal con telemetrySlot"]
```

### Cómo funciona la conexión `ModalServiceV2` ↔ `TelemetryService`

1. **Control de Proyección Reutilizable (`renderPinControl` + `bindPinControl`):**
   - `TelemetryService` expone un widget de configuración estándar (reutilizando `renderButton` / `ui-section-card` existentes):
     ```js
     // Dentro de cualquier vista de configuración (ej. rate-config-tab.js o un módulo POS)
     TelemetryService.renderPinControl({
         metricIds: ['forex.usd_bcv', 'forex.eur_bcv', 'forex.usdt_p2p'],
         targetSurface: 'workspace-strip',
         title: 'Telemetría en Workspace',
         description: 'Proyecta estas métricas en el tablero principal sin duplicar widgets.'
     });
     ```
   - En `onEnter({ signal })` de `ModalServiceV2`, basta una línea:
     ```js
     TelemetryService.bindPinControls(containerEl, { signal });
     ```
     Al hacer clic, `TelemetryService` guarda en `LocalDriver`, actualiza el estado del botón y emite `telemetry:visibility_changed` para que **Workspace** (o cualquier otro modal suscrito) muestre u oculte esas tarjetas en tiempo real.

2. **Acciones Contextuales por Superficie (`actionsBySurface`):**
   Una misma métrica (`forex.usd_bcv`) cambia su botón automáticamente según dónde esté renderizada, sin duplicar tarjetas:
   - En `surface: 'rate-modal'`: muestra el botón **`Usar USD BCV`** (emite `finance:anchor_usd` hacia el formulario ERP del modal).
   - En `surface: 'workspace-strip'`: muestra el enlace **`Ajustar Tasa ↗`** (emite `finance:open_rate` para abrir el Gestor de Tasas).

3. **Integración Opt-in en `ModalServiceV2` (`onEnter({ signal })`):**
   `ModalServiceV2` no necesita acoplarse internamente a `TelemetryService`; cualquier vista del modal simplemente llama `TelemetryService.mountSlot({ container, surface, domain, ids, density: 'compact-grid', signal })` y `ModalServiceV2` se encarga de abortar el `signal` al cerrar o cambiar de pestaña.

---

## 7. Funciones Adicionales Recomendadas para `TelemetryService v1.0`

| Función | Propósito | Beneficio |
| :--- | :--- | :--- |
| **`freshness` / Estado `stale`** | Detecta si `updatedAt` excede el TTL del proveedor o si está en modo contingencia. | Muestra un badge discreto *"En caché"* o *"Contingencia"* automáticamente sin que cada módulo programe alertas repetidas. |
| **`getSnapshot(domainOrId)`** | Lectura síncrona en memoria del último valor normalizado. | Otros servicios (`command-center-extra-views.js`, `AdvisorService`, `export-report-modal.js`) leen tasas o KPIs en 1 línea sin parsear `localStorage`/`IndexedDB` manualmente. |
| **`sparkline?: number[]`** | Mini línea SVG inline opcional (sin librerías externas) en modo `strip`. | Aporta contexto visual de tendencia (7 días) manteniendo < 1 KB de overhead. |
| **Límite y prioridad (`priority`, `maxVisible`)** | Ordena tarjetas fijadas y evita saturar Workspace si varios módulos proyectan métricas a la vez. | Mantiene el tablero limpio; el resto queda accesible vía scroll horizontal o selector rápido. |
| **Pausa automática en pestaña oculta (`visibilitychange`)** | Suspende actualizaciones DOM mientras la pestaña del navegador no está visible. | Reduce consumo de CPU/batería en segundo plano. |
