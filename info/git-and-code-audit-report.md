# Auditoría Integral Git, Dependabot y Cambios Pendientes — B.U.C.A. AI

- **Fecha:** 2026-12-10
- **Rama actual:** `feature/business-erp-fiscal` (`a91c522`, `[ahead 1]` respecto a `origin/feature/business-erp-fiscal`)
- **Rama principal local (`main`):** `43e6ce9` (`[behind 10]` respecto a `origin/main` `7da1fcb`)
- **Estado del Working Tree:** 16 archivos modificados sin stage (`M`) + 6 elementos sin seguimiento (`??`)

---

## 1. Resumen de Validaciones Técnicas (Estado Actual)

| Verificación | Comando | Resultado | Detalle |
| :--- | :--- | :---: | :--- |
| **ESLint (JS)** | `npm run lint:js` | ⚠️ 0 errores, 1 warning | `topbar-template.js:22` (`bizCount` sin usar) |
| **Stylelint (SCSS)** | `npm run lint:css` | ❌ 4 errores | `_huds.scss:10, 28, 35, 71` |
| **Type Check** | `npm run type-check` | ✅ 0 errores | `tsc --project jsconfig.json --noEmit` |
| **Unit Tests** | `npm test` | ❌ 110/111 (1 fallo) | `tests/kernel-lifecycle.test.js:165` |
| **Vite Build** | `npm run build` | ✅ Exitoso (5.58s) | 373 módulos compilados en `dist/` |

---

## 2. Problemas Detectados en Cambios Pendientes

### [P-01] Regresión en `AdvisorService.init()` rompe test de ciclo de vida
- **Ubicación:** `src/core/services/AdvisorService.js#L45-L52`
- **Descripción:** Al suscribir `sessionState.subscribe(...)` dentro de `init()`, el callback se ejecuta de forma síncrona con el estado actual. Cuando `state.user?.uid` es `null` (ej. antes de login o en tests unitarios), entra en la rama `else { this._emitUpdated(); }`, emitiendo `notifications:updated` de inmediato durante `init()`. Esto rompe `tests/kernel-lifecycle.test.js:165` (*"No debe emitir notifications:updated tras destroy()"*) y genera emisiones espurias ante cualquier cambio no relacionado de `sessionState`.

> **Cuadro de Diálogo — P-01**
> - **Nota / Apuntes:** El patrón original de `AdvisorService` solo emitía `notifications:updated` cuando terminaba `loadRemoteNotifications()` o al mutar notificaciones.
> - **Sugerencia / Opinión / Idea:** Guardar el último `uid` evaluado y solo reaccionar en `sessionState.subscribe` cuando `uid` cambia realmente (`uid !== this._lastLoadedUid`).
> - **Solución (sin efectos colaterales):** Eliminar la rama `else { this._emitUpdated(); }` o limitarla a cuando `uid` pasa de un usuario autenticado a `null` tras haber tenido datos cargados, verificando `this._initialized`.

---

### [P-02] Vulnerabilidad XSS y fuga de listeners en `HUDFeedbackManager.js`
- **Ubicación:** `src/core/engine/services/HUDFeedbackManager.js#L33-L39` y `L98-L99`
- **Descripción:**
  1. `options.title` y `options.message` se interpolan directamente en HTML sin `escapeHTML()`. Dado que `advisor-realtime.js` reenvía `title`/`message` de `public.notifications` y `ActionDispatcher.js` inyecta el atributo `data-action`, un payload malicioso puede ejecutar HTML/JS arbitrario.
  2. Los dos `eventBus.on(...)` dentro de `import(...).then(...)` no guardan su función de limpieza ni se desuscriben en `destroy()`. Además, `new LocalDriver()` se instancia repetidamente en `_loadPosition()` y `setPosition()`.

