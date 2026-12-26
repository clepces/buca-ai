# 🧠 BENE (Balanced Effect Neural Engine)
## Motor Neuronal de Efecto Equilibrado

> **Ecosistema:** B.U.C.A. AI  
> **Área:** Motor Gráfico, Telemetría de Hardware y Orquestación de Efectos Visuales  
> **Estado:** Transición — BENE v5 desactivado temporalmente (modo base sólido `data-bne-perf="L0"`) rumbo a v6.0.0

---

## 🌟 Visión y Filosofía

El nombre **BENE (Balanced Effect Neural Engine) — Motor neuronal de efecto equilibrado** — encarna la filosofía y el salto arquitectónico de la plataforma: deja de ser un motor meramente reactivo y acoplado a un único estilo de diseño visual para convertirse en un **orquestador de efectos agnóstico y equilibrado**, capaz de gobernar múltiples lenguajes de diseño visual sin sacrificar ciclos de rendimiento en el dispositivo del usuario.

```mermaid
flowchart LR
    A["Hardware & Telemetría<br/>(FPS / Batería / Memoria / CPU)"] --> B["BENE Orquestador<br/>(Cálculo Paramétrico)"]
    B --> C["Atributo Oficial<br/>(data-bne-perf)"]
    C --> D["Renderizado Nativo GPU<br/>(CSS Puro / Cero Overhead JS)"]
```

---

## 📚 Índice de Versiones Documentadas

| Versión | Denominación | Estado | Documentación |
|---|---|:---:|---|
| **v5.3.0** | **BNE Legacy (Production Core)** | 🟢 Activa en `/src/core/engine` | [Documentación v5.3.0](./5.3.0/README.md) |
| **v5.5.0** | **BNE Legacy (Última `data-*` exclusiva)** | 📋 Planificada | — |
| **v5.5.1 — v5.9.9** | **BNE Transición (`bene-*` + `data-*` dual)** | 🔄 Transición | [Tabla de Migración](./attribute-migration.md) |
| **v6.0.0** | **BENE Next-Gen (Agnostic Orchestrator)** | 🧪 Etapa de Investigación | [Documentación v6.0.0](./6.0.0/README.md) |

> [!NOTE]
> Para el mapeo detallado de atributos legacy (`data-buca-perf`, `data-theme`) al atributo oficial actual (`data-bne-perf`), consulte la [Tabla de Migración de Atributos](./attribute-migration.md) y el [Inventario Global de Migración (`v5.3.*` – `v6.0.0`)](./migration-inventory.md).
> Accesibilidad: `_variables.scss` aplica `@media (prefers-reduced-transparency: reduce)` desactivando `backdrop-filter` y usando `var(--surface-solid)`.

---

## 🔑 Pilares Fundamentales de la Evolución a BENE v6.0.0

1. **Motor Agnóstico de Múltiples Efectos (`bene-effect`):** Soporte declarativo para alternar entre *Glassmorphism*, *Neumorphism*, *Neubrutalism*, *Claymorphism*, *Bento Grid*, etc., sin alterar la lógica de negocio.
2. **Desacoplamiento Radical:** Separación estricta entre el CSS Base estructural y las hojas de efectos modulares.
3. **Cero Carga de JavaScript en Degradación:** JavaScript se limita exclusivamente a calcular la telemetría y emitir atributos semánticos en el nodo raíz; el motor CSS nativo se encarga de la degradación a 60 FPS estables.
4. **Inteligencia Ambiental y Contraste Automático:** Evaluación dinámica de contraste y legibilidad con transiciones suaves en todos los perfiles, incluido el perfil de supervivencia `L0 Eco`.
