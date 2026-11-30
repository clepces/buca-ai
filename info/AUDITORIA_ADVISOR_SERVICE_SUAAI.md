# AUDITORÍA DE ADVISOR SERVICE — Servicio Unificado de Asesores y Alertas Inteligentes (SUAAI)

**Fecha:** 2026-11-29  
**Alcance:** Auditoría estricta de UI, UX, IxD, lógica de negocio, estado, atajos de teclado y migración Legacy → SUAAI (`AdvisorService`) **sin modificación de código fuente**.  
**Estado:** Solo lectura y diagnóstico técnico verificado en código.

---

## 1. Resumen Ejecutivo de Hallazgos Críticos

| # | Área / Componente | Severidad | Causa Raíz Verificada |
|---|---|---|---|
| 1 | Nav lateral colapsada (`ui-modal__nav-card`) | **Alta (UI)** | `_ui-modal-body-footer.scss` solo oculta `.ui-modal__nav-label` en `data-nav-collapsed="true"`, dejando visible `.ui-modal__nav-card`, `.ui-modal__nav-header` y `.ui-modal__nav-section` dentro de `width: 58px`, provocando desbordamiento y scrollbar. |
| 2 | Botón Actualizar (`#btn-advisors-refresh`) | **Crítica (UI/UX)** | `ModalRenderer.setLoading(true)` oculta `#ui-modal-content` y muestra `#ui-modal-skeleton`, el cual está ubicado **antes** de `#ui-modal-nav` en `index.html` dentro de un contenedor `display: flex`, desplazando el nav lateral hacia la derecha y dejando la vista en blanco. |
| 3 | Botón de colapso + Card informativa en Template | **Media (UI/Arch)** | `ModalNavController` no renderiza título junto al botón de colapso ni soporta una propiedad estructurada `body.navCard`; actualmente `advisors-modal.js` inyecta HTML y `style` inline en `navHeaderHtml`. |
| 4 | Vista "Todos los Asesores" | **Media (UX/Producto)** | `'all'` solo aplica `filterFn: () => true` y muestra la misma tabla genérica; carece de vista resumen con métricas por dominio y bloque de IA deshabilitado/escala de grises. |
| 5 | Pestañas con 0 items, botones sin diseño y atajos | **Crítica (Lógica/UI)** | 1) `advisors-modal.js:70-73` fuerza fallback a otra pestaña si `counts[state.sevTab] === 0`, impidiendo visitar Errores/Advertencias vacíos. 2) `.btn-outline` / `.btn-ghost` quedan sin borde visible por cascada y `--border-glass` en modo claro. 3) `Ctrl+L` no está implementado y el foco se pierde tras `$mount` rompiendo atajos `1/2/3/R//`. |
| 6 | Datos hardcodeados en cliente | **Alta (Arquitectura)** | `advisor-data.js` (`buildSystemDiagnostics`) inyecta 3 hallazgos locales fijos en memoria aunque `public.notifications` en Supabase esté vacía. |
| 7 | Panel derecho de detalle y Notificaciones | **Alta (IxD/Legacy)** | `TopBar.js` y `SharedActions.js` siguen apuntando a `#panel-notifications` (`NotificationTray`), que ya no existe en `topbar-template.js` (reemplazado por `#panel-advisor`). Además, acciones de resolución en detalle reemplazan el singleton `#ui-modal-root` cerrando `AdvisorsModal`. |
| 8 | Iconos y Tooltips | **Media (Accesibilidad)** | Múltiples botones de acción en `advisors-modal.js`, `advisors-table-view.js` y los ítems de navegación colapsados en `modal-nav-controller.js` carecen de `data-tooltip`. |
| 9 | Migración Legacy vs SUAAI | **Alta (Deuda Técnica)** | Existen 8+ emisores usando formato legacy plano en `notifications:push` sin `metadata` SUAAI, además de alias/archivos huérfanos (`NotificationService.js`, `NotificationsPanel.js`, `NotificationTray.js`). |

