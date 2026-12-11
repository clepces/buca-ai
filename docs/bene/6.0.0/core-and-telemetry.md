# ⚙️ Núcleo Central y Sistemas de Telemetría Continua
## Especificación de Ingeniería y Abstracción Paramétrica — BENE v6.0.0

> **Módulo:** `docs/bene/6.0.0/core-and-telemetry.md`  
> **Componente en Código:** `src/core/engine/graphics.js`  
> **Estado:** Especificación Técnica de Nueva Generación

---

## 1. El Núcleo Reestructurado (`src/core/engine/graphics.js` — Micro-Kernel + Plugins)

El núcleo de **BENE v6.0.0** adopta una arquitectura modular tipo rompecabezas (`constructor`, `init`, `use`, `unuse`, `applyTier`, `getSnapshot`, `getControlSchema`, `destroy`) con **0 llamadas directas a `window.*` o `document.*`** (todo canalizado por `src/core/utils/` y `BeneAttributeBridge`):

```text
src/core/engine/
  ├── index.js                    # Singleton + registro de plugins
  ├── graphics.js                 # Clase GraphicsEngine (Micro-Kernel, 0 DOM en constructor)
  ├── bene-attribute-bridge.js    # Escritura batched rAF en :root vía core/utils
  ├── bene-observer-registry.js   # PerformanceObserver / IntersectionObserver + AbortController
  ├── bene-control-schema.js      # Esquema declarativo exportado a la UI
  ├── constants/bene-tiers.js     # L0..L3 y pesos de efectos
  └── plugins/                    # Piezas removibles (fps-burst, thermal, memory, viewport, os-media, telemetry)
```

### Flujo de Control en la Inicialización (`init()`, `use()` y `destroy()`)

1. **Constructor Puro:** `constructor({ env, plugins })` inicializa estado (`L0`, `Map` de plugins) sin tocar DOM.
2. **`init()` + `PerformanceStorage`:** Crea `AbortController` maestro, lee `localStorage` (`L0` si hubo pánico previo), registra plugins con `use(plugin)` y agenda calibración asíncrona con `runOnIdle()`.
3. **`use(plugin)` / `unuse(id)`:** Cada plugin recibe su propio `AbortSignal`; al desacoplar un plugin con `unuse(id)` o ejecutar `destroy()`, se abortan todos sus observers y listeners en O(1).

---

## 2. Detección Predictiva de Hardware (`detectHardware()`)

La función de evaluación estática se refactoriza para incorporar heurística de GPU dedicada mediante un contexto WebGL en memoria:

```javascript
export const detectHardware = (env) => {
    const { memory, cores, isMobile, maxHz } = env.getHardwareCapabilities();
    let hasDedicatedGPU = false;
    try {
        const canvas = env.createOffscreenCanvas();
        const gl = canvas?.getContext('webgl') || canvas?.getContext('experimental-webgl');
        if (gl) {
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
                if (/NVIDIA|AMD|Radeon|GeForce|Apple M/i.test(renderer)) {
                    hasDedicatedGPU = true;
                }
            }
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
    } catch { /* Fallback silencioso en entornos restringidos */ }

    let suggestion = 'balanced';
    if (memory >= 12 && cores >= 8 && !isMobile && hasDedicatedGPU) suggestion = 'ultra';
    else if (memory >= 8 && cores >= 6) suggestion = 'pro';
    else if (memory < 4 || cores <= 4 || isMobile) suggestion = 'eco';
    
    return { memory, cores, isMobile, hasDedicatedGPU, maxHz, suggestion };
};
```

> [!NOTE]
> `(new)` **Resiliencia ante Pérdida de Contexto WebGL:** Si el driver gráfico del sistema reinicia el contexto WebGL (`webglcontextlost`), BENE captura el evento, desciende temporalmente a `L0 Eco` y restaura el perfil nominal al dispararse `webglcontextrestored`.

---

## 3. El Multiplicador Continuo: `--bene-fps-factor`

La innovación matemática más relevante de **BENE v6.0.0** es la eliminación de las caídas visuales escalonadas y abruptas. En lugar de saltar súbitamente entre perfiles, el motor calcula un factor numérico continuo inyectado en el `:root` del DOM.

### Formulación y Filtro de Amortiguación Suave

El `FPSMonitor` calcula el delta de tiempo exacto entre frames ($\Delta t = performance.now() - t_{anterior}$) y calcula el factor objetivo:

$$F_{\text{target}} = \frac{\text{FPS Actuales}}{\text{FPS Objetivo (CONFIG.fpsLimit)}}$$

Para neutralizar micro-tirones aislados de la CPU, aplica un **filtro exponencial de cierre suave**:

$$F_{\text{actual}} = F_{\text{anterior}} + \alpha \times (F_{\text{target}} - F_{\text{anterior}})$$

* $\alpha = 0.15$: Coeficiente de velocidad de respuesta térmica.
* **Clamping Seguro:** El valor final se restringe estrictamente al rango `[0.00, 1.50]`.
* **Inyección Cuantizada (Cero Spam en `:root`):** Solo actualiza `--bne-fps-factor` cuando la variación $|\Delta F| \ge 0.05$ y con un *throttle* mínimo de `250ms` (nunca 60 veces por segundo).

```css
/* Consumo Dinámico en Hojas de Estilo (Atributo Universal) */
[data-bne-effect="glassmorphic"] {
    backdrop-filter: blur(calc(16px * var(--bne-fps-factor, 1)));
    -webkit-backdrop-filter: blur(calc(16px * var(--bne-fps-factor, 1)));
}
```

---

## 4. Gestión Declarativa de Assets (`processElement`)

El método universal `processElement(el)` se desvincula de cualquier mutación de estilo en línea:

1. **Mapeo Atómico:** Convierte estados internos (`eco`, `balanced`, `pro`, `ultra`) en `dataset.bnePerf = 'L0'|'L1'|'L2'|'L3'` y `dataset.bneMotion = 'fluid'|'eco'|'static'`.
2. **Evaluación DPR Asíncrona:** Si `window.devicePixelRatio > 1.2`, prioriza fuentes optimizadas `bene-src-ultra` o `@2x`.
3. **Escudo de Texturas `bene-asset-status`:**
   - Inyecta `bene-asset-status="loading"` durante la carga.
   - Precarga la textura mediante una imagen virtual en memoria (`new Image()`).
   - Al completarse el evento `onload`, escribe el `src` definitivo en el nodo real y actualiza a `bene-asset-status="ready"`.
   - Permite que el CSS ejecute transiciones de revelado aceleradas por GPU sin bloquear el renderizado del dashboard.

---

## 5. Bucle de Sincronización Telemetría-Estado (`#initTelemetrySync`)

Cada 1000ms (`setInterval` desacoplado), el motor empaqueta las métricas de rendimiento y las sincroniza con el almacén reactivo `uiState`:

```javascript
const stats = {
    fps: this.fpsMonitor.currentFPS,
    latency: this.fpsMonitor.latencyMs,
    tier: this.currentTier,
    factor: this.fpsFactor,
    thermalState: this.thermalGuard.state,
    memoryUsageMb: this.memoryGuard.usedMb,
    isPanic: this.isPanicMode
};
uiState.set({ engineStats: stats });
```
