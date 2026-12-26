# 🔄 Arquitectura Modular Universal y Ciclo de Vida (`UMCL v4.0`)
## Guía Completa con Grafos Visuales, Base/Types/Extends, Hooks `Module*` y Contratos Plug-and-Play

> **Archivo:** `docs/modules/module-lifecycle-controller.md`  
> **Patrón:** Universal Module Controller Lifecycle (`UMCL v4.0`)  
> **Estado:** `[Especificación Arquitectónica de Referencia — Sin migrar código aún]`  
> **Aplica a:** `src/modules/*` y su comunicación con `src/core/` y `src/shared/`

> [!NOTE]
> **Guía amigable (sin jerga innecesaria):** Este documento está escrito para que cualquier persona —incluso si está empezando— entienda **cómo se arma un módulo como una pieza de rompecabezas**. Cada sección incluye notas de colores:
> - **NOTE (azul):** explicación sencilla de un concepto.
> - **TIP (verde):** recomendación o mejora futura.
> - **IMPORTANT (morado):** regla estricta que no se debe romper.
> - **WARNING (amarillo):** error común o corrección importante.

---

## 1. Panorama General: ¿Cómo se conectan `Core`, `Shared` y `Modules`?

> [!WARNING]
> **Corrección amigable sobre `core` y `shared`:**  
> Es **correcto** que `core` (el motor/kernel) **nunca** debe importar pantallas, botones ni lógica de negocio de `modules/*` o `shared/ui/*`.  
> **Matiz importante:** en cualquier app limpia, las herramientas técnicas puras (como `logger`, `uuid`, `async-helper`) viven en **`core/`** (o en la base). Hoy en B.U.C.A. AI `logger.js` y `dom.js` están en `shared/utils/`, lo que obliga a `core` a mirar hacia `shared`. **Regla correcta a futuro:** mover utilidades puras a `core/utils/` y mantener una sola dirección de flechas: **`modules` → `shared` → `core`**.

```mermaid
flowchart TB
    subgraph Core["⚙️ CORE / KERNEL (src/core/) — El esqueleto y las pistas"]
        Kernel["Kernel (Arranque y Orden)"]
        Bus["EventBus (Mensajes entre módulos)"]
        CapReg["CapabilityRegistry (Servicios prestados)"]
        WidReg["WidgetRegistry (Huecos de UI en pantalla)"]
        ModBase["BaseModule (Esqueleto común)"]
        CoreUtils["core/utils (uuid, async, logger*)"]
    end

    subgraph Shared["🎨 SHARED (src/shared/) — Piezas visuales reutilizables"]
        UI["ui/primitives & templates (Botones, Modales, Cards)"]
        Layouts["ui/layouts (TopBar, Dock, MainLayout)"]
        Styles["styles/neural (Colores, tokens, L0 solid)"]
        ShUtils["shared/utils (formatters, haptics, security)"]
    end

    subgraph Modules["🧩 MODULES (src/modules/) — Cada negocio aislado"]
        Auth["auth (kind: view)"]
        Workspace["workspace (kind: hub)"]
        Business["business (kind: modal)"]
        Finance["finance (kind: modal)"]
        Profile["profile (kind: modal)"]
        Future["ia-connector (kind: service)"]
    end

    Modules --> Shared
    Modules --> Core
    Shared --> Core
    Core -.->|"❌ PROHIBIDO: importar negocio o vistas UI"| Modules
    Business -.->|"❌ PROHIBIDO: importar archivos de finance/auth"| Finance
```

> [!TIP]
> **¿Por qué existe `Base` + `Types` + `Extends`?**  
> Para **no repetir código**. Imagina construir casas:
> - **`Base` (`BaseModule`)**: son los **cimientos y tuberías** iguales para todas las casas (apagar timers, limpiar memoria, registrar eventos).
> - **`Types` (contratos / JSDoc + Zod)**: es el **plano oficial** que dice qué forma deben tener los datos y parámetros (`MODULE_METADATA`, `ModuleKind`, `ModuleStatus`).
> - **`Extends` (extensiones opcionales)**: son los **módulos extra** que solo enchufas si una casa los necesita (ej. `withCache` para guardar en IndexedDB, `withModal` si se abre en ventana flotante, `withSkills` si expone herramientas a IA, `withOffline` si soporta sin internet).