---

## 2. Auditoría Detallada por Punto

### Punto 1: Barra de navegación colapsada y `.ui-modal__nav-card` (Desbordamiento y Scrollbar)

**Evidencia en código:**
- `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss` (líneas 19-33):
  - `.ui-modal__nav` tiene `width: 210px; overflow-y: auto;`.
  - Cuando `data-nav-collapsed="true"`, solo aplica `width: 58px;` y `.ui-modal__nav-label { display: none; }`.
- `src/shared/ui/services/modal/modal-nav-controller.js` (líneas 57-58):
  - Renderiza `<div class="ui-modal__nav-header">${body.navHeaderHtml}</div>` y `<div class="ui-modal__nav-section">...</div>`.
- `src/shared/ui/components/advisors/advisors-modal.js` (líneas 220-229):
  - Inyecta `.ui-modal__nav-card` dentro de `navHeaderHtml` con `style="background: var(--surface-glass);"` inline.

**Diagnóstico:**
1. Al colapsar a `58px`, `.ui-modal__nav-header`, `.ui-modal__nav-card`, `.ui-modal__nav-section` y los `.badge` de cada `.ui-modal__nav-item` permanecen visibles, excediendo los `58px` de ancho y generando scrollbar horizontal/vertical anómalo.
2. El estilo inline `style="background: var(--surface-glass);"` en `advisors-modal.js:221` rompe la estandarización SCSS y no contempla fallback explícito para `[bne-perf="L0"]` (BNE-RULE-001) en caso de aplicarse desenfoque.

**Solución estructural requerida (para implementación futura):**
- En `_ui-modal-body-footer.scss` bajo `&[data-nav-collapsed="true"]`:
  - Ocultar `.ui-modal__nav-header`, `.ui-modal__nav-card`, `.ui-modal__nav-section` y `.ui-modal__nav-item .badge` (`display: none;`).
  - Aplicar `overflow-x: hidden;` en `.ui-modal__nav` y centrar `.ui-modal__nav-item` / `.ui-modal__nav-toggle` (`justify-content: center; padding-inline: 0;`).
- Mover los estilos de `.ui-modal__nav-card` al SCSS de `ui-modal` eliminando el `style` inline.

---

### Punto 2: Botón "Actualizar" (`#btn-advisors-refresh`) — Desaparición de UI y desplazamiento del Nav a la derecha

**Evidencia en código:**
- `index.html` (líneas 464-472):
  ```html
  <div class="ui-modal__body" id="ui-modal-body" data-loading="false">
      <div class="ui-modal__skeleton" id="ui-modal-skeleton" aria-hidden="true" hidden></div>
      <aside class="ui-modal__nav" id="ui-modal-nav" ...></aside>
      <main class="ui-modal__content" id="ui-modal-content"></main>
  </div>
  ```
- `src/shared/ui/services/modal/modal-renderer.js` (líneas 138-155):
  - `setLoading(true)` ejecuta `skeletonEl.hidden = false; contentEl.hidden = true;`.
- `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss` (líneas 5-10 y 90-105):
  - `.ui-modal__body` es `display: flex;`.
  - `.ui-modal__skeleton` tiene `flex: 1 1 auto;`.
- `src/shared/ui/components/advisors/advisors-modal.js` (líneas 123-130):
  - Al hacer clic en `#btn-advisors-refresh`, invoca `modalCtx?.setLoading(true)` antes de `await AdvisorService.loadRemoteNotifications()`.

**Diagnóstico:**
1. **Desplazamiento del nav a la derecha:** `#ui-modal-skeleton` está declarado **antes** que `#ui-modal-nav` en `index.html`. Al hacerse visible con `flex: 1 1 auto` mientras `#ui-modal-content` se oculta, el skeleton ocupa todo el espacio izquierdo y empuja `#ui-modal-nav` al extremo derecho.
2. **Desaparición de la interfaz:** Ocultar `#ui-modal-content` durante un refresh incremental destruye visualmente las pestañas, toolbar y tabla, dejando solo 3 líneas tenues (`var(--hover-glass)`) del skeleton.