> **Cuadro de Diálogo — P-02**
> - **Nota / Apuntes:** `escapeHTML` ya existe en `@/shared/utils/security.js` y se usa en el resto de templates del proyecto.
> - **Sugerencia / Opinión / Idea:** Sanitizar siempre `title` y `message` en el punto de renderizado del toast, centralizar la instancia de `LocalDriver` y almacenar los `unsub` en `this._cleanups`.
> - **Solución (sin efectos colaterales):** Envolver `${escapeHTML(options.title)}` y `${escapeHTML(options.message || '')}`, guardar las funciones devueltas por `eventBus.on` para limpiarlas en `destroy()`, y verificar si `this._destroyed` cambió antes de registrar listeners tras la promesa del `import()`.

---

### [P-03] Fallo de `lint:css` y violación de `BNE-RULE-001` en `_huds.scss`
- **Ubicación:** `src/shared/styles/neural/components/_huds.scss#L10, L28, L35, L71`
- **Descripción:** `npm run lint:css` falla con 4 errores:
  1. Tres propiedades `top`/`right`/`bottom`/`left` redundantes donde Stylelint exige el shorthand `inset` (líneas 10, 28, 35).
  2. Color hexadecimal `#ffffff` hardcoded en `background: var(--surface-solid, #ffffff)` (línea 71), lo cual también viola `BNE-RULE-001` (prohibición de colores hex hardcoded) y `color-hex-length` de Stylelint. Adicionalmente, `&--glass` eliminó `backdrop-filter` pero mantuvo el nombre de clase `--glass`.

> **Cuadro de Diálogo — P-03**
> - **Nota / Apuntes:** El archivo `_huds.scss` no estaba importado antes en `_index.scss` (se agregó `@forward "huds";` en este cambio), por lo que sus reglas ahora entran en el bundle y en Stylelint.
> - **Sugerencia / Opinión / Idea:** Usar `inset` con `auto` explícito donde corresponda, eliminar fallbacks hex hardcoded confiando en `var(--surface-solid)` y `var(--border-subtle)`, y evitar `!important` en el media query si no es indispensable.
> - **Solución (sin efectos colaterales):** Reemplazar los bloques de posicionamiento con `inset` (ej. `inset: 4.5rem clamp(1rem, 5vw, 2rem) auto auto;`) y cambiar línea 71 a `background: var(--surface-solid);` y `border: 1px solid var(--border-subtle);`.

---

### [P-04] Código muerto / cableado desconectado en `WorkspaceNavRibbon`
- **Ubicación:** `src/modules/workspace/components/ribbon-template.js#L12` vs `src/modules/workspace/index.js#L51-L71`
- **Descripción:** En `ribbon-template.js`, el botón `.ribbon-area-selector` fue cambiado de `data-action="workspace:open_area_menu"` a `data-action="workspace:filter_context"`. Sin embargo, en `workspace/index.js` se agregó un listener nuevo para `workspace:open_area_menu` que ahora ningún elemento de la UI dispara.

> **Cuadro de Diálogo — P-04**
> - **Nota / Apuntes:** Quedó una intención híbrida: o el botón abre el menú `DrilldownMenu` (`workspace:open_area_menu`) o navega directo (`workspace:filter_context`).
> - **Sugerencia / Opinión / Idea:** Definir una sola UX coherente: si el breadcrumb superior (`Workspace ↨`) ya tiene el menú desplegable estilo Supabase, el botón del ribbon puede navegar directo al Panel de Control sin duplicar el menú.
> - **Solución (sin efectos colaterales):** Si se mantiene la navegación directa en `ribbon-template.js`, eliminar el listener huérfano `workspace:open_area_menu` en `workspace/index.js` (o viceversa, restaurar `data-action="workspace:open_area_menu"` si se desea el `DrilldownMenu`).

---

