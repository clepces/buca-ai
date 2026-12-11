# 🚨 Gestión de Errores Críticos, Modos de Pánico y Telemetría de Depuración
## Especificación de Resiliencia y Diagnóstico Visual — BENE v6.0.0

> **Módulo:** `docs/bene/6.0.0/panic-switch-diagnostics.md`  
> **Componentes en Código:** `src/core/engine/PanicModeManager.js`, `src/shared/components/HUDFeedback.js`  
> **Estado:** Especificación Técnica de Alta Fidelidad

---

## 1. El Interruptor de Pánico (`togglePanicMode`)

El `PanicSwitch` es el sistema de mitigación final de BENE. No es una desescalada progresiva; es un **cortocircuito controlado** que apaga el 100% del consumo gráfico cuando la CPU del cliente colapsa o el operador solicita máxima estabilidad de datos de forma manual.

### Protocolo de Activación Dinámica (`forceState = true`)

1. **Forzado del Perfil de Supervivencia:** Establece `document.documentElement.dataset.bnePerf = 'L0'` y `dataset.bneSuspended = 'true'`.
2. **Congelamiento de Monitores:** Invoca inmediatamente `.stop()` en `FPSMonitor`, `ReflowGuard` y `MemoryGuard`.
3. **Despacho de Evento:** Emite `engine:panic_mode_toggled` en `eventBus`.

```css
/* ==========================================================================
   CORTOCIRCUITO GRÁFICO MAESTRO (Cero selector universal *)
   ========================================================================== */
[data-bne-suspended="true"],
[data-bne-perf="L0"] {
  --bne-blur-factor: 0;
  --bne-shadow-factor: 0;
  --bne-glow-factor: 0;
  --bne-motion-factor: 0;
}

[data-bne-perf="L0"] [data-bne-effect] {
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  box-shadow: var(--shadow-sm);
  will-change: auto;
}
```

> [!TIP]
> `(new)` **Temporizador de Auto-Recuperación:** Cuando el Modo Pánico se activa por causas térmicas o de memoria (no manuales), se inicia un temporizador de 30 segundos. Si al expirar los parámetros del sistema se han estabilizado, BENE ensaya una recuperación suave a `L1 Balanced`.

---

## 2. HUD Feedback Manager Reactivo (`HUDFeedbackManager`)

El sistema de notificaciones de la UI de B.U.C.A. AI se conecta directamente a las banderas de estrés del DOM, convirtiéndose en un monitor visual adaptativo:

```javascript
const root = document.documentElement;
const isEco = root.dataset.bneThermal === 'critical' || root.dataset.bneSuspended === 'true' || root.dataset.bnePerf === 'L0';
toast.className = `hud-toast hud-toast--${options.type || 'info'} ${isEco ? 'hud-toast--eco' : 'hud-toast--solid'}`;
```

* **Modo Nominal (`hud-toast--glass`):** Aplica la suite translúcida *Solid Physical Glass* con reflejos y desenfoque dinámico.
* **Modo Estrangulado (`hud-toast--eco`):** Desactiva desenfoques y utiliza bordes contrastados y fondos sólidos para garantizar legibilidad instantánea sin consumir ciclos de renderizado.

---

## 3. Arnés de Desarrollo: Modo Debug Visual (`data-bne-debug`)

Al activar `data-bne-debug="true"` en `html`, el CSS resalta cromáticamente el comportamiento del hardware en vivo:

```css
html[data-bne-debug="true"] [data-bne-viewport-zone="buffer"] { outline: 2px dashed var(--warning-color); }
html[data-bne-debug="true"] [data-bne-viewport-zone="active"] { outline: 2px dashed var(--success-color); }
html[data-bne-debug="true"] [data-bne-contain="strict"] { border: 2px solid var(--danger-color); }
html[data-bne-debug="true"] [data-bne-asset-status="loading"] { outline: 2px dotted var(--info-color); }
html[data-bne-debug="true"] [data-bne-layer="nested"] { background: var(--danger-subtle); }
```

> [!NOTE]
> `(new)` **Consola de Telemetría Flotante:** En modo `bene-debug="true"`, se renderiza un micro-HUD de 80x24px en la esquina inferior izquierda mostrando FPS en tiempo real, latencia ($\Delta t$), tier activo y factor multiplicador (`--bene-fps-factor`).