**Solución estructural requerida:**
1. En `index.html` (y respetando `nav-left` / `nav-right`), `#ui-modal-skeleton` debe ubicarse **después** de `#ui-modal-nav` (junto a `#ui-modal-content`) para que el contenedor flex nunca reordene la barra lateral.
2. En `advisors-modal.js`, `#btn-advisors-refresh` **no debe** usar `modalCtx.setLoading(true)` de pantalla completa al refrescar; debe aplicar estado de carga local en el botón (`setButtonLoading(refreshBtn, true, 'Actualizando...')` / animación de giro en el icono) manteniendo visible la UI actual mientras llegan los datos.

---

### Punto 3: Título en barra lateral colapsable y Card Informativa en Plantilla Global de Modal

**Evidencia en código:**
- `src/shared/ui/services/modal/modal-nav-controller.js` (líneas 51-58):
  - `toggleBtn` solo contiene `<i class="bi bi-layout-sidebar"></i>` sin etiqueta de título (ej. `"Asesores"`).
  - `navHeaderHtml` es un slot HTML libre sin estructura estándar.

**Diagnóstico:**
- Comparado con la referencia de Supabase, falta una cabecera superior en `.ui-modal__nav` que combine el título de la sección (ej. `Asesores` o `body.navTitle`) con el botón de colapso, y un componente declarativo en plantilla para que cualquier modal pueda mostrar tarjetas informativas/novedades de forma uniforme.

**Solución estructural requerida:**
- Extender `ModalNavController.setup()` para aceptar:
  - `body.navTitle` (string): renderizado junto a `.ui-modal__nav-toggle` dentro de `.ui-modal__nav-top` (ocultando el texto cuando `data-nav-collapsed="true"` y actualizando `aria-expanded` / `data-tooltip`).
  - `body.navCard` (objeto opcional `{ badge, icon, title, description, version, actionLabel, action }` además de retrocompatibilidad con `navHeaderHtml`), renderizado con clases `.ui-modal__nav-card` estilizadas en `_ui-modal-body-footer.scss`.

---

### Punto 4: Mejora de la vista "Todos los Asesores" (Métricas + Bloque IA Disabled/Grises)

**Evidencia en código:**
- `src/shared/ui/components/advisors/advisors-modal.js` (línea 17):
  - `{ id: 'all', label: 'Todos los Asesores', icon: 'bi-grid-1x2', filterFn: () => true }`
  - `renderPanel` renderiza exactamente la misma vista tabular (`renderAdvisorsView`) sin métricas agregadas ni resumen por categoría.

**Diagnóstico:**
- La vista `'all'` no aporta valor ejecutivo ni diagnóstico consolidado; duplica la tabla de las subcategorías.

**Solución estructural requerida:**
- En `advisors-modal.js` / nueva vista modular `advisors-overview-view.js` (respetando límite de 300 líneas por archivo):
  - Mostrar tarjetas de resumen por categoría (**Salud**, **Seguridad**, **Rendimiento**) con conteos de Errores / Advertencias / Información y acceso directo a cada vista.
  - Mostrar métricas operativas reales derivadas de la sesión/estado (nivel MFA AAL1/AAL2, perfil gráfico BNE, estado de sincronización Supabase y total no leídos).
  - Incluir un panel dedicado de **"Análisis Predictivo BUCA AI"** en estado `disabled` y escala de grises (`filter: grayscale(1); opacity: 0.65; cursor: not-allowed;`), claramente etiquetado como *Próximamente*, sin llamadas falsas a API.

---

### Punto 5: Pestañas con 0 elementos, diseño de botones (Filtro, Actualizar, Exportar, Bitácora) y atajos de teclado

