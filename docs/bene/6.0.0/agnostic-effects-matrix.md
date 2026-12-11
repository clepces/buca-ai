# 🎨 Matriz Maestra del Ecosistema de Atributos Agnósticos `data-bne-*`
## Especificación de Banderas Semánticas HTML5 y Efectos Modulares — BENE v6.0.0

> **Módulo:** `docs/bene/6.0.0/agnostic-effects-matrix.md`  
> **Área:** Lenguajes Visuales Agnósticos, Aislamiento DOM y Adaptación Universal de Frameworks  
> **Estado:** Especificación Técnica Corregida (HTML5 + `markuplint` + CSS `@layer`)

---

## 1. La Matriz Semántica Universal de Atributos `data-bne-*`

El DOM de **B.U.C.A. AI** (o de cualquier proyecto host con Bootstrap, Tailwind o CSS propio) se gobierna bajo 12 banderas HTML5 válidas (`element.dataset.bne*`):

| Atributo HTML5 (`data-bne-*`) | Propiedad JS (`dataset`) | Valores Permitidos | Operación y Mitigación Hardware |
|---|---|---|---|
| **`data-bne-theme`** | `dataset.bneTheme` | `dark`, `light`, `oled` | Paletas cromáticas globales (`oled` fuerza negro puro). |
| **`data-bne-effect`** | `dataset.bneEffect` | `glassmorphic`, `neumorphic`, `claymorphic`, `bento-grid`, `flat` | Máscara estética declarativa en `@layer bene-effects`. |
| **`data-bne-perf`** | `dataset.bnePerf` | `L0`, `L1`, `L2`, `L3` | Nivel de estrés gráfico (`L0` apaga `backdrop-filter` y sombras pesadas). |
| **`data-bne-motion`** | `dataset.bneMotion` | `fluid`, `eco`, `static` | Control de animaciones y `@media (prefers-reduced-motion: reduce)`. |
| **`data-bne-contain`** | `dataset.bneContain` | `strict`, `content`, `none` | Aislamiento nativo de layout (`contain: strict/content`). |
| **`data-bne-layer`** | `dataset.bneLayer` | `base`, `overlay`, `nested` | Control de *overdraw* para evitar blurs anidados. |
| **`data-bne-asset-status`** | `dataset.bneAssetStatus` | `loading`, `ready` | Bloquea clics accidentales durante cargas asíncronas. |
| **`data-bne-fps-mode`** | `dataset.bneFpsMode` | `normal`, `half` | Reduce frecuencia de observadores en entornos saturados. |
| **`data-bne-viewport-zone`** | `dataset.bneViewportZone` | `active`, `buffer`, `inactive` | Desactiva efectos costosos fuera del viewport (`content-visibility: auto`). |
| **`data-bne-gpu-raster`** | `dataset.bneGpuRaster` | `forced`, `normal` | Aplica `will-change: transform` solo en widgets críticos. |
| **`data-bne-ambience`** | `dataset.bneAmbience` | `solar`, `circadian`, `standard` | Adaptación lumínica ambiental. |
| **`data-bne-net-profile`** | `dataset.bneNetProfile` | `standard`, `eco` | Ahorro de datos vía `navigator.connection`. |

---

## 2. Catálogo de Efectos Agnósticos Soportados (`bene-effect`)

### 2.1. `glassmorphic` (Corporate Hybrid Glass)
- **Concepto:** Translúcido aeroespacial con reflejos especulares a 45°, sombras internas sutiles y desenfoque dinámico atenuado por `--bene-fps-factor`.
- **Uso Recomendado:** Paneles de navegación, dashboards financieros y modales ejecutivos.

### 2.2. `neumorphic` (Soft Elevated Elements) `(new)`
- **Concepto:** Relieve suave con sombras dobles contrapuestas (luz superior izquierda, sombra inferior derecha) modelando componentes extruidos del propio fondo.
- **Uso Recomendado:** Botones de acción primaria, tarjetas numéricas de caja y conmutadores.

### 2.3. `claymorphism` (Clay 3D Touch) `(new)`
- **Concepto:** Formas redondeadas suaves con sombras difusas pronunciadas y bordes redondeados profundos tipo arcilla plástica.
- **Uso Recomendado:** Widgets interactivos de telemetría, contadores de existencias y avatares.

### 2.4. `bento-grid` (Modular Content Blocks) `(new)`
- **Concepto:** Distribución asimétrica de tarjetas modulares de alta densidad con bordes delgados de 1px y fondos sólidos o semi-translúcidos de contraste óptimo.
- **Uso Recomendado:** Vista consolidada de comercios (`BusinessHub`) y métricas de rendimiento.

### 2.5. `flat` (Pure Performance)
- **Concepto:** Cero desenfoques, cero sombras complejas. Fondos planos con bordes contrastados de 1px.
- **Uso Recomendado:** Modo de supervivencia forzada `L0 Eco` o terminales POS de baja gama.

---

## 3. Accesibilidad y Contraste Nativo en CSS (Cero Layout Thrashing)

> [!IMPORTANT]
> **Corrección Arquitectónica:** BENE v6 **no calcula** luminancia en JS mediante `getComputedStyle()`, ya que provocaría *Layout Thrashing*. El contraste y la accesibilidad se resuelven en CSS puro combinando tokens semánticos (`var(--text-main)`, `var(--surface-solid)`) y media queries nativas del sistema operativo:
> - `@media (prefers-reduced-motion: reduce)` → fuerza `data-bne-motion="static"`.
> - `@media (prefers-reduced-transparency: reduce)` → fuerza `data-bne-perf="L0"` (superficies sólidas).
> - `@media (prefers-contrast: more)` → aplica bordes sólidos de alto contraste.
