# 🏛️ Integración con el Kernel y Reglas de Diseño Paramétrico CSS
## Especificación de Acoplamiento y Lenguaje Visual — BENE v6.0.0

> **Módulo:** `docs/bene/6.0.0/kernel-integration-css.md`  
> **Componentes en Código:** `src/core/kernel.js`, `src/core/loader/ModuleLoader.js`, `src/shared/styles/neural/`  
> **Estado:** Especificación Técnica de Alta Fidelidad

---

## 1. El Ciclo de Vida del Arranque SPA (`BucaKernel`)

El encendido de **B.U.C.A. AI** se ejecuta en una secuencia lineal estricta coordinada por `core/kernel.js`. El motor gráfico BENE actúa como un paso obligatorio de validación de hardware antes de liberar la interfaz de usuario.

### Secuencia del Bootloader Desacoplado

```mermaid
sequenceDiagram
    participant Kernel as ⚙️ BucaKernel
    participant DOM as 🌐 DOM (Viewport)
    participant BENE as 🧠 BENE Engine
    participant Loader as 📦 ModuleLoader

    Kernel->>DOM: 1. Inyectar MainLayout + Preloader en Base Sólida (data-bne-perf='L0')
    Kernel->>Loader: 2. Descargar e instanciar módulos críticos (0ms bloqueo gráfico)
    Loader-->>Kernel: Módulos listos en memoria
    Kernel->>DOM: 3. Disparar hideSplash() inmediatamente
    Kernel->>BENE: 4. Calibrar BENE v6 en requestIdleCallback (asíncrono)
    BENE-->>DOM: 5. Elevar data-bne-perf (L1-L3) solo si el hardware lo soporta
```

1. **Montaje Estructural (`_renderMainLayout`):** El Kernel inyecta `MainLayout` en `#app` y despliega la pantalla de carga interina (`#global-preloader`).
2. **Política Cero Glass en Preloader:** `#global-preloader` utiliza CSS base sólido (`--preloader-bg`, `--preloader-accent`, `--preloader-badge-*`) sin `backdrop-filter`. Los realces visuales se aplican únicamente mediante `[data-bne-perf="L2"]` y `[data-bne-perf="L3"]`.
3. **Arranque Instantáneo en `L0`:** El documento inicia en `data-bne-perf="L0"` sólido; la calibración de BENE v6 corre **después** del boot en `requestIdleCallback` para no retrasar el *First Contentful Paint*.
4. **Inyección Primaria:** Actualiza `document.documentElement.dataset.bnePerf` vía `BeneAttributeBridge`.
5. **Desmantelamiento Seguro del Preloader (`_finalizeBoot`):** Emite `buca:app-ready`, cancela el Watchdog y ejecuta `hideSplash()` limpiando timers y `AbortController`.

---

### Uso de `window.*` / `document.*` y Adaptador de Plataforma (`PlatformAdapter`)

> [!IMPORTANT]
> **Regla de Portabilidad + `core/utils`:**  
> BENE v6 **no llama** directamente a `window.requestIdleCallback`, `window.addEventListener` ni `document.documentElement` dispersos en múltiples archivos. Recibe un `env` (`PlatformAdapter`) en `createBeneCore({ env })`:
> - Dentro de **B.U.C.A. AI**, `env` se conecta a `src/core/utils/` (`isBrowser`, `runOnIdle`, `$onWindow`, `$offWindow`), garantizando seguridad en tests de Node.js sin DOM.
> - Si BENE v6 se usa como motor universal en otro proyecto, `env` usa `globalThis` por defecto.
> - Para mutaciones al DOM raíz, todo pasa por **`BeneAttributeBridge`**, nunca por `document.*` sueltos.

Garantiza que la descarga de código pesado no compita con los hilos de renderizado de la GPU:

```javascript
prefetch(moduleName) {
    if (this.loadedModules.has(moduleName) || this.loadingPromises.has(moduleName)) return;

    const doPrefetch = () => {
        if (DYNAMIC_REGISTRY[moduleName]) {
            DYNAMIC_REGISTRY[moduleName]().catch(() => {});
        }
    };

    // Precargar módulos únicamente cuando la CPU del cliente esté ociosa
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        window.requestIdleCallback(doPrefetch, { timeout: 2000 });
    } else {
        setTimeout(doPrefetch, 500);
    }
}
```

---

## 3. Especificación de la Suite "Solid Physical Glass"

El lenguaje visual deja de ser estático y se convierte en un sistema paramétrico reactivo gobernado por variables dinámicas:

* **Frosted Glass Adaptativo:**
  ```css
  backdrop-filter: blur(calc(20px * var(--bene-blur-factor, 1))) saturate(180%);
  -webkit-backdrop-filter: blur(calc(20px * var(--bene-blur-factor, 1))) saturate(180%);
  ```
* **Specular Highlights & Inner Glow:** Gradientes cruzados a 45° con opacidad regulada por hardware y sombras internas (`box-shadow: inset`) para acentuar la tridimensionalidad física.
* **Control de Capas y Presupuesto de Overdraw (`data-bne-layer`):**
  - `data-bne-layer="base"`: Máximo 1 nivel base; si hay un modal abierto (`overlay`), la capa `base` baja blur a `0` automáticamente.
  - `data-bne-layer="overlay"`: Modales o dropdowns activos (máx. 2 blurs simultáneos en pantalla).
  - `data-bne-layer="nested"`: Tarjetas hijas dentro de otro contenedor con efecto → **blur desactivado por CSS** para evitar *overdraw* y colapso de GPU.
* **Protección en Envío de Formularios (`data-bne-asset-status="loading"`):**
  - Aplica `pointer-events: none` y animación perimetral suave (sustituida por estado estático en `data-bne-perf="L0"`).
  - **Estrategia HTML + CSS + JS:** El controlador del formulario activa `btn.dataset.bneAssetStatus = 'loading'` (o vía `setButtonLoading` de `src/shared/utils/dom.js`) durante la promesa `async`, y la restaura en `finally`; el CSS reacciona automáticamente al atributo sin lógica visual en JS.

---

## 4. Hoja de Estilos Paramétrica (`bene-glass-core.css`)

```css
/* ==========================================================================
   CAPA UNIVERSAL DE EFECTOS (@layer bene-effects) — SIN HEX HARDCODED
   ========================================================================== */
@layer buca-base, frameworks, bene-effects;

@layer bene-effects {
  [data-bne-effect="glassmorphic"] {
    background: var(--surface-glass);
    border: 1px solid var(--border-glass);
    backdrop-filter: blur(calc(16px * var(--bne-blur-factor, 1))) saturate(160%);
    -webkit-backdrop-filter: blur(calc(16px * var(--bne-blur-factor, 1))) saturate(160%);
    box-shadow: var(--shadow-lg);
    transition: backdrop-filter 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
  }

  /* DEGRADACIÓN OBLIGATORIA L0 ECO & PREFERS-REDUCED-TRANSPARENCY */
  [data-bne-perf="L0"] [data-bne-effect="glassmorphic"],
  @media (prefers-reduced-transparency: reduce) {
    [data-bne-effect="glassmorphic"] {
      background: var(--surface-solid, var(--bs-body-bg));
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      border-color: var(--border-subtle);
      box-shadow: var(--shadow-sm);
    }
  }
}
```

> [!NOTE]
> `(new)` **Soporte para View Transitions API:** Al conmutar entre perfiles de rendimiento (`L0` a `L3`), el motor aprovecha la API nativa `document.startViewTransition()` si está disponible, garantizando transiciones suaves sin destellos bruscos de composición.