**Evidencia en código:**
1. **Navegación bloqueada en pestañas vacías (`advisors-modal.js:70-73`):**
   ```js
   if (counts[state.sevTab] === 0) {
       const fallback = ['errors', 'warnings', 'info'].find(k => counts[k] > 0);
       if (fallback) state.sevTab = fallback;
   }
   ```
   **Bug confirmado:** Cada vez que el usuario hace clic en `Errores` o `Advertencias` (cuando tienen `0` elementos y `Información` tiene `> 0`), `renderPanel()` sobreescribe `state.sevTab` hacia `'info'`, haciendo imposible navegar a pestañas vacías.
2. **Empty State genérico (`advisors-table-view.js:105-111`):**
   - No diferencia el mensaje según la pestaña activa (`No se detectaron errores`, `No se detectaron advertencias`, `Sin sugerencias informativas`).
3. **Botones sin diseño UI (`advisors-table-view.js:50-75`, `advisors-modal.js:60`, `_buttons.scss:20`, `_elements.scss:61-79`):**
   - `renderButton` usa `variant: 'outline'` (clase `.btn-outline`) y `variant: 'ghost'` (clase `.btn-ghost`).
   - `_buttons.scss` define `.btn { border: 1px solid transparent; }` y solo estiliza `.btn-primary` y `.btn-ghost` (no `.btn-outline`). `.btn-outline` en `_elements.scss` usa `border: 1px solid var(--border-glass)`, que en modo claro sobre `--surface-solid` es casi imperceptible o queda anulado por `.btn`, viéndose los botones sin borde ni contraste (como en la captura 5).
   - Además, los `<kbd class="cmd-kbd">` dentro de `.advisors-sev-tab` (`1`, `2`, `3`) visualmente se confunden con badges numéricos junto al título de la pestaña.
4. **Atajos de teclado inoperativos:**
   - `Ctrl + L` (mostrado en `Bitácora (Ctrl+L)` en `advisors-modal.js:60` y `topbar-template.js:104`): **no existe listener** ni en `KeyboardShortcuts.js` ni en `advisors-modal.js`.
   - Otros atajos anunciados en `topbar-template.js` (`Ctrl+B`, `Ctrl+/`, `Ctrl+.`, `Ctrl+I`, `Ctrl+,`) tampoco están registrados en `KeyboardShortcuts.js` (que solo maneja `Escape` y `Ctrl+K`).
   - En `advisors-modal.js:265-277`, los atajos `1`, `2`, `3`, `/`, `R` están en `$on(ctx.modalEl, 'keydown', ...)`. Al llamar `$mount(panel, ...)` en `renderPanel()`, si el elemento enfocado estaba dentro de `panel`, se destruye y el foco cae a `document.body` (fuera de `ctx.modalEl`), dejando los atajos muertos hasta que el usuario vuelva a hacer clic dentro del modal.

**Solución estructural requerida:**
- Eliminar el auto-fallback incondicional de `state.sevTab` dentro de `renderPanel()` (aplicarlo solo al inicializar o cambiar de categoría si se desea, nunca tras un clic en `[data-sev-tab]`).
- Diferenciar el empty state por `activeSeverityTab` manteniendo el encabezado de tabla o un estado vacío limpio estilo Supabase.
- Corregir estilos de `.btn-outline` y `.btn-ghost` en `_buttons.scss` / `_ui-primitives.scss` usando `var(--border-subtle)` sólido/contrastado con estados `:hover` y `:focus-visible`.
- Implementar `Ctrl+L` y los atajos globales en `KeyboardShortcuts.js`, y restaurar el foco dentro de `ctx.modalEl` tras re-renderizar `panel` (o escuchar atajos del modal en `document` mientras `modalServiceV2.isOpen('advisors-modal')`).

---

### Punto 6: Datos hardcodeados en cliente vs Base de Datos vacía y mejoras UI/UX/IxD

**Evidencia en código:**
- `src/shared/ui/components/header/advisor-data.js` (líneas 54-127):
  - `buildSystemDiagnostics(session)` crea 3 registros estáticos en memoria: `sys-mfa-status`, `sys-tenant-isolation`, `sys-bne-perf`.
  - `buildLiveAdvisors()` siempre hace `return [...remoteItems, ...systemItems];`.

