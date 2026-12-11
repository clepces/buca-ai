# Auditoría Profunda: Conflicto de Clases CSS (`.glass-*` vs Base Sólido), Defectos de BENE v6.0.0 y Mejoras Recomendadas

- **Fecha:** 2026-12-10
- **Modo:** Auditoría de solo lectura (sin modificar archivos del proyecto)
- **Documentos auditados:** `docs/bene/6.0.0/*` (`README.md`, `agnostic-effects-matrix.md`, `kernel-integration-css.md`, `hardware-guards.md`), `AGENTS.md`, `src/shared/styles/neural/`

---

## 1. El Problema de las Clases CSS: Por qué `.glass-*` choca con CSS Base y BENE v6

### 1.1 El Conflicto Semántico y Técnico
Actualmente **56 archivos** usan clases visuales como `.glass-panel`, `.glass-surface`, `.glass-card`, `.glass-header`. Esto genera tres problemas graves a corto y largo plazo:
1. **Falsa semántica:** Si desactivas BENE v5 y usas CSS Base Sólido, el código HTML sigue diciendo `class="glass-panel"` aunque el panel sea **100% sólido** sin desenfoque. Confunde a cualquier desarrollador o agente IA.
2. **Acoplamiento entre estructura y efecto:** `.glass-panel` mezcla *layout/posición/borde/padding* con *transparencia y `backdrop-filter`*. Si BENE v6 quiere aplicar `neumorphic`, `claymorphic` o `flat` vía atributo, la clase `.glass-*` pelea en especificidad CSS con el atributo.
3. **Colisión con el Puente de Selectores JS:** `TopBar.js` y `FloatingPanelManager.js` usan `.glass-panel` como selector funcional para abrir/cerrar dropdowns.

### 1.2 Arquitectura Correcta de Nombres (Separación Estructura vs Efecto)

```mermaid
flowchart LR
    HTML["Elemento HTML\nclass='ui-panel' data-bne-effect='glassmorphic'"]
    HTML -->|"1. Base CSS (siempre activo)"| Base[".ui-panel / .ui-surface / .ui-card\nLayout, padding, borde, --surface-solid, --shadow-sm\n(0 filtros, 100% funcional sin motor)"]
    HTML -->|"2. BENE v6 (solo si activo y L1-L3)"| BENE["[data-bne-perf='L2'] [data-bne-effect='glassmorphic']\nDecora encima sin tocar geometría ni selectores JS"]
```

