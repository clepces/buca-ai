# 🧠 BENE v6.0.0 — Documento Maestro y Manifiesto de Evolución
## Balanced Effect Neural Engine — Motor Neuronal de Efecto Equilibrado

> **Ecosistema:** B.U.C.A. AI  
> **Área:** Motor Gráfico, Telemetría de Hardware y Orquestador Paramétrico de Efectos  
> **Estado:** Fase de Especificación de Ingeniería y Prototipado Arquitectónico  
> **Origen de Base:** `buca-style/docs/` (Mejorado, consolidado y optimizado)

---

## 🌟 1. El Salto Arquitectónico: Del Renderizado Imperativo a la Abstracción Ciega

En arquitecturas tradicionales (incluida la versión legacy v5.3.0), los motores gráficos sufren de **estreñimiento de composición**: cuando el sistema detecta caídas de frames, JavaScript ejecuta bucles imperativos sobre el DOM (`el.style.filter = 'blur(8px)'`), provocando *Layout Thrashing* y compitiendo con la lógica de negocio en el hilo principal (*Main Thread*).

**BENE v6.0.0 elimina de raíz este paradigma transformándose en un Motor Ciego (Agnóstico y Desacoplado):**
1. **El Motor no "pinta" ni inyecta estilos CSS directos:** BENE mide de forma matemática y continua la telemetría del dispositivo (FPS, calor, batería, RAM, red).
2. **Emisión de Atributos Semánticos HTML5 (`data-bne-*`):** Inyecta banderas atómicas (`element.dataset.bnePerf`, etc.) y multiplicadores cuantizados en `:root`.
3. **Composición Universal por Capas (`@layer`):** Las hojas de estilo desacopladas (`@layer bene-effects`) decoran cualquier CSS base (propio o framework externo como Bootstrap/Tailwind) sin colisiones ni `!important`.

```mermaid
flowchart TD
    subgraph Hardware["⚡ Telemetría de Hardware en Vivo"]
        FPS["FPSMonitor (RAF / Delta-Time)"]
        Thermal["ThermalGuard (ComputePressure / Batería)"]
        Memory["MemoryGuard (JS Heap / Texturas VRAM)"]
    end

    subgraph CoreBENE["🧠 BENE Core (Orquestador Paramétrico)"]
        Multiplier["Factor Multiplicador Real-Time (--bene-fps-factor) (new)"]
        Dispatcher["Despachador Semántico (data-bne-*)"]
        PanicSwitch["Interruptor de Pánico (data-bne-perf='L0')"]
    end

    subgraph CSSLayers["🎨 Hojas de Estilo Modulares Desacopladas"]
        CSSBase["CSS Base Estructural (Funcionalidad ERP / Cero Filtros)"]
        Glass["effects/glassmorphism.scss"]
        Neu["effects/neumorphism.scss (new)"]
        Clay["effects/claymorphism.scss (new)"]
        Bento["effects/bento-grid.scss (new)"]
    end

    Hardware --> CoreBENE
    CoreBENE -->|Inyecta Variables & Atributos en :root| CSSLayers
    CSSLayers --> GPU["🖥️ Renderizado Puro por GPU Nativa (60 - 144 FPS)"]
```

---

## 📚 2. Estructura y Navegación de la Documentación BENE v6.0.0

| Módulo Documental | Archivo | Descripción |
|---|---|---|
| **01. Núcleo y Telemetría** | [core-and-telemetry.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/core-and-telemetry.md) | Constructor Singleton, `detectHardware()` predictivo y multiplicador dinámico `--bene-fps-factor`. |
| **02. Guardianes de Hardware** | [hardware-guards.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/hardware-guards.md) | Especificación de `FPSMonitor`, `ThermalGuard` (ComputePressure) y `MemoryGuard` con matriz L0-L3. |
| **03. Escudos Gráficos y DRP** | [graphic-shields-drp.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/graphic-shields-drp.md) | Contención por `bene-contain`, `GhostSanitizer` en `requestIdleCallback` y puente de red DRP. |
| **04. Integración Kernel y CSS** | [kernel-integration-css.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/kernel-integration-css.md) | Secuencia de arranque `BucaKernel`, `ModuleLoader` lazy y la suite "Solid Physical Glass". |
| **05. Pánico y Diagnóstico** | [panic-switch-diagnostics.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/panic-switch-diagnostics.md) | Protocolo del Panic Switch (Modo Cero), HUD feedback adaptativo y modo debug visual `bene-debug`. |
| **06. Matriz de Efectos Agnósticos** | [agnostic-effects-matrix.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/agnostic-effects-matrix.md) | Soporte multiefecto (`bene-effect`), ambientación circadiana y extensiones `(new)`. |
| **07. Telemetría `bene-sensor`** | [bene-sensor-telemetry.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/bene-sensor-telemetry.md) | `(new)` Microcomponentes de métricas embebidas: FPS, DOM, Memory con estados cromáticos y `BeneSensorEngineBridge.js`. |
| **08. Performance Modal UI** | [performance-modal-ui.md](file:///c:/wamp64/www/Clepces/projects/buca-ai/docs/bene/6.0.0/performance-modal-ui.md) | `(new)` Modal full-screen de control del motor gráfico con configuración por componente, export/import de presets y persistencia local. |

---

## 🛡️ 3. Las Tres Reglas Inmutables de BENE v6.0.0

1. **`BENE-RULE-001` (Degradación L0 Obligatoria y Cero Hex Hardcoded):** Todo componente con efectos de translucidez, sombras pesadas o desenfoque **DEBE** poseer variante `[data-bne-perf="L0"]` que anule `backdrop-filter` usando variables CSS (`var(--surface-solid)`, `var(--border-subtle)`), respetando `@media (prefers-reduced-transparency: reduce)`.
2. **`BENE-RULE-002` (Cero Inyección de Estilos en Línea y Cero Layout Thrashing):** El motor tiene prohibido manipular `element.style.*` o leer `getComputedStyle` en bucles. Toda mutación visual se canaliza vía `data-bne-*` (`dataset`) o variables CSS cuantizadas en `:root`.
3. **`BENE-RULE-003` (Eficiencia de Reposo Absoluto y Arranque No Bloqueante):** El arranque inicia en CSS Base Sólido (`L0`) sin bloquear el Preloader; la calibración corre en `requestIdleCallback` y tras 5s sin interacción (`AutoSleepGuard`) el consumo de CPU baja a **0%**.