### [P-05] Variable sin usar (`lint:js` warning) y estilos inline en `TopBar` / `Breadcrumb` / `Banner`
- **Ubicación:**
  - `src/shared/ui/layouts/components/topbar-template.js#L22` (`bizCount` sin usar)
  - `src/shared/ui/components/header/breadcrumb-panels.js#L27, L73, L78` (`style="..."` inline)
  - `src/modules/workspace/components/BannerComponent.js#L149` (`style="width:32px;height:32px"`)
- **Descripción:**
  1. `topbar-template.js` desestructura `bizCount` sin usarlo y ahora muestra siempre el ícono `bi-chevron-expand` incluso si el usuario tiene 0 o 1 negocio (aunque el panel permite crear "Nueva Unidad", el warning de ESLint queda activo).
  2. Existen estilos `style="..."` inline en templates HTML en lugar de clases SCSS/Bootstrap.

> **Cuadro de Diálogo — P-05**
> - **Nota / Apuntes:** `npm run lint:js` reporta 1 warning por `bizCount`.
> - **Sugerencia / Opinión / Idea:** Limpiar `bizCount` de la desestructuración en `topbar-template.js` y mover los tamaños fijos de `breadcrumb-panels.js` y `BannerComponent.js` a clases SCSS utilitarias.
> - **Solución (sin efectos colaterales):** Remover `bizCount` en `topbar-template.js#L22` para dejar `lint:js` en 0 warnings, y migrar gradualmente los `style="..."` inline a `_topbar_brand.scss` / `_workspace.scss`.

---

### [P-06] Posible fuga de listeners y timer en `TopBar.js` y `BannerComponent.js`
- **Ubicación:**
  - `src/shared/ui/layouts/components/TopBar.js#L77-L106`
  - `src/modules/workspace/components/BannerComponent.js#L203-L228`
- **Descripción:**
  1. En `TopBar.js`, se agregaron `eventBus.on('header:open_biz_selector', ...)`, `eventBus.on('notifications:updated', ...)`, `sessionState.subscribe(...)`, `KeyboardShortcuts.register('b' / 'B', ...)` y `setTimeout(() => search.focus(), 40)` sin registrar funciones de limpieza en un arreglo de teardown ni cancelar el timer.
  2. En `BannerComponent.js`, `init()` ahora es `async` y espera `await new LocalDriver().get(...)` antes de registrar `_closeHandler` y `_clickHandler`. Si `destroy()` se ejecuta mientras la promesa está pendiente, `init()` reanudará y dejará listeners huérfanos.

> **Cuadro de Diálogo — P-06**
> - **Nota / Apuntes:** `TopBar` usa `_eventsBound` para inicializar una sola vez por sesión de layout, pero ante un ciclo `destroy()` / `re-init` (tests o cambio de layout Auth↔Main) acumularía suscripciones.
> - **Sugerencia / Opinión / Idea:** Guardar todos los `unsub` en `this._cleanups` en `TopBar` y verificar un flag/token `_destroyed` o `_epoch` después del `await` en `BannerComponent.init()`.
> - **Solución (sin efectos colaterales):** Añadir un check `if (!container.isConnected || !container._bucaInit) return;` tras el `await` en `BannerComponent.init()` (y resetear `container._bucaInit = false` en `destroy()`). En `TopBar.js`, guardar los `unsub` de `eventBus`/`sessionState` para limpiarlos si existe `destroy()`.

---

### [P-07] Suscripción Realtime sin filtro de sesión en `advisor-realtime.js`
- **Ubicación:** `src/core/services/advisor-realtime.js#L9-L42`
- **Descripción:** `subscribeAdvisorRealtime` se suscribe en `AdvisorService.init()` (cuando `uid` puede ser `null`) escuchando `postgres_changes` en `public.notifications`. Además, en la línea 22: `if (!uid || !mapped.read_by?.includes(uid))`, si `uid` es `null` (sesión cerrada o anónima) igual dispara `ui:notification_hud`.