```mermaid
flowchart LR
    Base["🧱 BaseModule<br/>(Cimientos comunes:<br/>clear, abort, events, logs)"] --> ModA["auth (view)<br/>+ withRoutes"]
    Base --> ModB["finance (modal)<br/>+ withModal + withCache + withSkills"]
    Base --> ModC["workspace (hub)<br/>+ withRoutes + withWidgets"]
    Base --> ModD["connector (service)<br/>+ withCache + withOffline"]
    Types["📐 Types & Schemas<br/>(Contratos Zod + JSDoc)"] -.-> Base
    Ext["🔌 Extends<br/>(withModal / withCache /<br/>withSkills / withOffline)"] -.-> ModB
    Ext -.-> ModD
```

---

## 2. Tipos de Módulo (`kind`): Mejorando el concepto de "Satélite"

Antes usábamos la palabra *satélite* para `workspace`, pero resulta ambigua. En **UMCL v4.0** usamos **5 tipos cortos y claros**:

| `kind` | Qué es (explicado simple) | Ejemplo | ¿Tiene página/URL? | ¿Tiene modal? | ¿Expone herramientas? |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **`view`** | Pantalla completa con dirección URL propia (History API). | `auth` (`/auth/login`) | Sí | Opcional | Sí |
| **`hub`** | *(Antes "satélite")* Centro que **reúne y muestra** tarjetas/accesos de otros módulos **sin importarlos a la fuerza**. | `workspace` (`/workspace`) | Sí | Opcional | Sí |
| **`modal`** | Módulo que se abre en una **ventana flotante** (`ModalServiceV2`) encima de cualquier pantalla sin perder lo que hacías. | `profile`, `finance`, `business` | Opcional | Sí | Sí |
| **`widget`** | Pieza visual pequeña y enchufable que vive dentro de un `hub` (no tiene ruta ni modal propio). | futuros mini-paneles | No | No | Opcional |
| **`service`** | Módulo **invisible** (sin HTML propio) que solo procesa datos, conecta APIs o da herramientas a otros módulos/IA. | futuros conectores/IA | No | No | Sí |

> [!NOTE]
> **¿Una página (`page`) y un modal (`modal`) son lo mismo?**  
> **No.** Una **página** reemplaza el contenido principal y cambia la URL del navegador (`/workspace`, `/auth/login`). Un **modal** es una capa flotante encima de la página actual.  
> **Lo que SÍ comparten:** ambos usan el **mismo ciclo de vida** (`ModuleMount`, `ModuleBind`, `ModuleClear`) y deben liberar memoria al cerrarse o salir.

---

## 3. ¿Para qué sirve cada carpeta y archivo? (`services/` vs `logic/` y demás)

No todos los módulos necesitan las mismas carpetas vacías. La tabla distingue **obligatorio vs opcional** y explica en una frase **qué va dentro y qué NO va dentro**:

| Ruta dentro de `src/modules/[nombre]/` | ¿Qué va aquí? (Regla fácil) | ¿Qué **NO** va aquí? | `view` | `hub` | `modal` | `widget` | `service` |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `index.js` | **Puerta principal.** Exporta `MODULE_METADATA` y el controlador que conecta el módulo al Kernel. | HTML largo ni consultas SQL directas. | Oblig. | Oblig. | Oblig. | Oblig. | Oblig. |
| `constants/` | **Datos fijos:** `MODULE_METADATA`, enums, claves de caché y mensajes constantes. | Lógica ni funciones que llamen a red. | Oblig. | Oblig. | Oblig. | Oblig. | Oblig. |
| `types/` | **Contratos:** tipos JSDoc y formas de entrada/salida (evita suposiciones). | Implementaciones pesadas. | Recom. | Recom. | Recom. | Opc. | Oblig. |
| `schemas/` | **Validadores Zod v4** para revisar que los datos lleguen bien (ej. tasa > 0, RIF válido). | Manipulación del DOM. | Opc. | Opc. | Recom. | Opc. | Recom. |
| `services/` | **Mensajeros hacia afuera:** hablan con Supabase, APIs externas, IndexedDB, localStorage o RPCs. | HTML, CSS ni reglas de UI. | Oblig. | Opc. | Oblig. | Opc. | Oblig. |
| `logic/` | **El cerebro interno:** cálculos, reglas de negocio, controladores y máquinas de estado. | Llamadas `fetch` crudas (eso va en `services/`). | Oblig. | Oblig. | Oblig. | Opc. | Oblig. |
| `components/` | **Piezas visuales reutilizables** del propio módulo (tarjetas, formularios, subtabs). | Estilos inline ni lógica de base de datos. | Opc. | Oblig. | Oblig. | Oblig. | No |
| `pages/` | **Pantallas completas** conectadas a una URL del `Router`. | Lógica de otro módulo. | Oblig. | Oblig. | No | No | No |
| `templates/` | **Moldes HTML puros** (funciones que devuelven strings HTML seguros usando `escapeHTML`). | `addEventListener` ni `fetch`. | Opc. | Opc. | Opc. | Opc. | No |
| `styles/` | **SCSS local** del módulo usando tokens (`var(--...)`) y respeto a `[data-bne-perf="L0"]`. | Colores hex fijos sin token. | Opc. | Oblig. | Oblig. | Oblig. | No |
| `routes.js` | **Direcciones URL** del módulo y sus guardias (`requiresAuth`, `allowedRoles`). | Renderizado directo. | Oblig. | Oblig. | No | No | No |
| `extends/` | **Extensiones propias** opcionales cuando el módulo adapta un comportamiento de `BaseModule`. | Código duplicado del core. | Opc. | Opc. | Opc. | Opc. | Opc. |