| Capa | Nomenclatura Correcta | Qué define | Qué NO debe hacer |
| :--- | :--- | :--- | :--- |
| **CSS Base Estructural** | `.ui-surface`, `.ui-panel`, `.ui-card`, `.ui-header` | Geometría, `border-radius`, `padding`, `background: var(--surface-solid)`, `border: 1px solid var(--border-subtle)`, `box-shadow`. | **Nunca** usar `backdrop-filter`, ni nombres de efectos (`glass`, `blur`, `neon`). |
| **Motor BENE v6 (Atributos)** | Prefijo único unificado (ver Defecto #1/#2 abajo) | Transparencias, desenfoques, curvas cinéticas y contención GPU según nivel `L0–L3`. | **Nunca** alterar `display`, `padding`, `width`, `z-index` ni romper el layout base. |

---

## 2. Defectos y Riesgos Detectados en la Documentación de BENE v6.0.0

Al auditar `docs/bene/6.0.0/`, se detectaron **8 defectos concretos** que provocarían errores en linters, navegadores o rendimiento si se implementan tal como están escritos:

### [D-01] Inconsistencia de Prefijos (`bne-*` vs `bene-*` vs `beme-*`)
- **Dónde:** `AGENTS.md` y `architect.md` exigen `bne-perf`, pero `docs/bene/6.0.0/*` usa `bene-perf`, `bene-effect`, `bene-theme`, etc.
- **Riesgo:** Los selectores CSS y el JS del motor no coincidirán (ej. JS escribe `bene-perf="L0"` y el SCSS escucha `[bne-perf="L0"]` → degradación L0 rota en silencio).
- **Corrección:** Elegir **un único prefijo oficial** en todo el proyecto (`data-bne-*` recomendado, ver D-02).

### [D-02] Atributos sin `data-*` (`bene-perf` vs `data-bne-perf`)
- **Dónde:** `docs/bene/6.0.0/agnostic-effects-matrix.md` (`L14-27`).
- **Riesgo:** El proyecto usa `markuplint` (`package.json` `^3.15.0`). Los atributos personalizados sin `data-` violan el estándar HTML5, generan errores en `markuplint` y no funcionan con `element.dataset.*` en JS.
- **Corrección:** Usar `data-bne-perf`, `data-bne-effect`, `data-bne-theme`, etc. (o documentar explícitamente la regla de excepción en `.markuplintrc` si se insiste en atributos sin `data-`).

### [D-03] Bloqueo del Arranque (FCP) en `kernel-integration-css.md`
- **Dónde:** `docs/bene/6.0.0/kernel-integration-css.md#L24-L32`.
- **Defecto:** Especifica `await GraphicsEngine.init()` **antes** de ocultar el preloader (`hideSplash()`).
- **Riesgo:** Medir FPS/GPU antes de mostrar la app retrasa el *First Contentful Paint* en equipos lentos.
- **Corrección:** Arrancar siempre en CSS Base Sólido (`L0`) de forma instantánea (`0ms` de bloqueo) y calibrar BENE v6 de forma **asíncrona** después del boot en `requestIdleCallback`.

### [D-04] Bucle `requestAnimationFrame` Continuo en `FPSMonitor`
- **Dónde:** `docs/bene/6.0.0/hardware-guards.md#L10-L28`.
- **Defecto:** Aunque existe `AutoSleepGuard` a los 5s, mantener `rAF` en cada frame mientras el usuario mueve el mouse o hace scroll consume batería y compite con las animaciones del navegador.
- **Corrección:** Cambiar a **muestreo por ráfagas** (ej. medir 30 frames cada 5s o solo al abrir modales/rutas) o usar `PerformanceObserver` (`longtask` / `long-animation-frame`), que tiene **0% de overhead** entre tareas.

### [D-05] `MemoryGuard` Depende de `performance.memory` (Solo Chromium)
- **Dónde:** `docs/bene/6.0.0/hardware-guards.md#L67-L72`.
- **Defecto:** `performance.memory` no es estándar y es `undefined` en Firefox, Safari y entornos sin aislamiento cross-origin. No hay guarda ni fallback documentado.
- **Corrección:** Comprobar `if (!performance?.memory)` y usar heurística alternativa (`navigator.deviceMemory`, número de nodos DOM o eventos `modal:closed`).

### [D-06] Cálculo de Luminancia WCAG en JS (Causa Layout Thrashing)
- **Dónde:** `docs/bene/6.0.0/agnostic-effects-matrix.md#L55-L62`.
- **Defecto:** Calcular luminancia en JS sobre elementos translúcidos obliga a leer `getComputedStyle()` / `getBoundingClientRect()` en runtime, provocando **Layout Thrashing** (lo mismo que BENE v6 dice evitar).
- **Corrección:** Eliminar el cálculo de luminancia por JS y resolver el contraste en CSS puro usando tokens `--text-main`, fondos sólidos en `L0` y `@media (prefers-contrast: more)`.

### [D-07] Valores Hex Hardcoded y Clases Legacy dentro de la Spec v6
- **Dónde:** `kernel-integration-css.md#L114-L122` (`#ffffff`, `#e2e8f0`, `#0f172a`) y `hardware-guards.md#L49` (`.buca-thermal-throttle`).
- **Defecto:** Contradice `BNE-RULE-001` (cero hex hardcoded) y mezcla clases legacy `.buca-*` con atributos v6.
- **Corrección:** Usar solo variables CSS (`var(--surface-solid)`, `var(--border-subtle)`) y atributo `data-bne-thermal="critical"`.

### [D-08] Ausencia de Respeto a Preferencias Nativas del SO
- **Dónde:** Toda la carpeta `docs/bene/6.0.0/`.
- **Defecto:** No contempla las media queries nativas de accesibilidad del sistema operativo.
- **Corrección:** Integrar obligatoriamente:
  - `@media (prefers-reduced-motion: reduce)` → fuerza `motion: static`.
  - `@media (prefers-reduced-transparency: reduce)` → fuerza `L0` sólido (sin `backdrop-filter`).
  - `@media (prefers-contrast: more)` → fuerza bordes y texto de alto contraste.

---

## 3. Nuevas Funciones y Mejoras Recomendadas para BENE v6

| Mejora / Función | Cómo funciona | Beneficio Directo |
| :--- | :--- | :--- |
| **1. `content-visibility: auto` por Secciones** | Aplicar `content-visibility: auto; contain-intrinsic-size: auto 320px;` en tarjetas fuera de pantalla (`BusinessHub`, tablas largas, feeds). | El navegador salta el layout y paint de tarjetas fuera del viewport (**hasta -60% tiempo de render**). |
| **2. Budget de Capas `backdrop-filter` Simultáneas** | Limitar a **máximo 2 capas activas** con `backdrop-filter` al mismo tiempo (ej. si abre un Modal, el Header y Dock bajan temporalmente a `solid`). | Evita saturar la VRAM de GPUs integradas al abrir modales sobre dashboards complejos. |
| **3. `Long Animation Frames` / `LongTasks` Observer** | Reemplazar el `rAF` continuo por `PerformanceObserver({ entryTypes: ['longtask'] })`. | Cero consumo de CPU en reposo y detección real de bloqueos >50ms en el hilo principal. |
| **4. Modo "CSS-First Zero-JS"** | Toda la degradación básica (`prefers-reduced-transparency`, `prefers-reduced-motion`, `L0` por defecto) funciona en CSS puro aunque BENE JS esté apagado. | La app nunca depende del motor gráfico para verse limpia, rápida y accesible. |
| **5. Puente Único con `TelemetryService`** | BENE v6 publica sus métricas (`fps`, `tier`, `thermal`, `domNodes`) hacia `TelemetryService` en lugar de mantener otro sistema paralelo en `PerformanceModal`. | Un solo canal de telemetría para toda la app (`PerformanceModal` usa el mismo `TelemetryService` que Workspace). |

---

## 4. Resumen de Decisiones Recomendadas Antes de Implementar

1. **Unificar prefijo:** Definir si el estándar será **`data-bne-*`** (100% válido HTML5 + `dataset`) o **`bne-*`** (con excepción en `markuplint`).
2. **Renombrar clases base:** Migrar `.glass-panel` / `.glass-surface` / `.glass-card` hacia **`.ui-panel` / `.ui-surface` / `.ui-card`** usando el puente CSS Base Sólido primero para no romper `TopBar.js` ni `FloatingPanelManager.js`.
3. **Corregir `docs/bene/6.0.0/`** con los 8 puntos (`D-01`..`D-08`) antes de escribir una sola línea del futuro motor v6.