> **Cuadro de Diálogo — P-07**
> - **Nota / Apuntes:** Aunque RLS en Supabase filtra eventos para usuarios autenticados, un cambio de usuario sin reiniciar `AdvisorService` mantendría el canal anterior.
> - **Sugerencia / Opinión / Idea:** No emitir toasts HUD si `uid` es `null`, o activar la suscripción Realtime únicamente cuando exista un `uid` autenticado.
> - **Solución (sin efectos colaterales):** Cambiar línea 22 a `if (uid && !mapped.read_by?.includes(uid))` para evitar toasts en estado no autenticado, y re-suscribir el canal si cambia el `uid` en `AdvisorService`.

---

### [P-08] Carpeta `.firebridge/` y archivo de migración modificado sin aplicar
- **Ubicación:** `.firebridge/` (untracked) y `supabase/migrations/20261112000000_notifications_rpc_and_idempotency.sql`
- **Descripción:**
  1. `.firebridge/` aparece como directorio sin seguimiento en la raíz del proyecto; debe verificarse si es temporal de herramientas locales para ignorarlo en `.gitignore` o eliminarlo.
  2. La migración `20261112000000_notifications_rpc_and_idempotency.sql` fue editada (cambiando parámetro `text` a `uuid` y `read_by` a `uuid[]`). Modificar una migración histórica ya ejecutada en Supabase puede causar desincronización con el historial de migraciones remotas.

> **Cuadro de Diálogo — P-08**
> - **Nota / Apuntes:** Cambiar `mark_notification_read(text)` a `uuid` con `DROP FUNCTION IF EXISTS` funciona en SQL directo, pero `supabase db push` no re-ejecuta migraciones ya registradas como aplicadas.
> - **Sugerencia / Opinión / Idea:** Confirmar si esa migración ya fue aplicada en Supabase; si ya se aplicó, el cambio debe ir en una nueva migración con timestamp actual en vez de editar la del `2026-11-12`.
> - **Solución (sin efectos colaterales):** Verificar en Supabase qué firma tiene `mark_notification_read` actualmente. Si ya existe la migración `20261112000000` en `supabase_migrations.schema_migrations`, revertir ese archivo y crear una nueva migración `20261210...sql` si hace falta el cambio de firma.

---

## 3. Auditoría de Estado Git (Local vs Remoto y Dependabot)

### 3.1 Estado de `main`, `origin/main` y `feature/business-erp-fiscal`
- `origin/main` está en `7da1fcb` (incluye PRs mergeados: `#24`, `#22`, `#18`, `#19`, `#17`).
- `main` local está en `43e6ce9` (**10 commits atrás** de `origin/main`).
- `origin/feature/business-erp-fiscal` (`a8e97b2`) **ya fue integrado** en `origin/main` mediante **PR #24** (`8340209`).
- `feature/business-erp-fiscal` local tiene **1 commit adelante** (`a91c522`, tag `v1.2.0-alpha`: bump de versión en `package.json`) más los 22 elementos pendientes del Working Tree.

### 3.2 Estado de Dependabot (PRs cerrados/mergeados vs pendientes)
- **PRs de Dependabot ya integrados en `origin/main`:**
  - PR #10 (`bootstrap` 5.3.9), PR #11 (`prettier` 3.10.1), PR #12 (`vite` 8.3.8), PR #16 (`lucide` 1.74.0), PR #17 (`@emnapi/runtime` 2.0.0-beta.5), PR #18 (`@emnapi/core` 2.0.0-beta.3), PR #19 (`markuplint` 3.15.0), PR #22 (`autoprefixer` 10.7.0).