**Diagnóstico:**
- Aunque la tabla `public.notifications` en Supabase esté completamente vacía, la UI siempre muestra 3 registros (2 marcados como `ARCHIVADO` en Salud/Rendimiento y 1 en Seguridad), distorsionando los contadores y la percepción de que los datos provienen de la base de datos.
- Además, la mezcla de datos remotos (`isRemote: true`) con datos locales (`isRemote: false`) provoca que botones como `Archivar` solo aparezcan en unos sí y en otros no, y que el contador de `Archivar leídos` en el footer difiera del total visible en tabla.

**Solución estructural requerida:**
- Separar claramente la telemetría local del cliente (mostrarla en las métricas de la vista **"Todos los Asesores"** o bajo una sección explícita de **"Estado del Entorno Local"**) y dejar las pestañas de la tabla alimentadas **exclusivamente** por hallazgos reales de `AdvisorService` / Supabase (`public.notifications` o RPCs de diagnóstico en BD), mostrando el empty state real cuando la BD está vacía.
- Unificar iconografía (`bi-exclamation-octagon-fill`, `bi-exclamation-triangle-fill`, `bi-info-circle-fill` consistentes entre tabs, filas y panel de detalle) y corregir pluralización en `advisors-table-view.js:45` (`t.unit.replace(/e?s$/, '')` produce `"error"` bien, pero `"informacion"`/`"sugerencia"` requiere mapa explícito `{ singular, plural }`).

---

### Punto 7: Panel derecho de detalle y panel de Notificaciones

**Evidencia en código:**
- `src/shared/ui/components/advisors/advisors-table-view.js` (líneas 149-211): `renderAdvisorDetailPane(adv)`
- `src/shared/ui/components/advisors/advisors-modal.js` (líneas 155-186)
- `src/shared/ui/components/header/advisor-panel.js` y `advisor-panel-view.js`
- `src/shared/ui/layouts/components/TopBar.js` (líneas 4, 122-143)
- `src/shared/ui/services/shared-actions.js` (líneas 7, 21-24)

**Diagnóstico:**
1. **Colisión de modales en acciones de resolución:** En `renderAdvisorDetailPane`, los botones `Consultar Asistente` (`data-action="ui:open_ai_assistant"`) y el botón de resolución (`data-action="${adv.resolveAction}"`, ej. `ui:open_activity_log`, `profile:open`) invocan otros modales sobre el **único** `#ui-modal-root` de `ModalServiceV2`, lo que cierra y reemplaza abruptamente `AdvisorsModal` sin mecanismo de retorno.
2. **Enlace "Más información" stub:** En `advisors-modal.js:183-185`, `.btn-advisors-docs-link` solo dispara un `notifyHeader('info', ...)` en lugar de abrir documentación contextual (`ui:open_docs` o panel lateral).
3. **Panel de notificaciones derecho en TopBar roto/desconectado:** `topbar-template.js:97-103` renderiza `AdvisorPanel` (`#panel-advisor`), pero `TopBar.js:127-133` sigue buscando `$id('panel-notifications')` para montar `NotificationTray.render(notifications)`. Como `#panel-notifications` ya no se renderiza en el header, `TopBar.syncNotifications()` no actualiza el panel y `SharedActions` (`notifications:filter_tab`) opera sobre un nodo inexistente.

**Solución estructural requerida:**
- Implementar soporte de navegación/retorno o vista embebida en `ModalServiceV2` cuando se lanza `AuditTerminalModal` / `AICopilotModal` desde `AdvisorsModal` (o abrir un drawer secundario sin destruir `#ui-modal-root`).
- Eliminar el código muerto de `#panel-notifications` / `NotificationTray` en `TopBar.js` y `SharedActions.js` (o unificar definitivamente todo en `AdvisorPanel` + `AdvisorService`).

---

### Punto 8: Iconos y Tooltips faltantes en la UI

