# 🖥️ Performance Modal UI — Especificación Desacoplada v6.0.0

> **Módulo:** `docs/bene/6.0.0/performance-modal-ui.md`  
> **Ubicación UI:** `src/shared/ui/components/performance/performance-modal.js` (capa `shared/ui`, **nunca** en `core/` ni `workspace/`)  
> **Servicios Consumidos:** `ModalServiceV2` (`size: 'full'`), `TelemetryService` (`domain: 'engine'`), `BeneCore` (`getSnapshot()`, `getControlSchema()`)  
> **Principio Rector:** El motor BENE **no manipula HTML ni conoce la UI**. Solo exporta datos (`getSnapshot`) y un esquema declarativo de controles (`getControlSchema`) que cualquier UI (`ModalServiceV2`, templates o HTML simple) consume.

---

## 1. Arquitectura Desacoplada (Motor Ciego ↔ UI Declarativa)

```mermaid
flowchart LR
    subgraph Core["src/core/engine/ (Agnóstico, 0 HTML)"]
        BC["BeneCore\n(Micro-Kernel + Plugins)"]
        SNAP["getSnapshot()\n{ profile, fps, plugins, overrides }"]
        SCHEMA["getControlSchema()\n[{ id, type, label, value, action }]"]
        TB["TelemetryBridgePlugin\npublica a TelemetryService"]
    end

    subgraph SharedUI["src/shared/ui/ (Solo Presentación)"]
        MS["ModalServiceV2\n(size: 'full', nav-left, AbortSignal)"]
        TS["TelemetryService\n(mountSlot domain: 'engine')"]
        PM["performance-modal.js\nRenderiza schema con ui-section-card / renderField"]
    end

    BC --> SNAP --> PM
    BC --> SCHEMA --> PM
    BC --> TB --> TS
    MS --> PM
    TS --> PM
```

### Ventaja de Escalabilidad (Contrato por Array / Schema)
Si el motor BENE agrega un parámetro, plugin o acción nueva en `getControlSchema()`:
```js
// Ejemplo de descriptor exportado por el motor (sin tocar HTML en UI)
{
  id: 'burst-fps-sampling',
  group: 'plugins',
  type: 'toggle',
  label: 'Muestreo FPS por Ráfagas',
  value: true,
  onChange: (enabled) => beneCore.togglePlugin('fps-burst', enabled)
}
```
La UI (`performance-modal.js`) renderiza automáticamente el nuevo control usando los primitivos estándar (`renderField`, `renderButton`, `ui-section-card`) **sin modificar código del modal**.

---

## 2. Estructura sobre `ModalServiceV2` (Cero Shell Propio)

En lugar de crear un modal custom (`.bene-modal__header`, `z-index: 3100`), `performance-modal.js` reutiliza el esqueleto oficial de `ModalServiceV2`:

| Slot `ModalServiceV2` | Contenido |
| :--- | :--- |
| `size` | `'full'` |
| `header.left` | `{ icon: 'bi-cpu', title: 'Motor Gráfico BENE', subtitle: 'Balanced Effect Neural Engine' }` |
| `header.center` | Indicador vivo de perfil (`L0`–`L3`) + estado de plugins activos (`notifyHeader` al guardar/resetear). |
| `body.nav` | `{ position: 'left', collapsible: true }` con 4 vistas: `general`, `effects`, `sensors`, `presets`. |
| `footer` | Botones estándar `renderButton`: **Restablecer**, **Exportar Preset**, **Cerrar** (`ui:close_modal`). |

---

## 3. Pestañas y Conexión con `TelemetryService`

1. **Tab `general`:** Renderiza dinámicamente los controles de `beneCore.getControlSchema({ group: 'general' })` (selector `L0`–`L3`, modo manual, plugins activos/inactivos).
2. **Tab `effects`:** Lista los componentes/superficies registrados y permite activar/desactivar `data-bne-effect` por componente o vista.
3. **Tab `sensors`:** Monta un slot estándar de `TelemetryService`:
   ```js
   TelemetryService.mountSlot({
     container: sensorsEl,
     surface: 'performance-modal',
     domain: 'engine',
     density: 'compact-grid',
     signal // AbortSignal de ModalServiceV2 -> 0 fugas al cerrar
   });
   ```
   Elimina por completo las etiquetas custom `<span bene-sensor>` y el HTML duplicado.
4. **Tab `presets`:** Exporta/importa JSON `.bene-preset.json` con validación de esquema (`zod`) antes de aplicar.

---

## 4. Persistencia Local (`$0.00 Cost Guard`)

| Almacén | Datos | Propósito |
| :--- | :--- | :--- |
| `localStorage` | `data-bne-perf`, `data-bne-theme`, `bene-manual` | Lectura instantánea en `L0` al arrancar. |
| `LocalDriver` (`IndexedDB`) | `component_overrides`, `presets`, `plugin_states` | Persistencia estructurada local sin tocar Supabase. |