- **Dependabot pendiente en GitHub (`origin/dependabot/npm_and_yarn/supabase/supabase-js-2.119.2`):**
  - Commit `ba95acb`: `chore(deps): bump @supabase/supabase-js from 2.109.0 to 2.120.0` (modifica `package.json` y `package-lock.json`, `+1` commit respecto a `origin/main`).
  - *Nota técnica:* Durante `npm test` se observó el aviso oficial de `@supabase/supabase-js`: *"Node.js 20 and below are deprecated and will no longer be supported in future versions of @supabase/supabase-js. Please upgrade to Node.js 22 or later."* Conviene validar la versión de Node en local/CI antes de integrar la 2.120.0.
  - La rama `origin/dependabot/npm_and_yarn/supabase/supabase-js-2.119.0` (`936510c`) quedó obsoleta/reemplazada por la `2.119.2` (`2.120.0`).

### 3.3 Inventario y Organización de Ramas Locales (15 ramas)

| Rama Local | Relación vs `origin/main` | Diagnóstico | Acción Recomendada |
| :--- | :---: | :--- | :--- |
| `main` | `+0 / -10` | Desactualizada respecto a `origin/main` | **Actualizar** (`git pull --ff-only origin main`) |
| `feature/business-erp-fiscal` | `+1 / -9` + 22 cambios | Tiene bump `v1.2.0-alpha` + mejoras UI/Realtime/HUD con bugs menores (`P-01`..`P-08`) | **Conservar temporalmente**, corregir `P-01`..`P-08`, commitear, integrar sobre `main` actualizado y luego cerrar |
| `chore/deps-dependabot-updates` | `+3 / -61` | Sus 3 bumps ya están en `origin/main` o superados por `2.120.0` | **NO integrar** — **Eliminar** (`git branch -D`) |
| `fix/ineffective-dynamic-imports` | `+4 / -61` | Basada en rama vieja; su único commit propio (`62f9ad9`) toca 10 archivos viejos y `vite build` actual no reporta warnings de dynamic imports | **NO integrar completa** (causaría conflictos masivos). Evaluar si `62f9ad9` aporta algo; si no, **Eliminar** |
| `feature/database-security-hardening` | `+0 / -149` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/mfa-enrollment-flow` | `+0 / -151` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/mfa-lifecycle-patch` | `+0 / -61` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/migration-supabase-backend` | `+0 / -153` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/stage-6-modules-and-eventbus-sync` | `+0 / -147` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/stage-7-mfa-rls-hardening-cleanup` | `+0 / -145` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/stage-8-copilot-security-patch` | `+0 / -143` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/stage-9-final-security-patch` | `+0 / -141` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/stage-10-firebase-cleanup-cicd-offline-notifications` | `+0 / -139` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `feature/update-dependencies-cleanup` | `+0 / -105` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |
| `fix/strict-audit-remediation` | `+0 / -64` | 100% integrada en `origin/main` | **Eliminar** (`git branch -d`) |

---

## 4. Plan de Acción Sugerido (Pendiente de Confirmación)

1. **Corregir bloqueantes en `feature/business-erp-fiscal`:**
   - `P-01` (`AdvisorService.js`) para recuperar `111/111` tests pasando.
   - `P-02` (`HUDFeedbackManager.js`) para mitigar XSS y limpiar listeners.
   - `P-03` (`_huds.scss`) para pasar `npm run lint:css` con 0 errores y cumplir `BNE-RULE-001`.
   - `P-04`, `P-05`, `P-06`, `P-07`, `P-08` (limpieza de warning, cableado ribbon, guardas async y decisión sobre migración SQL / `.firebridge/`).
2. **Validar suite completa:** `npm run lint`, `npm run type-check`, `npm test`, `npm run build` todos en verde.
3. **Commit local de respaldo** en `feature/business-erp-fiscal` con los cambios validados.
4. **Organizar ramas locales:**
   - Sincronizar `main` con `origin/main` (`7da1fcb`).
   - Eliminar las 11 ramas ya integradas (`+0` ahead) + `chore/deps-dependabot-updates` + `fix/ineffective-dynamic-imports` (previa confirmación).
   - Evaluar e integrar (cherry-pick / merge local) `ba95acb` (`@supabase/supabase-js` `2.120.0`) y re-testear.