**Evidencia en código:**
- `src/shared/ui/services/tooltip-service.js` delega sobre `[data-tooltip]` y `[title]`.

**Elementos auditados sin `data-tooltip`:**
- `modal-nav-controller.js:61-72`: Los botones `.ui-modal__nav-item` **no tienen** `data-tooltip` ni `title`, por lo que al colapsar el menú lateral (`58px`) el usuario solo ve iconos sin saber qué categoría representa cada uno.
- `advisors-table-view.js`:
  - `#btn-advisors-filter` (Filtro)
  - `#btn-advisors-export` (Exportar)
  - `#btn-advisors-close-detail` (solo `aria-label`, sin `data-tooltip`)
  - `#btn-advisors-prompt-menu` (solo `aria-label`, sin `data-tooltip`)
  - `#btn-advisors-archive-one` (sin `data-tooltip`)
  - Botón `Consultar Asistente`, botón de resolución y `.btn-advisors-docs-link`
- `advisors-modal.js`:
  - `#btn-advisors-docs` (Docs en header)
  - `#btn-advisors-mark-all` (Archivar leídos)
  - `auditBtn` (`Bitácora (Ctrl+L)`) y `closeBtn` (`Cerrar`) en el footer.

---

## 3. Auditoría de Migración: Servicios Legacy de Notificaciones vs `AdvisorService` (SUAAI)

### 3.1 Estado del Servicio Central (SUAAI)
- **`src/core/services/AdvisorService.js`**: **ACTIVO** como servicio principal. Inicializado en `Kernel.boot()` (`src/core/kernel.js:89`).
  - Maneja eventos `notifications:push` y `advisors:push`.
  - Persiste en `public.notifications` con paginación `.range()` y fallback si no existe el RPC `mark_notification_read`.
  - Emite `ui:notification_hud` hacia `HUDFeedbackManager` y `notifications:updated` hacia la UI.

### 3.2 Inventario de Archivos y Referencias Legacy (Pendientes de limpieza o migración)

#### A. Wrappers, Alias y Archivos Legacy
| Archivo | Línea(s) | Estado | Detalle |
|---|---|---|---|
| `src/core/services/NotificationService.js` | 1-7 | **Legacy Bridge** | Archivo puente `@deprecated` que re-exporta `AdvisorService` como `NotificationService`. |
| `src/core/services/AdvisorService.js` | 289 | **Legacy Alias** | `export const NotificationService = AdvisorService;` |
| `src/shared/utils/logger.js` | 49 | **Legacy Metadata** | Mantiene `NotificationService` en el mapa de scopes de logging. |
| `src/shared/ui/components/header/NotificationsPanel.js` | 1-54 | **Legacy Huérfano** | Componente antiguo `#panel-notifications`; no es importado ni renderizado por `TopBar` ni `topbar-template`. |
| `src/shared/ui/components/notifications/NotificationTray.js` | 1-195 | **Legacy Desconectado** | Usado en `TopBar.js:132` y `SharedActions.js:22`, pero `#panel-notifications` ya no existe en el DOM del header (`topbar-template.js` usa `AdvisorPanel`). |
| `src/shared/ui/layouts/components/TopBar.js` | 4, 127-133 | **Migración Parcial** | Importa `AdvisorService` (línea 8), pero `syncNotifications()` aún intenta montar `NotificationTray` en `#panel-notifications`. |
| `src/shared/ui/services/shared-actions.js` | 7, 21-24 | **Migración Parcial** | Listener `notifications:filter_tab` llama a `NotificationTray.setActiveTab()` y `Header.syncNotifications()`. |
| `src/core/engine/services/HUDFeedbackManager.js` | 28, 37 | **Bridge Legacy** | Mantiene listeners `buca:notification` y `UI:NOTIFICATION_PUSH` en `window` además de `ui:notification_hud` en `eventBus`. |

#### B. Emisores de Eventos: Quién ya usa SUAAI vs Quién sigue en formato Legacy