> [!TIP]
> **`services/` vs `logic/` en una frase:**
> - **`services/`** = **trae y guarda datos** (Supabase, API BCV, IndexedDB). Si mañana cambias Supabase por otra base de datos, solo tocas `services/`.
> - **`logic/`** = **piensa y decide** (calcula impuestos, valida si puedes pulsar "Guardar", decide qué mostrar). No le importa de dónde vienen los datos.

---

## 4. Grafo de Ejemplo: Anatomía Interna de un Módulo (`finance`)

```mermaid
flowchart TD
    Kernel["⚙️ Kernel / ModuleLoader"] --> Index["finance/index.js<br/>(Puerta oficial)"]
    Index --> Meta["constants/finance.meta.js<br/>(MODULE_METADATA + estados)"]
    Index --> Ctrl["logic/rate-controller.js<br/>(Extiende BaseModule)"]
    Ctrl --> Ext["extends/ (withModal, withCache, withSkills)"]
    Ctrl --> Svc["services/finance-repository.js<br/>(Habla con Supabase / Forex)"]
    Svc --> Schema["schemas/rate-schema.js<br/>(Valida datos con Zod v4)"]
    Ctrl --> Comp["components/rate-modal/*<br/>(Interfaz visual)"]
    Comp --> Tpl["templates/*<br/>(HTML limpio con escapeHTML)"]
    Comp --> Css["styles/*<br/>(SCSS con tokens y L0)"]
    Ctrl --> Types["types/finance.types.js<br/>(Contratos JSDoc)"]
    Svc --> CoreApi["src/core/config/supabase.js"]
    Ctrl --> Bus["src/core/eventBus/"]
```

---

## 5. Hooks Globales del Ciclo de Vida: Prefijo Corto `Module*`

> [!NOTE]
> **¿Por qué `Module*` en vez de `onModule*` o `load-*`?**
> - `load-clear` contradice el significado de "cargar".
> - `onModuleRegisterSkills` es demasiado largo.
> - **`ModuleLoad`, `ModuleInit`, `ModuleData`, `ModuleRender`, `ModuleBind`, `ModuleSkills`, `ModulePause`, `ModuleResume`, `ModuleClear`** son **cortos, fáciles de leer y distintos** de cualquier función local (`render()`, `data()`, `clear()`).  
> - *(Nota técnica de estilo: aunque JS normalmente usa `camelCase` para métodos, el prefijo `Module*` en `PascalCase` se reserva **exclusivamente** para estos hooks universales del contrato `UMCL`, así cualquier humano o IA los reconoce al instante.)*