1. **Ya migrado al formato enriquecido SUAAI (con `metadata` estructurada):**
   - `src/core/services/ActionDispatcher.js` (líneas 68-78 y 88-98): Incluye `metadata: { categoryKey, entity, entityIcon, issue }`.
   - `src/core/services/AdvisorService.js` (línea 271): `sendOTP` emite `advisors:push`.

2. **Pendientes de migración (emiten `notifications:push` con payload legacy `{ title, message, type }` sin `metadata`):**
   - `src/core/api/BaseClient.js` (líneas 116, 126) — Errores de red/timeout HTTP.
   - `src/core/services/advisor-email.js` (línea 45) — Emite `advisors:push` pero sin `metadata`.
   - `src/modules/business/BusinessWizardController.js` (línea 212) — Creación de comercio.
   - `src/modules/business/index.js` (línea 34) — Selección de unidad comercial.
   - `src/modules/finance/controllers/RateController.js` (líneas 205, 212) — Actualización/error de tasa ERP.
   - `src/modules/finance/controllers/RateTabsBinder.js` (líneas 99, 113, 120) — Configuración y prueba de API de tasas.
   - `src/modules/profile/logic/profile-worker-controller.js` (línea 281) — Acciones de perfil/worker.
   - `src/modules/workspace/components/WorkspaceNavRibbon.js` (línea 68) — Sincronización de datos.
   - `src/shared/ui/services/shared-actions.js` (línea 67) — Registro de feedback.

**Impacto de no migrar estos emisores:**
En `advisor-data.js:23-52` (`mapNotificationToAdvisor`), toda notificación sin `metadata` recibe valores genéricos (`category: 'Sistema'`, `entity: 'Notificación de Cuenta'`, `categoryKey: 'Health'` o `'Security'`), contaminando la clasificación de Salud, Seguridad y Rendimiento en el Centro de Asesores y perdiendo la acción de resolución contextual (`resolveAction`, `resolveLabel`).

---

## 4. Plan de Acción Recomendado (Orden de Ejecución para Fase de Corrección)

1. **Modal Shell & Nav (`index.html`, `_ui-modal-body-footer.scss`, `modal-nav-controller.js`):**
   - Mover `#ui-modal-skeleton` después de `#ui-modal-nav` en `index.html`.
   - Ocultar `.ui-modal__nav-header`, `.ui-modal__nav-card`, `.ui-modal__nav-section` y `.badge` cuando `data-nav-collapsed="true"`, añadiendo `data-tooltip` a `.ui-modal__nav-item`.
   - Incorporar `body.navTitle` y `body.navCard` nativos en `ModalNavController`.
2. **Advisors Modal (`advisors-modal.js`, `advisors-table-view.js`, `_advisors-modal.scss`, `_buttons.scss`):**
   - Quitar `modalCtx.setLoading(true)` en `#btn-advisors-refresh` y usar loading local en el botón.
   - Eliminar el auto-fallback de `state.sevTab` en `renderPanel` para permitir navegar a pestañas vacías con empty state contextual estilo Supabase.
   - Corregir contraste/bordes de `.btn-outline` y `.btn-ghost`, diferenciar `<kbd>` de contadores, y completar `data-tooltip` en todos los botones.
   - Mejorar vista `"Todos los Asesores"` con métricas reales + módulo IA en escala de grises/disabled.
   - Separar `buildSystemDiagnostics` de los registros persistidos en Supabase para no falsificar datos cuando la BD está vacía.
3. **Atajos y Limpieza Legacy (`KeyboardShortcuts.js`, `TopBar.js`, `SharedActions.js`, módulos emisores):**
   - Registrar `Ctrl+L` y los atajos anunciados en `topbar-template.js`; asegurar persistencia de foco tras re-render en `AdvisorsModal`.
   - Retirar `NotificationsPanel.js`, referencias muertas a `NotificationTray` en `TopBar.js` / `SharedActions.js`, y enriquecer con `metadata` SUAAI los 9 emisores pendientes.