| # | Hook Global | ¿Obligatorio? | Dónde **SÍ** se usa | Dónde **NO** se usa | Ejemplo corto |
| :-: | :--- | :---: | :--- | :--- | :--- |
| 1 | `ModuleLoad()` | Sí | Importar el código del módulo (`eager` o `lazy`). | Hacer `fetch` de datos o tocar el DOM. | `await ModuleLoader.load('finance')` |
| 2 | `ModuleInit()` | Sí | Validar `MODULE_METADATA`, comprobar piezas compatibles y registrar `provides` (rutas / capacidades). | Renderizar HTML pesado. | `router.addRoutes(routes)` |
| 3 | `ModuleData(signal)` | Opc. | Traer datos con `AbortSignal`, validar con Zod y leer/guardar caché TTL. | Colgar `addEventListener`. | `await repo.getLatest(signal)` |
| 4 | `ModuleRender(target)` | Opc. | Pintar cascarón/HTML con `$mount` (no-op en `kind: 'service'`). | Llamar a Supabase directamente. | `$mount(target, html)` |
| 5 | `ModuleBind(signal)` | Sí | Conectar eventos `EventBus`, clicks `{ signal }`, observers y publicar widgets. | Duplicar lógica de cálculo. | `eventBus.on('finance:sync', fn)` |
| 6 | `ModuleSkills()` | Opc. | Publicar habilidades IA declarativas (solo si autenticado y `features.skills === 'active'`). | Exponer skills en login o sin Zod/RLS. | `SkillRegistry.add(def)` |
| 7 | `ModulePause()` | Opc. | Pausar timers/polling cuando la pestaña se oculta (`visibilitychange`). | Borrar los datos en pantalla. | `clearInterval(this._pollId)` |
| 8 | `ModuleResume()` | Opc. | Reactivar polling y revalidar caché TTL al volver a la pestaña. | Re-registrar listeners duplicados. | `this.ModuleData(signal)` |
| 9 | `ModuleClear()` | Sí | **Apagar todo:** `abort()`, timers, observers, `EventBus`, skills, widgets y DOM. | Dejar suscripciones vivas. | `this.abortController.abort()` |

---

## 6. Sistema "Puzzle": Activar/Desactivar Piezas sin Romper el Módulo (`features` y `compat`)

Para responder a tu idea de que un módulo nuevo pueda **existir aunque una pieza (como `ModuleSkills`) aún no esté lista o sea incompatible**, cada módulo declara sus piezas con un **estado explícito**:

| Estado | Significado | Qué hace el Kernel automáticamente |
| :--- | :--- | :--- |
| **`active`** | Listo y encendido. | Ejecuta el hook normalmente. |
| **`pending`** | Existe el hueco, aún en desarrollo. | Omite el hook **sin lanzar error** y registra aviso en `Logger.info`. |
| **`disabled`** | Apagado temporalmente (por config o flag). | No lo ejecuta; el resto del módulo funciona normal. |
| **`deprecated`** | Antiguo, será reemplazado. | Funciona, pero emite `Logger.warn` para planificar migración. |

### `MODULE_METADATA` Organizado por Áreas (preparado para crecer a futuro)

```javascript
export const MODULE_METADATA = {
    // 1. IDENTIDAD (Obligatorio hoy)
    id: {
        name: 'finance',
        serial: 'buca:mod:finance:9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        version: '1.2.0',
        contract: '4.0'
    },

    // 2. CLASIFICACIÓN Y ARRANQUE (Obligatorio hoy)
    runtime: {
        kind: 'modal',         // 'view' | 'hub' | 'modal' | 'widget' | 'service'
        boot: 'lazy',          // 'eager' | 'lazy' | 'idle'
        exposure: 'internal',  // 'private' | 'internal' | 'public' | 'ai'
        status: 'active'       // 'active' | 'pending' | 'disabled' | 'deprecated'
    },

    // 3. INTERRUPTORES POR PIEZA — El "Puzzle" (Opcional hoy, clave a futuro)
    features: {
        data: 'active',
        render: 'active',
        skills: 'pending',     // El Kernel lo salta sin romper el módulo
        offline: 'disabled',
        realtime: 'pending'
    },

    // 4. COMPATIBILIDAD (Opcional hoy, evita choques entre versiones)
    compat: {
        minCore: '1.2.0',
        deps: ['buca:mod:auth'],
        conflicts: []          // seriales o nombres incompatibles
    },

    // 5. SEGURIDAD DE NAVEGACIÓN (Obligatorio hoy — la real está en Supabase RLS)
    access: {
        auth: true,
        aal2: true,
        roles: []              // [] = cualquier usuario autenticado
    },

    // 6. PUERTOS — Qué ofrece y qué pide SIN imports cruzados (Obligatorio hoy)
    ports: {
        provides: {
            events: ['finance:rate_updated'],
            tools: ['finance.getCurrentRate', 'finance.calculateGap'],
            widgets: ['workspace:telemetry-strip'],
            skills: []         // vacío mientras features.skills === 'pending'
        },
        consumes: {
            events: ['auth:logout-success', 'business:selected'],
            tools: ['core.storage', 'core.telemetry']
        }
    },

    // 7. EXTENSIONES ENCHUFABLES (Opcional hoy — evita repetir código)
    extends: ['withModal', 'withCache'],

    // 8. ÁREAS FUTURAS (Reservadas para no romper módulos antiguos)
    future: {
        ai: { agentPolicy: 'read-only', maxCallsPerMin: 10 },
        telemetry: { sampleRate: 1, surface: 'rate-modal' },
        i18n: { namespace: 'finance', ready: false }
    }
};
```

> [!IMPORTANT]
> **Regla de oro para el futuro:** Si dentro de 1 año agregamos un área nueva (ej. `future.billing` o `future.workers`), los módulos viejos **no se rompen** porque el Kernel solo exige los bloques `id`, `runtime`, `access` y `ports`.

---

## 7. Grafo de Comunicación Real: Cómo `workspace` (`hub`) se conecta con los demás sin imports forzados

```mermaid
sequenceDiagram
    participant K as Kernel
    participant W as workspace (hub)
    participant B as EventBus / Registries (Core)
    participant F as finance (modal)
    participant Biz as business (modal)

    Note over K,Biz: Arranque: cada módulo se registra sin conocer a sus hermanos
    F->>B: ModuleInit(): registra widget 'workspace:telemetry-strip' y tool 'finance.getCurrentRate'
    Biz->>B: ModuleInit(): registra widget 'workspace:business-hub'

    Note over W,Biz: El usuario entra a /workspace
    W->>B: Solicita widgets para el slot 'workspace:telemetry-strip'
    B-->>W: Entrega descriptor del widget (sin import directo)
    W->>B: Emite evento 'finance:sync-rates'
    B->>F: Despacha a finance (ModuleData)
    F->>B: Emite 'finance:rate_updated'
    B-->>W: Actualiza tarjeta en pantalla

    Note over W,F: El usuario cambia de ruta (salir de /workspace)
    K->>W: ModuleClear()
    W->>B: Limpia listeners y desmonta widgets del hub
```

---

## 8. Qué cosas NUEVAS podríamos agregar en futuras fases (sin tocar nada todavía)

1. **`src/core/module/base-module.js`:** clase base oficial con los 9 hooks `Module*` + verificación automática de `features` (`active` / `pending` / `disabled`).
2. **`src/core/module/capability-registry.js`:** agenda central para llamar herramientas (`tools`) entre módulos sin imports cruzados.
3. **`src/core/module/widget-registry.js`:** agenda central para que `business` y `finance` publiquen tarjetas dentro de `workspace` (`hub`).
4. **`src/core/module/extensions/`:** piezas reutilizables (`withModal`, `withCache`, `withSkills`, `withOffline`, `withTelemetry`).
5. **Validador de arranque (`validateModuleMeta` con Zod v4):** si alguien crea un módulo nuevo con una carpeta mal puesta o sin `MODULE_METADATA`, el Kernel avisa claramente qué falta en consola de desarrollo.
6. **Compatibilidad de versiones:** impedir que un módulo con `minCore: '2.0.0'` se active en un Core `1.2.0`, dejándolo en modo seguro (`pending`/`disabled`) sin tumbar toda la app.

---

## 9. Plantilla Base Conceptual (`BaseModule` v4.0)

```javascript
import { Logger } from '@/shared/utils/logger.js';

export class BaseModule {
    constructor(meta) {
        this.meta = meta;
        this.abortController = new AbortController();
        this.subs = [];
        this.timers = new Set();
        this.observers = [];
        this.container = null;
        this._destroyed = false;
        this._paused = false;
    }

    isFeatureActive(name) {
        const state = this.meta?.features?.[name] ?? 'active';
        return state === 'active' || state === 'deprecated';
    }

    async ModuleLoad() {}
    async ModuleInit() {}
    async ModuleData(_signal) {}
    async ModuleRender(container) { this.container = container; }
    async ModuleBind(_signal) {}
    async ModuleSkills() {}
    ModulePause() { this._paused = true; }
    ModuleResume() { this._paused = false; }

    ModuleClear() {
        this._destroyed = true;
        this.abortController.abort();
        for (const id of this.timers) { clearTimeout(id); clearInterval(id); }
        this.timers.clear();
        for (const obs of this.observers) { try { obs?.disconnect?.(); } catch { /* ignore */ } }
        this.observers = [];
        for (const unsub of this.subs) { try { unsub?.(); } catch { /* ignore */ } }
        this.subs = [];
        this.container?.replaceChildren();
        this.container = null;
        Logger.info({ layer: 'MODULE', role: 'CLASS', target: this.meta.id.name, message: 'ModuleClear completado.' });
    }
}
```
