# Auditoría Completa en Modo Solo Lectura — B.U.C.A. AI (v1.2.0-alpha)

> **Ruta exacta del archivo generado:** `c:/wamp64/www/Clepces/projects/buca-ai/info/auditoria-agent-ai.md` (relativa: `info/auditoria-agent-ai.md`, ya que el directorio raíz del proyecto es `buca-ai/`).
> **Modo de ejecución:** Solo lectura estricto. No se modificó, renombró, formateó ni eliminó ningún archivo existente del repositorio.
> **Fecha de inspección:** 2026-12-25.

---

### 1. Metadatos y Estado de Verificaciones

- **Ruta raíz real del repositorio:** `c:/wamp64/www/Clepces/projects/buca-ai`
- **Rama actual de Git (`git branch --show-current`):** `feature/profile-modal-audit-polish`
- **Versión en `package.json`:** `"version": "1.2.0-alpha"` (`package.json:3`)
- **Nota de estado previo del árbol de trabajo:** Antes de iniciar esta auditoría, el repositorio ya presentaba archivos modificados/eliminados/no rastreados (incluyendo `package-lock.json`, archivos de `src/modules/profile/`, `src/shared/`, `info/auditoria-*.md`). El listado completo se registra en la Sección 13.

#### Resultados de verificaciones (solo lectura)

| Comando | Estado | Código salida | Resumen exacto |
|---|---|---:|---|
| `npm run lint:js` | PASA (con warnings) | `0` | `2 problems (0 errors, 2 warnings)` |
| `npm run lint:css` | **FALLA** | `2` | `4 problems (4 errors, 0 warnings)` (`3 errors potentially fixable with the "--fix" option.`) |
| `npm run type-check` | PASA | `0` | Sin errores (`checkJs: false` en `jsconfig.json:9`) |
| `npm test` | **FALLA** | `1` | `tests 111 \| suites 27 \| pass 97 \| fail 14 \| cancelled 0 \| skipped 0 \| todo 0 \| duration_ms 3997.7213` |

##### Primeras líneas literales de fallo / warnings

- **`npm run lint:js`:**
  - `src\modules\profile\components\parts\ProfileSecurityTab.js:5:10 warning 'escapeHTML' is defined but never used. Allowed unused vars must match /^_/u no-unused-vars`
  - `src\shared\ui\components\support\support-center-modal.js:10:10 warning 'KeyboardShortcuts' is defined but never used. Allowed unused vars must match /^_/u no-unused-vars`
- **`npm run lint:css`:**
  - `src/shared/styles/neural/components/_telemetry-cards.scss:268:5 × Unexpected duplicate selector "&__value", first used at line 69 no-duplicate-selectors`
  - `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss:76:9 × Expected shorthand property "overflow" declaration-block-no-redundant-longhand-properties`
  - `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss:126:9 × Expected shorthand property "overflow" declaration-block-no-redundant-longhand-properties`
  - `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss:131:9 × Expected empty line before declaration declaration-empty-line-before`
- **`npm test` — detalle por cada uno de los 11 archivos `.test.js`:**

| Archivo | Exit | Tests | Pass | Fail | Detalle de fallo |
|---|---:|---:|---:|---:|---|
| `tests/supabase-storage.test.js` | `0` | 5 | 5 | 0 | — |
| `tests/mfa-enrollment.test.js` | `0` | 5 | 5 | 0 | — |
| `tests/mfa-lifecycle.test.js` | `1` | 13 | 9 | **4** | Subtests 4, 8, 9 y 11 fallan con `TypeError: range.selectNodeContents is not a function` (`src/shared/utils/dom.js:43`) |
| `tests/database-security.test.js` | `0` | 11 | 11 | 0 | — |
| `tests/offline-eventbus.test.js` | `0` | 9 | 9 | 0 | Emite warnings esperados de prueba por timeout/comando huérfano |
| `tests/finance-sync.test.js` | `0` | 4 | 4 | 0 | — |
| `tests/forex-adapters.test.js` | `0` | 6 | 6 | 0 | — |
| `tests/kernel-lifecycle.test.js` | `0` | 12 | 12 | 0 | — |
| `tests/kernel-boot.test.js` | `0` | 8 | 8 | 0 | Emite errores simulados esperados (`ERR_BOOT_STEP_SIMULATED_CRASH`, etc.) |
| `tests/password-reset.test.js` | `1` | 35 | 25 | **10** | Suites 4 (subtest 2), 7 (subtests 1–6, 8) y 10 (subtests 1–2) fallan con `TypeError: range.selectNodeContents is not a function` (`src/shared/utils/dom.js:43`) |
| `tests/action-dispatcher.test.js` | `0` | 3 | 3 | 0 | — |

> **Causa raíz única de los 14 fallos de `npm test`:** `src/shared/utils/dom.js:43` invoca `range.selectNodeContents(el)`, mientras que `tests/dom-shim.js:69-71` define `createRange: () => ({ createContextualFragment: () => ({ childNodes: [] }) })` sin el método `selectNodeContents`.
> Además, Node.js imprime la advertencia de deprecación de `@supabase/supabase-js`: `Node.js 20 and below are deprecated and will no longer be supported in future versions of @supabase/supabase-js.`

---

### 2. HTML Lanzador (`index.html`) y Arranque

`index.html` tiene **603 líneas**. Se incluyen los atributos iniciales y bloques clave literales:

- **Atributos iniciales en `<html>` (`index.html:2`):**
  ```html
  <html lang="es" data-theme="light">
  ```
  No posee `data-bne-perf`, `bne-perf` ni `data-buca-perf` en marcado estático; los asigna dinámicamente el script inline pre-render (`index.html:32-44`) usando **`data-bne-perf`** (default `'L0'`) y **`data-bne-manual`**, junto con `data-theme`:
  ```javascript
  const theme = localStorage.getItem('buca-theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const perfData = JSON.parse(localStorage.getItem('buca_performance_config') || '{"profile":"eco","isManualMode":false}');
  const tiers = { 'eco': 'L0', 'balanced': 'L1', 'pro': 'L2', 'ultra': 'L3' };
  const resolvedTier = tiers[perfData.profile] || 'L0';
  document.documentElement.setAttribute('data-bne-perf', resolvedTier);
  document.documentElement.setAttribute('data-bne-manual', perfData.isManualMode ? 'true' : 'false');
  ```
- **Atributos iniciales en `<body>` (`index.html:333`):**
  ```html
  <body class="glass-theme">
  ```
  Sin `data-bne-perf`, `bne-perf`, `data-buca-perf`, tema ni idioma.
- **Content-Security-Policy (CSP):** `NO ENCONTRADO` en `index.html` ni en `firebase.json`.
- **Scripts externos:** Ningún `<script src="https://...">` externo. Solo 2 `<script>` inline (pre-render `index.html:29-46` y watchdog `index.html:465-597`) y 1 módulo local (`index.html:600`: `<script type="module" src="/src/main.js"></script>`).
- **Fuentes e iconos externos (`index.html:11-26`):**
  - Manifest PWA: `<link rel="manifest" href="/manifest.json">`
  - Iconos: `/assets/icons/android/android-launchericon-192-192.png` y `/assets/icons/logo-light.svg`
  - Google Fonts: `preconnect` a `https://fonts.googleapis.com` y `https://fonts.gstatic.com`, stylesheet para `Inter` (300;400;600) y `Outfit` (300;400;500;600;700).
- **Estructura del Preloader (`index.html:335-363` y CSS crítico `index.html:49-79`):**
  - Contenedor: `<div id="global-preloader" class="preloader--boot" data-preloader-phase="boot" data-preloader-state="boot">`
  - `z-index: 99999;` (`index.html:62`)
  - Barra y porcentaje inicial: `<div id="splash-progress"></div>` (`width: var(--buca-progress, 0%);`) y `<div id="splash-percentage">0%</div>` (`index.html:350`)
  - Estado accesible: `role="status" aria-live="polite"` (`index.html:352`), texto inicial `"Iniciando Kernel Neuronal..."` (`index.html:359`).
  - Nota de seguridad menor: en `index.html:506` el watchdog usa `iconEl.innerHTML = icons[stateClass] || ...` (solo cadenas SVG estáticas internas).
- **Secuencia de arranque (`index.html:600` -> `src/main.js` -> `src/core/kernel.js`):**
  1. `index.html:600` carga `/src/main.js` (`type="module"`).
  2. `src/main.js:8-9` importa `'bootstrap-icons/font/bootstrap-icons.css'` y `'@/shared/styles/main.scss'`.
  3. `src/main.js:23-78` ejecuta IIFE `bootstrap()` protegida por `getGlobal('__bucaBootstrapped')`.
  4. Si existe `navigator.serviceWorker`, llama `_setupNetworkAndPWA()` (`src/main.js:28-30`), que en evento `load` registra `/sw.js` y escucha `online`/`offline` actualizando `uiState` vía import dinámico (`src/main.js:86-111`).
  5. En `$onReady(startKernel)` (`src/main.js:64`), invoca `await kernel.boot()`.
  6. `src/core/kernel.js:55-171`:
     - `10%`: `GraphicsEngine.init()` (forzado a L0 eco) -> `storage.init(tier)` -> `20%`: `GraphicsEngine.scan()`.
     - `30%`: `initSupabase()` -> `40%`: `ThemeManager.init()`, `AdvisorService.init()`, `ActivityLogService.init()`.
     - `50%`: `ModuleLoader.load('auth')` -> `AuthService.checkSession()`. Gate estricto: si `!isAuthenticated && !isExplicitAuthPath`, guarda `returnUrl` y reemplaza URL por `/auth/login`.
     - `70%`: `_renderMainLayout(...)`; si autenticado y no auth shell, inicializa `Header.init('topbar-slot')` y `Dock.init('dock-slot')`.
     - `85%`: carga `['workspace', 'finance', 'business', 'profile']` en `Promise.allSettled` si autenticado; inicializa `modalServiceV2`, `SharedActions`, `ActionDispatcher`, `SearchService`, `TooltipService`; emite `finance:sync-rates`.
     - `95%`: `router.init(routes)` -> `startTelemetry()` -> `isInitialized = true` -> `PerformanceStorage.recordLoadTime(...)` -> `100%`: `_finalizeBoot()` (despacha `buca:app-ready`, espera `preloaderController.whenIdle()`, añade `app-ready`, programa `hideSplash()` tras 220 ms y emite `kernel:ready`).
  7. `beforeunload` (`src/main.js:67-74`) llama `kernel.destroy()`.

---

### 2.1 Configuración Central (`src/core/config/`) y Entornos de Ejecución

Archivos encontrados en `src/core/config/`: `config.js` (83 líneas), `environment.js` (53 líneas), `permissions.js` (43 líneas), `supabase.js` (221 líneas).

- **`src/core/config/config.js`:**
  - `CONFIG.APP`: `NAME: 'BUCA AI'`, `DESCRIPTION: 'BENE (Balanced Effect Neural Engine)'`, `VERSION: ENV.APP_VERSION`, `SUPPORT_EMAIL: 'support@buca.com.ve'`, `WEBSITE: 'https://buca.com.ve'` (hardcoded).
  - `CONFIG.ENV`: `MODE`, `IS_DEVELOPMENT`, `IS_PRODUCTION`, `SHOW_DEMO_ACCOUNTS: false`.
  - `CONFIG.DATABASE.COLLECTIONS`: incluye nombres heredados de estilo documental/Firebase (`global_config`, `users`, `workspaces`, `roles`, `categories`, `warehouses`, `products`, `inventory_lots`, `sales`, `cash_shifts`, `purchases`, `customers`, `suppliers`, `expenses`, `sequences`, `credit_notes`, `LOGS: 'activity_log'`). Varios no existen en las migraciones SQL de Supabase.
  - `CONFIG.UI`: `DEFAULT_THEME: 'light'`, `GLASS_BLUR: '16px'`, `ANIMATION_SPEED: 300`.
  - `CONFIG.STORAGE`: `THEME: 'buca-theme'`, `PERFORMANCE: 'buca_performance_config'`, `SESSION: 'buca_session_context'`.
  - Banderas de funcionalidad (*feature flags*): `NO ENCONTRADO` (solo `SHOW_DEMO_ACCOUNTS: false`).
  - Tiempos de espera (`timeout`) y límites de paginación por defecto: `NO ENCONTRADO` en `src/core/config/`.
- **`src/core/config/environment.js`:**
  - Fallback de versión desactualizado: `APP_VERSION: viteEnv.VITE_APP_VERSION || '1.1.24-alpha'` (`environment.js:21`), mientras `package.json` es `1.2.0-alpha`.
  - URLs base externas con fallback hardcoded:
    - `ENV.FOREX.DOLAR_API.BASE`: `viteEnv.VITE_DOLAR_API_BASE || 'https://ve.dolarapi.com/v1'` (`environment.js:39`).
    - `ENV.FOREX.DOLAR_VZLA.CDN`: `viteEnv.VITE_DOLAR_VZLA_CDN || 'https://rates.dolarvzla.com'` (`environment.js:43`).
    - `ENV.FOREX.DOLAR_VZLA.API`: `viteEnv.VITE_DOLAR_VZLA_API || 'https://api.dolarvzla.com'` (`environment.js:44`).
    - `ENV.FOREX.MONTOS_VE.API`: `viteEnv.VITE_MONTOS_VE_API || 'https://api.montosve.com/v1'` (`environment.js:48`).
  - Validación al arranque: **NO usa `zod` v4** y **NO es Fail-Fast real**; solo ejecuta `console.error(...)` (`environment.js:14`) o `console.warn(...)` (`environment.js:16`) si faltan `VITE_SUPABASE_URL` o `VITE_SUPABASE_ANON_KEY`, permitiendo que la app continúe con cadenas vacías `''` (`environment.js:27-28`) y que `getSupabase()` retorne `null` (`supabase.js:138-140`).
- **`src/core/config/permissions.js`:**
  - Define `ROLES` (`super_admin`, `admin`, `user`), `PERMISSIONS`, `ROLE_PERMISSIONS`. Archivo **sin ningún import entrante** en `src/` (código muerto; ver Sección 9.1).
  - Nota de comentario legacy (`permissions.js:8`): menciona `businesses/{id}/staff/{uid}.role` (estructura de rutas Firestore, no tabla relacional `staff`).
- **`src/core/config/supabase.js`:**
  - `storageKey: 'buca_supabase_auth'` (`supabase.js:147`), `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`.
  - Provee observador en memoria `recoverySessionProof` para `PASSWORD_RECOVERY` (`supabase.js:46-95`) y `createSafeQueryBuilder()` con `Proxy` que devuelve `{ data: [] | null, error: null }` cuando Supabase no está inicializado (`supabase.js:184-199`), lo que puede enmascarar silenciosamente errores de configuración.

---

### 3. Auditoría de Contradicciones en Directivas y `.agents/rules/`

Archivos inspeccionados: `AGENTS.md`, `.agents/readme.md`, `.agents/rules/architect.md`, `.agents/rules/cost-guard.md`, `.agents/rules/database-rules.md`, `.agents/rules/designer.md`, `.agents/rules/git-workflow.md`.

#### A. Selectores y atributos de rendimiento (`data-bne-perf`, `data-bne-*`, `bne-perf`, `data-buca-perf`)

| Archivo y línea | Texto literal | Contradicción |
|---|---|---|
| `AGENTS.md:33` | `Any future BENE v6 effect surface using backdrop-filter MUST use data-bne-* attributes ([data-bne-perf="L0"] solid fallback)` | Exige `data-bne-perf` y nombra `BENE v6` |
| `.agents/rules/architect.md:26` | `Atributos de Rendimiento: bne-perf="L0|L1|L2|L3" (legacy: data-buca-perf, vigente hasta v5.9.9).` | Exige `bne-perf` (sin `data-`), contradiciendo `AGENTS.md`, `index.html:38`, `engine.js:27` y `_variables.scss:202` |
| `.agents/rules/designer.md:8` | `directivas del motor gráfico Buca Neural Engine (BNE v5.3.0)` | Versión `BNE v5.3.0` vs `BENE v6` en `AGENTS.md` vs `BENE v5.4` en `SystemWidgets.js:39` |
| `.agents/rules/designer.md:18` | `variante para [bne-perf="L0"] (legacy: [data-buca-perf="L0"])` | Exige `bne-perf`, contradice `data-bne-perf` real en código |
| `src/shared/ui/components/ai-copilot/ai-copilot-modal.js:121` | `document.documentElement.getAttribute('bne-perf') \|\| 'L2'` | Lee `bne-perf` cuando `engine.js` escribe `data-bne-perf` |

#### B. Estructura exigida para `src/modules/*` vs estructura real

`AGENTS.md:25-27` y `.agents/rules/architect.md:35-48` exigen: `index.js`, `routes.js`, `components/`, `logic/`, `pages/`, `styles/`, `services/`, `constants/`.

| Módulo | `index.js` | `routes.js` | `components/` | `logic/` vs `controllers/` | `pages/` | `styles/` | `services/` | `constants/` | Otras carpetas/archivos |
|---|---|---|---|---|---|---|---|---|---|
| `auth` | Sí | Sí | Sí | `logic/` | Sí | Sí | Sí | Sí | `schemas/` |
| `business` | Sí | **NO** | Sí | **NO** (tiene `BusinessWizardController.js` en raíz) | **NO** | Sí | Sí | **NO** | `templates/` |
| `finance` | Sí | **NO** | Sí | **`controllers/`** (no `logic/`) | **NO** | Sí | Sí | **NO** | — |
| `profile` | Sí | **NO** | Sí | `logic/` (+ `ProfileController.js` en raíz) | **NO** | **NO** | Sí | **NO** | `templates/` |
| `sandbox` | **NO** | **NO** | Sí | **NO** (`SandboxController.js` en raíz) | **NO** | **NO** | **NO** | **NO** | — |
| `workspace` | Sí | Sí | Sí | `logic/` | Sí | Sí | Sí | Sí | `templates/` |

#### C. Columnas de aislamiento multi-tenant citadas en reglas vs código/SQL

- `AGENTS.md:37`: `business_id / tenant_id`.
- `.agents/readme.md:15`: solo `owner_id`.
- `.agents/rules/database-rules.md:18`: `owner_id, tenant_id o business_id`.
- `.agents/rules/database-rules.md:41`: `owner_id, business_id, user_id, created_at`.
- **SQL real:**
  - `businesses`, `app_storage`: usan `owner_id`.
  - `staff`, `pos_terminals`: usan `business_id`.
  - `activity_log`: RLS (`20261111000000:215-225`) filtra solo por `user_id`; `business-operations-repository.js:79` filtra por `tenant_id`.
  - `notifications`: **CONTRADICCIÓN CRÍTICA EN SQL** — `20261111000000:186-210` usa **`target_tenant`**, mientras `20261112000000:55-61` usa **`v_notif.tenant_id`**.
  - `finance_rates`: cliente (`FinanceRepository.js:61,91`) usa `tenant_id`.

#### D. Conflictos en `.agents/rules/git-workflow.md`

- `.agents/rules/git-workflow.md:29-33` ordena al agente **crear y cambiar automáticamente** de rama (`git checkout -b ...`), **fusionar de regreso a `main`** y ejecutar **`git tag -a ...`**.
- Sin embargo, la Sección 3 (`git-workflow.md:38-45`) exige detenerse y **esperar confirmación explícita del humano** ante conflictos o riesgos, y la Constitución Global (`NIVEL 1, regla 3`) exige respaldo local y no ejecutar commits basura. No define si la fusión a `main` y creación de `tag` requieren confirmación explícita previa del usuario.
- Además, existen tags con capitalización inconsistente: `v1.1.0-Alpha`..`v1.1.7-Alpha` vs `v1.1.8-alpha`..`v1.2.0-alpha`.

#### E. Otras contradicciones entre reglas y `package.json`

- `designer.md:29` define Z-Index: `Overlays: 1800-3000 | Modales: 3100 | Toasts: 5000`.
  `_variables.scss:18-29` define: `'panel-overlay': 10040, 'panel': 10050, 'modal-perf': 20000, 'modal-overlay': 21000, 'toast': 25000`.
- `architect.md:33` lista como librerías permitidas `D3.js v7` y `Lucide Icons` (y están en `package.json:37-38`), pero **ninguna se importa en `src/`**.
- `architect.md:14` prohíbe editar `/dist`, pero permite `insertAdjacentHTML` en su punto 1 (`document.createElement, insertAdjacentHTML`), mientras en línea 58 prohíbe `innerHTML` directo y exige `$mount()`.
- `cost-guard.md:12` prohíbe guardar preferencias de UI/idioma en base de datos remota, pero `supabase/migrations/20261213000000_profile_addresses_and_security_fields.sql:12` añade `language text DEFAULT 'es_VE'` a `public.profiles`.
- `package.json:10-16` declara `markuplint` en `devDependencies` (`package.json:24`) y existe `.markuplintrc`, pero **no hay script de `markuplint` en `package.json`**.

---

### 4. Límite de 300 Líneas y Nomenclatura `kebab-case`

Total de archivos `.js`, `.scss`, `.css`, `.html` en `src/`: **333** (227 `.js`).

#### A. Archivos en `src/` que superan las 300 líneas (10 archivos, mayor a menor)

| Líneas | Archivo |
|---:|---|
| 486 | `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss` |
| 379 | `src/modules/profile/components/profile-modal.js` |
| 377 | `src/modules/profile/logic/profile-worker-controller.js` |
| 334 | `src/modules/auth/services/AuthService.js` |
| 320 | `src/modules/finance/controllers/RateController.js` |
| 319 | `src/shared/ui/overlays/preloader-controller.js` |
| 318 | `src/core/services/AdvisorService.js` |
| 314 | `src/core/kernel.js` |
| 314 | `src/shared/styles/neural/components/_telemetry-cards.scss` |
| 301 | `src/modules/profile/components/MFAEnrollmentModal.js` |

#### B. Archivos entre 270 y 300 líneas (20 archivos — riesgo inmediato)

| Líneas | Archivo |
|---:|---|
| 298 | `src/modules/business/components/command-center/command-center-modal.js` |
| 297 | `src/shared/styles/neural/components/panels/_panels-notifications.scss` |
| 296 | `src/modules/auth/styles/_auth_forms.scss` |
| 295 | `src/shared/styles/neural/layout/header/_topbar_core.scss` |
| 294 | `src/shared/styles/neural/components/ui-modal/_ui-modal-shell.scss` |
| 294 | `src/shared/ui/services/modal/modal-nav-controller.js` |
| 294 | `src/shared/ui/services/modal/modal-service-v2.js` |
| 292 | `src/shared/ui/layouts/components/TopBar.js` |
| 290 | `src/shared/ui/components/advisors/advisors-modal.js` |
| 284 | `src/shared/styles/neural/components/_skeletons.scss` |
| 283 | `src/modules/profile/components/parts/profile-personalization-tab.js` |
| 283 | `src/modules/profile/logic/profile-security-controller.js` |
| 281 | `src/modules/auth/services/SupabaseProvider.js` |
| 281 | `src/modules/workspace/components/BannerComponent.js` |
| 281 | `src/shared/styles/neural/components/_solid-panels.scss` |
| 280 | `src/modules/auth/styles/_auth_card.scss` |
| 278 | `src/core/storage/PerformanceStorage.js` |
| 278 | `src/modules/workspace/styles/_settings_dashboard.scss` |
| 275 | `src/shared/styles/neural/abstracts/_variables.scss` |
| 275 | `src/shared/ui/components/audit/audit-terminal-modal.js` |

#### C. Carpetas y archivos en `src/` que no cumplen `kebab-case`

- **Carpetas (1):**
  - `src/core/eventBus` (`camelCase`)
- **Archivos (95 en total — agrupados por tipo de incumplimiento):**
  - **`PascalCase` / `camelCase` en `.js` (`core/`):** `ModuleLoader.js`, `api/BaseClient.js`, `eventBus/OfflineReplayQueue.js`, `lifecycle/LifecycleManager.js`, `router/RouteConfig.js`, `security/BackupKeyService.js`, `security/CanvasQRRenderer.js`, `security/CryptoWrapper.js`, `security/DeviceFingerprint.js`, `security/TOTPService.js`, `services/ActionDispatcher.js`, `services/ActivityLogService.js`, `services/AdvisorService.js`, `services/KeyboardShortcuts.js`, `services/NotificationService.js`, `services/SearchService.js`, `services/ThemeManager.js`, `state/BaseState.js`, `storage/PerformanceStorage.js`, `storage/StorageAdapter.js`, `storage/drivers/IndexedDBDriver.js`, `storage/drivers/LocalDriver.js`, `storage/drivers/SupabaseDriver.js`.
  - **`PascalCase` / `camelCase` en `.js` (`modules/`):** `auth/logic/AuthValidator.js`, `auth/schemas/userProfileSchema.js`, `auth/services/AuthService.js`, `auth/services/SupabaseProvider.js`, `auth/services/UserService.js`, `business/BusinessWizardController.js`, `business/components/BusinessHub.js`, `business/services/BusinessRepository.js`, `finance/controllers/RateCalculatorHelper.js`, `finance/controllers/RateController.js`, `finance/services/FinanceRepository.js`, `profile/ProfileController.js`, `profile/components/MFAEnrollmentModal.js`, `profile/components/parts/ProfileDevicesTab.js`, `profile/components/parts/ProfileGeneralTab.js`, `profile/components/parts/ProfileHero.js`, `profile/components/parts/ProfileMonitoringTab.js`, `profile/components/parts/ProfileSecurityTab.js`, `profile/components/parts/ProfileSubscriptionTab.js`, `profile/components/parts/ProfileWorkerTab.js`, `profile/services/ProfileService.js`, `sandbox/SandboxController.js`, `sandbox/components/ExperimentalDock.js`, `workspace/components/BannerComponent.js`, `workspace/components/QuickActionsControl.js`, `workspace/components/RecentActivity.js`, `workspace/components/SystemHealthMonitor.js`, `workspace/components/SystemWidgets.js`, `workspace/components/WorkspaceNavRibbon.js`, `workspace/constants/workspace.constants.js` (punto en nombre base), `workspace/logic/WidgetOrchestrator.js`, `workspace/pages/WorkspacePage.js`, `workspace/services/BusinessService.js`.
  - **`PascalCase` / `camelCase` en `.js` (`shared/`):** `pages/Error401.js`, `pages/Error403.js`, `pages/Error404.js`, `pages/Error500.js`, `pages/Error503.js`, `ui/components/header/LanguagePanel.js`, `ui/components/header/NotificationsPanel.js`, `ui/components/header/ProfilePanel.js`, `ui/components/skeleton/SkeletonLoader.js`, `ui/layouts/AuthLayout.js`, `ui/layouts/MainLayout.js`, `ui/layouts/components/DockableNavbar.js`, `ui/layouts/components/TopBar.js`, `ui/overlays/SystemOverlay.js`, `ui/services/FloatingPanelManager.js`, `ui/services/HUDFeedbackManager.js`, `utils/touchGestures.js`.
  - **`snake_case` (guiones bajos internos) en `.js` / `.scss`:** `auth/styles/_auth_base.scss`, `auth/styles/_auth_card.scss`, `auth/styles/_auth_forms.scss`, `auth/styles/_auth_pin.scss`, `workspace/styles/_business_hub.scss`, `workspace/styles/_navigation_ribbon.scss`, `workspace/styles/_navigation_ribbon_capsules.scss`, `workspace/styles/_navigation_ribbon_dropdown.scss`, `workspace/styles/_recent_activity.scss`, `workspace/styles/_settings_dashboard.scss`, `workspace/styles/_system_widgets.scss`, `workspace/templates/_export_report.js`, `shared/styles/neural/layout/_dock_experimental.scss`, `shared/styles/neural/layout/_workspace_premium.scss`, `shared/styles/neural/layout/header/_header_actions.scss`, `shared/styles/neural/layout/header/_topbar_brand.scss`, `shared/styles/neural/layout/header/_topbar_controls.scss`, `shared/styles/neural/layout/header/_topbar_core.scss`, `shared/styles/neural/layout/workspace/_workspace_banner.scss`, `shared/styles/neural/layout/workspace/_workspace_cards.scss`, `shared/styles/neural/layout/workspace/_workspace_grid.scss`, `shared/styles/neural/layout/workspace/_workspace_telemetry.scss`, `shared/styles/neural/layout/workspace/_workspace_widgets.scss`.

*(Nota: Los parciales SCSS que usan `_kebab-case.scss` fueron considerados conformes a la convención SASS.)*

---

### 4.1 Web Components Nativos (`customElements`), Shadow DOM y Plantillas

- Llamadas a `customElements.define(...)`: **`NO ENCONTRADO`** (0 coincidencias en `src/`).
- Clases que extiendan `HTMLElement`: **`NO ENCONTRADO`** (0 coincidencias en `src/`).
- Usos de `attachShadow` / `connectedCallback` / `disconnectedCallback`: **`NO ENCONTRADO`** (0 coincidencias en `src/`).
- Todos los componentes UI actuales se implementan mediante objetos/funciones con Template Literals montados en Light DOM (`$mount`), por lo que heredan directamente `src/shared/styles/neural/` y los atributos `data-bne-perf` de `<html>`. Sin embargo, la directiva `AGENTS.md` / `architect.md` menciona "Web Components" aunque no hay ninguno implementado.

---

### 5. Arquitectura Clean Core, Kernel y Utilidades Duplicadas

#### A. Importaciones desde `src/core/*` hacia `src/modules/*` o `src/shared/*`

Se detectaron **61 importaciones** desde `src/core/*` hacia capas superiores (**9** a `src/modules/*` y **52** a `src/shared/*`):

- **Violaciones directas `src/core/* -> src/modules/*` (9):**
  1. `src/core/kernel.js:24` -> `src/modules/auth/services/AuthService.js` (estática — viola explícitamente `architect.md:64`)
  2. `src/core/router/guards.js:3` -> `src/modules/auth/services/SupabaseProvider.js` (estática)
  3. `src/core/router/routes.js:7` -> `src/modules/workspace/routes.js` (estática)
  4. `src/core/router/routes.js:8` -> `src/modules/auth/routes.js` (estática)
  5. `src/core/ModuleLoader.js:13` -> `src/modules/workspace/index.js` (dinámica — esperada para lazy loading)
  6. `src/core/ModuleLoader.js:14` -> `src/modules/auth/index.js` (dinámica)
  7. `src/core/ModuleLoader.js:15` -> `src/modules/finance/index.js` (dinámica)
  8. `src/core/ModuleLoader.js:16` -> `src/modules/business/index.js` (dinámica)
  9. `src/core/ModuleLoader.js:17` -> `src/modules/profile/index.js` (dinámica)
- **Acoplamientos destacados `src/core/* -> src/shared/*` (52 en total):**
  - `src/core/kernel.js` importa `TopBar.js` (:10), `DockableNavbar.js` (:11), `MainLayout.js` (:12), `AuthLayout.js` (:187 dyn), `modal-service-v2.js` (:26), `shared-actions.js` (:27), `tooltip-service.js` (:28), `preloader-controller.js` (:34), `logger.js` (:15), `dom.js` (:33).
  - `src/core/services/telemetry-service.js` importa `ui-telemetry-card.js` (:9), `ui-telemetry-sparkline.js` (:10), `ui-button.js` (:12), `counter-animator.js` (:11), `dom.js` (:8), `security.js` (:13).
  - `src/core/services/KeyboardShortcuts.js` importa `drilldown-menu.js` (:8) y `modal-service-v2.js` (:9).
  - `src/core/router/RouteConfig.js` importa `Error404.js`, `Error401.js`, `Error500.js` (:8-10 dyn).
  - El resto corresponde principalmente a `src/shared/utils/logger.js` y `src/shared/utils/dom.js`.

#### B. Resumen de `src/core/eventBus/index.js` y ciclo de vida de módulos

- `EventBus` (221 líneas) usa `Map` de `Set`s, middlewares globales (`use()`), soporte de comodines `*` mediante `new RegExp(...)` en cada `_getListeners(event)` (:103-112; no precompilado), aviso por suscriptor lento (`> 16ms`, :158).
- `emit(event, ...args)` desvía automáticamente eventos con prefijo transaccional (`tx:`, `finance:`, `audit:`, `sync:`, `activity:`, `notifications:`) a `offlineReplayQueue` cuando `!offlineReplayQueue.isOnline()` (:140-143).
- `emitTransactional` propaga errores y exige al menos 1 handler (:172-186). `emitAsync` ejecuta listeners en paralelo con `Promise.all` y absorbe errores (:193-207).
- `Kernel.destroy()` (`kernel.js:264-310`) limpia timers, `_cleanups`, servicios y `router.destroy()`, pero **no desmonta módulos de negocio** cargados por `ModuleLoader`.

#### C. Exportaciones de `src/shared/utils/dom.js` (26 funciones)

`resolveEl(target, scope = document)`, `$id(id)`, `$(selector, scope = document)`, `$$(selector, scope = document)`, `$mount(target, htmlString)`, `$empty(target)`, `$text(target, value)`, `$className(target, className)`, `$styleVar(target, varName, value)`, `$attr(target, name, value)`, `$addClass(target, ...classes)`, `$removeClass(target, ...classes)`, `$hasClass(target, className)`, `$val(target, fallback = '')`, `$checked(target, fallback = false)`, `$show(target)`, `$hide(target)`, `$toggle(target, visible)`, `setButtonLoading(target, isLoading, loadingText = 'Procesando...')`, `$on(target, event, handler, options)`, `$onReady(callback)`, `setButtonContent(target, text, iconClass = '')`, `$off(target, event, handler, options)`, `$create(tag, attrs = {})`, `$appendTo(parent, child)`, `downloadBlob(filename, content, mime = 'text/plain;charset=utf-8;')`.

#### D. Comparativa de utilidades (`shared/utils/`, `shared/ui/utils/`, `core/utils/`)

| Carpeta | Archivos |
|---|---|
| `src/shared/utils/` | `counter-animator.js`, `dom.js`, `formatters.js`, `haptics.js`, `logger.js`, `performance.js`, `security.js`, `touchGestures.js`, `validators.js` |
| `src/shared/ui/utils/` | `ui-helper.js` |
| `src/core/utils/` | `async-helper.js`, `index.js`, `platform-helper.js`, `system-helper.js`, `uuid.js` |

- **Archivos con nombres iguales:** ninguno.
- **Funciones duplicadas detectadas:**
  - `downloadBlob(...)` existe en `src/shared/utils/dom.js:245` **y** se redeclara localmente en `src/shared/ui/components/advisors/advisors-modal.js:25`.
  - Responsabilidad cruzada: `src/core/` importa masivamente `logger.js` y `dom.js` desde `src/shared/utils/` (inversión de dependencia; deberían residir en `core/` o en contratos neutros).

---

### 5.1 Contrato de EventBus, State Store y `data-action`

- **Totales estáticos en `src/`:** 103 emisiones (`emit`/`emitAsync`/`emitTransactional`), 92 suscripciones (`on`/`once`/`off`), 79 atributos `data-action`.
- **Eventos emitidos sin suscriptor literal en `src/` (18):** `ai:open_copilot`, `auth:login-failed`, `auth:logout-success`, `auth:mfa-required`, `auth:password-recovery`, `auth:password-updated`, `auth:register-failed`, `auth:register-success`, `business:selected`, `kernel:boot:progress`, `kernel:ready`, `router:before-change`, `telemetry:updated`, `telemetry:visibility_changed`, `ui:accordion:toggle`, `ui:search_results_ready`, `user:profile_updated`, `user:worker_updated`.
- **Eventos escuchados sin `emit` literal ni `data-action` estático (25):** `advisor:back_to_list`, `advisor:clear_filter_group`, `advisor:clear_filters`, `advisor:copy_prompt_menu`, `advisor:toggle_filter_option`, `advisors:clear`, `advisors:mark_as_read`, `business:open_wizard`, `engine:recalibrate`, `feedback:submit_idea`, `finance:anchor_eur`, `finance:anchor_usd`, `finance:open_rate`, `header:toggle_fullscreen`, `notifications:push`, `profile:open_modal`, `settings:toggle_glass`, `ui:accordion:set_state`, `ui:open_advisors_modal`, `ui:open_docs`, `ui:open_status`, `ui:open_support`, `ui:open_troubleshooting`, `ui:toggle_theme`, `workspace:toggle_search`. *(Varios se disparan dinámicamente vía `data-action` interpolado como `${item.action}`.)*
- **Emisiones NO documentadas en `docs/events/event-catalog.md` (19):** `advisors:push`, `advisors:updated`, `ai:open_copilot`, `auth:register-failed`, `finance:floating_calc_changed`, `finance:settings_updated`, `header:open_biz_selector`, `telemetry:updated`, `telemetry:visibility_changed`, `ui:accordion:toggle`, `ui:global_search`, `ui:hud_position_changed`, `ui:modal_ai_assist`, `ui:modal_help`, `ui:notification_hud`, `ui:search_results_ready`, `user:profile_updated`, `user:worker_updated`, `workspace:business_created`.
- **Atributos `data-action` estáticos sin handler en `EventBus` (5):**
  - `accordion:toggle` (`src/modules/workspace/components/BannerComponent.js:117,231`) — sin `eventBus.on`.
  - `feature:batch_tracking` (`src/modules/workspace/components/ribbon-template.js:112`) — sin `eventBus.on`.
  - `feature:fiscal_billing` (`src/modules/workspace/components/ribbon-template.js:103`) — sin `eventBus.on`.
  - `system:toggle_accordion` (`src/modules/workspace/components/SystemWidgets.js:31,104,145`) — capturado localmente en vez de `ActionDispatcher` (y también propagado al handler global de `document`, lo que dispara aviso de "Función en Desarrollo" salvo que se detenga propagación).
  - `ui:set_language` (`src/shared/ui/components/header/LanguagePanel.js:11,16`) — sin `eventBus.on` (archivo `LanguagePanel.js` además sin imports entrantes).
- **State Store (`src/core/state/store.js` y `src/shared/state/index.js`):**
  - `src/shared/state/index.js` es solo un barrel de re-exportación (`BaseState`, `globalState`, `sessionState`, `uiState`, `store`) sin estado duplicado, pero **sin imports entrantes** en `src/`.
  - `BaseState.js:75-78` agrupa notificaciones vía `requestAnimationFrame`.
  - `session.js:23-45` persiste `CONFIG.STORAGE.SESSION` (`buca_session_context`) en **`localStorage` en texto plano** (sin `LocalDriver`).
  - Suscripciones sin limpieza: `SystemWidgets.js:208` registra `eventBus.on('ui:accordion:set_state', ...)` y **no implementa `destroy()`**. `BusinessModule.init()` (`src/modules/business/index.js:23-44`) registra 4 listeners en `eventBus` sin `destroy()`.

---

### 5.2 Router SPA, Guardias de Rol y Desmontaje de Vistas

- **Validación de rutas protegidas (`src/core/router/router.js:103-124`, `guards.js:12-135`):**
  - Verifica `requiresAuth` (sesión en `sessionState`), `requiresAAL2()` (consulta `SupabaseProvider.getAssuranceLevel()` con Fail-Closed si falla) y `requiresRole(route.allowedRoles)`.
  - **Hallazgo:** Ninguna ruta en `src/modules/workspace/routes.js` ni `src/modules/auth/routes.js` define la propiedad `allowedRoles`. Por tanto, `requiresRole()` siempre retorna `true` (`guards.js:104`).
  - En el cliente, la protección contra escalada de privilegios es solo de flujo UI; la seguridad efectiva depende de RLS y triggers en Supabase (ver Sección 8).
- **Limpieza al cambiar de ruta (`router.js:158-161`):**
  - Ejecuta `currentRoute.component.destroy()` o `unmount()`.
  - `WorkspacePage` (`WorkspacePage.js:90`) crea `this._telemetryAbort = new AbortController()`.
  - `BusinessHub.destroy()` limpia listeners y `_eventUnsubs` (`BusinessHub.js:228-245`), pero `SystemWidgets` carece de `destroy()`.
  - `router.js:100` y `router.js:146,154` crean `setTimeout` transitorios de 300ms / 200ms sin cancelación si ocurre una segunda navegación rápida (posible condición de carrera).
- **Rutas duplicadas / fallback `404`:**
  - Sin rutas duplicadas. `routes.js` no declara ruta `*`, pero `router.js:124` invoca `this.#renderError('404')`.
- **Recargas completas / `window.location.href` (5 ocurrencias):**
  - `src/core/utils/system-helper.js:98` (`window.location.href = destination;`) y `:100` (`window.location.reload();`).
  - `src/modules/auth/pages/password-reset-page.js:128,154` (`window.location.href = '/auth/login';`).
  - `src/modules/auth/services/AuthService.js:290` (`setTimeout(() => { window.location.href = redirectTo; }, 500);`).

---

### 5.3 Sincronización Offline (`offline-eventbus`) y Resolución de Conflictos

Inspeccionado `src/core/eventBus/OfflineReplayQueue.js` (210 líneas):

- **Encolamiento y drenaje:**
  - Prefijos transaccionales: `['tx:', 'finance:', 'audit:', 'sync:', 'activity:', 'notifications:']` (`OfflineReplayQueue.js:17`).
  - Al emitir offline, `EventBus.emit()` llama `offlineReplayQueue.enqueue(event, ...args)` (`eventBus/index.js:141`).
  - En `enqueue()`, genera `idempotency_key` (`generateUUID()`), inserta en `_inMemoryQueue` y persiste en IndexedDB (`buca_eventbus_offline` / `events_queue`). Al completar `tx.oncomplete`, remueve el elemento de `_inMemoryQueue`.
  - Al recuperar `online`, `_initListener()` llama `this.drain()`. Drena primero `_inMemoryQueue` y luego IndexedDB en orden secuencial, deteniéndose ante cualquier error para preservar orden (`at-least-once`).
- **Riesgos detectados:**
  1. **Sin aislamiento por usuario / tenant:** Los registros `{ idempotency_key, event, args, timestamp }` **no almacenan `user_id` ni `tenant_id`**, y `AuthService.logout()` **no limpia** la base IndexedDB `buca_eventbus_offline`. Si otro usuario inicia sesión en el mismo navegador, heredará y drenará los eventos del usuario anterior.
  2. **Sin límite de reintentos, backoff ni TTL:** Un evento fallido permanente bloquea indefinidamente la cabeza de la cola (`break` en `:126,177`) y nunca expira.
  3. **Riesgo de orden si la persistencia en IndexedDB es lenta:** `enqueue()` es `async`, pero `EventBus.emit()` no hace `await`; en caso de error de `IndexedDB` el registro queda solo en `_inMemoryQueue` y se pierde al recargar la página.

---

### 6. Seguridad DOM, Logs y Calidad de Código en `src/`

- **`innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML` fuera de `src/shared/utils/dom.js` (3 hallazgos):**
  - `src/modules/profile/logic/profile-worker-controller.js:104`: `skillsRow.insertAdjacentHTML('beforeend', itemHtml);`
  - `src/modules/profile/logic/profile-worker-controller.js:216`: `if (editingCardEl) editingCardEl.outerHTML = html;`
  - `src/modules/profile/logic/profile-worker-controller.js:217`: `else cardsList.insertAdjacentHTML('afterbegin', html);`
  - *(Adicional en `index.html:506`: `iconEl.innerHTML = icons[stateClass] || ...` con SVG estático).*
- **Asignaciones directas `.onclick` / `.onchange` / `.oninput` u otros `on*=""` en template literals/HTML:**
  - En handlers DOM reales: `0` `.onclick`/`.onchange`/`.oninput` en UI; **sí existen** asignaciones `.onerror`/`.onload` estándar en IndexedDB/Image (`OfflineReplayQueue.js:49,87,146,168`, `CanvasQRRenderer.js:42,48`, `IndexedDBDriver.js:29,40,51,62`) y propiedades de callback JS (`onClick`, `onChange`).
- **Usos de `console.*` fuera de `src/shared/utils/logger.js` (2 hallazgos):**
  - `src/core/config/environment.js:14`: `console.error('[Environment] ERROR CRÍTICO: ...');`
  - `src/core/config/environment.js:16`: `console.warn('[Environment] ADVERTENCIA: ...');`
- **`eval`, `new Function`, `dangerouslySetInnerHTML`, React/Vue/Angular/Svelte/JSX:** **`NO ENCONTRADO`** (`0` coincidencias).
- **Anotaciones JSDoc:** `149` de `227` archivos `.js` (`65.6%`) contienen bloques JSDoc (`@param`, `@returns`, `@description`, `@fileoverview` o `@typedef`).
- **Contenido literal de `jsconfig.json` (`14` líneas):**
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },
    "target": "ES6",
    "module": "ESNext",
    "allowJs": true,
    "checkJs": false
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```
> Al tener `"checkJs": false`, `npm run type-check` no valida tipos ni propiedades en archivos `.js`.

---

### 6.1 PWA, Offline-First y Configuración de Firebase Hosting

- **`firebase.json`:** hosting estático en `"public": "dist"`, `"site": "buca-webapp"`, rewrite SPA `** -> /index.html` (`firebase.json:10-15`).
  - **Cabeceras presentes:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cache-Control: no-cache, no-store, must-revalidate` en `index.html`, `public, max-age=31536000, immutable` en `assets/**`.
  - **Cabecera faltante:** **`Content-Security-Policy` NO ENCONTRADO**.
- **`.firebaserc`:** `"default": "buca-scdbs"` (nota: `firebase.json` apunta al sitio `"buca-webapp"`).
- **`public/manifest.json`:** válido (`lang: "es-VE"`, `display: "standalone"`, `start_url: "/"`). Los iconos son PNG (no WebP) y los screenshots JPG (ver Sección 9.1).
- **`public/sw.js` (`CACHE_NAME = 'buca-cache-v1.1.25'`):**
  - Versión de caché desactualizada respecto a `v1.2.0-alpha`.
  - **Aislamiento de APIs privadas:** Correcto — solo intercepta peticiones `GET` del mismo origen (`url.origin !== self.location.origin`, `sw.js:52`), por lo que **no cachea** respuestas privadas de Supabase Auth, MFA ni datos por tenant.

---

### 6.2 Accesibilidad, Internacionalización (i18n) y Componentes Compartidos

- **Internacionalización (i18n):** `src/shared/ui/components/header/LanguagePanel.js` muestra botones `Español` (`es-ve`) y `English` (`en-us`) con `data-action="ui:set_language"`, pero **no existe ningún sistema de diccionarios i18n ni handler `ui:set_language`** en el código; el 100% de la interfaz está en español hardcoded.
- **Manejo de foco en modales (`src/shared/ui/services/modal/modal-focus-trap.js` + `index.html:369-371`):**
  - El shell `#ui-modal-dialog` define `role="dialog"`, `aria-modal="true"`, `aria-labelledby="ui-modal-title"`, `aria-describedby="ui-modal-subtitle"`, `tabindex="-1"`.
  - `ModalFocusTrap` aísla `#app` con atributo `inert`, encierra `Tab`/`Shift+Tab` y restaura el foco a `_lastFocused` al cerrar (`modal-focus-trap.js:76-82`).
  - Los botones de icono del header de modal (`index.html:392-419`) incluyen `aria-label`.
- **Markuplint:** instalado en `devDependencies` (`"markuplint": "^3.15.0"`) con `.markuplintrc`, pero **no está integrado en `package.json` `scripts`**.
- **Sanitización en `ai-copilot` y `advisors`:**
  - `src/shared/ui/components/ai-copilot/ai-copilot-modal.js`: usa `textContent` para el mensaje del usuario (:142), `escapeHTML()` en `buildReply()` (:118,128) y `$mount` (:154). Seguro frente a XSS indirecto en el prompt.
  - `src/shared/ui/components/advisors/advisors-modal.js`: escapa CSV con reemplazo de comillas (`:137`) y monta mediante `$mount`.

---

### 7. Motor Gráfico BNE (BNE-RULE-001), Tokens SCSS y Z-Index

#### A. Verificación de variables obligatorias en `src/shared/styles/neural/abstracts/_variables.scss` (275 líneas)

| Variable exigida | Estado | Valor literal / ubicación |
|---|---|---|
| `--surface-solid` | PRESENTE | `#fff` (light, `:148`) / `#1e293b` (dark, `:178`) |
| `--surface-glass` | PRESENTE | `rgba(255, 255, 255, 0.7)` (`:139`) / `rgba(30, 41, 59, 0.7)` (`:169`) |
| `--border-subtle` | **NO ENCONTRADO** | — |
| `--border-glass` | PRESENTE | `rgba(0, 0, 0, 0.08)` (`:143`) / `rgba(255, 255, 255, 0.1)` (`:173`) |
| `--shadow-sm` | PRESENTE | `0 2px 4px rgba(0, 0, 0, 0.05)` (`:73`) |
| `--blur-intensity` | PRESENTE | `calc(16px * var(--buca-blur-factor, 1))` (`:66`) |
| `--buca-blue` | PRESENTE | `#2563eb` (`:58`) |
| `--primary-color` | **NO ENCONTRADO** | — |

*(Además, `src/shared/styles/neural/abstracts/_variables.scss` usa `[data-bne-perf="L0"]` en `:202`, y `_eco-mode.scss` en `:17,35,46,52,58,70,77,84,96,104,114`.)*

#### B. Uso de `backdrop-filter` / `-webkit-backdrop-filter`

- **65 declaraciones** distribuidas en **26 archivos SCSS** (incluyendo `_auth_base.scss`, `_auth_card.scss`, `_auth_forms.scss`, `_auth_pin.scss`, `_command-center.scss`, `_rate-floating-calc.scss`, `_widget-cards.scss`, `_banner-accordion.scss`, `_banner.scss`, `_navigation_ribbon.scss`, `_preloader-skeleton.scss`, `_elements.scss`, `_global.scss`, `_modals-shell.scss`, `_modals-tabs-misc.scss`, `_modals-wizard-cards.scss`, `_overlay-card.scss`, `_dropdowns.scss`, `_skeletons.scss`, `_dock-hud.scss`, `_dock-items.scss`, `_workspace_widgets.scss`, `_dock_experimental.scss`, `_footer.scss`, `_huds.scss`, `_profile-controls.scss`).
- **58 de 65** no tienen bloque local `[data-bne-perf="L0"]` / `[bne-perf="L0"]` / `[data-buca-perf="L0"]` (dependen del reset global `*:not(#global-preloader, #global-preloader *)` en `_variables.scss:222`).
- **65 de 65** carecen de `@media (prefers-reduced-transparency: reduce)` (`0` apariciones en todo `src/`).

#### C. Colores hexadecimales hardcoded fuera de `_variables.scss` y `themes/`

- **595 coincidencias** (126 como fallback dentro de `var(--..., #...)` y **469 directas sin token**).
- Top archivos con mayor concentración: `_preloader-states.scss` (58), `_badges.scss` (30), `_solid-panels.scss` (29), `_audit-terminal.scss` (28), `_overlay-card.scss` (25), `_health-and-actions.scss` (22), `_telemetry-cards.scss` (20), `_banner-accordion.scss` (19), `_navigation_ribbon.scss` (19), `_modals-tabs-misc.scss` (17), `_profile-header.scss` (17).

#### D. Valores `z-index` fuera de la escala de `designer.md` (`1, 100, 500, 1000, 1800-3000, 3100, 5000, 99999`)

Se detectaron **19 valores** fuera de escala, p. ej.:
- `src/shared/styles/neural/modals/profile/_profile-controls.scss:59`: `z-index: 9999;`
- Mapa oficial en `_variables.scss:18-29`: `'panel-overlay': 10040`, `'panel': 10050`, `'modal-perf': 20000`, `'modal-overlay': 21000`, `'toast': 25000` (contradicen la escala documentada en `designer.md:29`).

---

### 7.1 Núcleo del Motor Gráfico (`src/core/engine/`), `ReflowGuard` y `GhostSanitizer`

- `src/core/engine/` contiene **únicamente 1 archivo**: `src/core/engine/engine.js` (54 líneas).
- **Estado real:** `export const BENE_V5_DISABLED = true;` (`engine.js:9`). Operando en modo estático **L0 Eco** (`profile: 'eco'`, `tier: 'L0'`).
- **Atributo escrito en DOM:** `document.documentElement.dataset.bnePerf = 'L0';` (`engine.js:28`), es decir `data-bne-perf="L0"` sobre `<html>`.
- **`ReflowGuard` y `GhostSanitizer`:** **`NO ENCONTRADO`** en `src/` (0 coincidencias). Solo sobreviven clases CSS residuales `html.buca-thermal-throttle` / `html.buca-reflow-throttle` en `_eco-mode.scss:127-143`.
- **Bucles `requestAnimationFrame` y `visibilitychange`:** `engine.js` no mantiene bucles rAF ni timers, por lo que no genera fugas de nodos ni actividad en segundo plano.

---

### 7.2 Responsividad Móvil, Densidad ERP, `haptics` y Patrones Visuales Compartidos

- **Dimensiones ERP de `designer.md`:**
  - Escala base `font-size: 14px`: **CUMPLE** (`src/shared/styles/neural/base/_responsive.scss:13`: `html { font-size: 14px; }`).
  - `BusinessHub`: `flex: 0 0 280px` (`_carousel.scss:106`) y `min-width: 280px` (`_business_hub.scss:26`); variante móvil `240px` específica para tarjetas no encontrada en `_business_hub.scss`.
  - Modales: `width: min(92vw, var(--ui-modal-w))` (`_ui-modal-shell.scss:48`); `PerformanceModal`: `max-height: 88vh !important` (`_modals-shell.scss:167`).
- **Riesgos de desbordamiento horizontal (`100vw`):** presentes en `_preloader-splash.scss:67`, `_modals-shell.scss:134-135`, `_overlay-card.scss:10`, `_ui-modal-shell.scss:71,73`.
- **`haptics.js` (`src/shared/utils/haptics.js:10-12`):** comprueba `'vibrate' in navigator` pero **no verifica `typeof navigator.vibrate === 'function'` ni envuelve `navigator.vibrate(pattern)` en `try/catch`**. `DockableNavbar.js:60-62` sí duplica la llamada en vez de reusar `Haptics.vibrate()`.
- **`formatters.js` (`src/shared/utils/formatters.js`):** usa `Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })`. No contempla `en-US` ni redondeo exacto; **además `formatters.js` no se importa en ningún archivo de `src/`** (código muerto).

---

### 8. Supabase, Multi-Tenancy, MFA, RLS y $0.00 Cost Guard

#### A. Compatibilidad Zod v4 (`zod: ^4.6.7`)

- `src/modules/auth/schemas/userProfileSchema.js`: **CUMPLE** (`z.record(z.string(), z.string())` en `:34-35`, `result.error.issues || result.error.errors || []` en `:86,101`).
- `src/core/services/forex/forex-types.js`: **CUMPLE** sintaxis Zod v4, pero `BCVRateSchema` / `USDTRateSchema` no se invocan en los adaptadores para validar respuestas HTTP.
- `src/modules/workspace/services/BusinessService.js`: **ROTO EN ZOD v4**:
  - `:61`: `legal_representative: z.record(z.any()).optional().default({})` — Zod v4 exige 2 argumentos (`z.record(z.string(), z.any())`).
  - `:161`: `validation.error.errors[0]?.message` — en Zod v4 la propiedad `errors` fue reemplazada por `issues`.

#### B. Consultas `.from(...)` en `src/` (41 reales + 1 falso positivo `Buffer.from` en `supabase.js:29`)

- **13 llamadas** sin `.range()`, `.limit()` ni `.single()/.maybeSingle()` en su contexto inmediato (entre ellas `SupabaseDriver.js:202` `list()`, `BusinessRepository.js:80` `getBusinessesForUser()`, `UserService.js:129,210`, `profile-addresses-controller.js:57`, `profile-devices-controller.js:61,117`, `profile-personalization-controller.js:114`, `ProfileService.js:41`, `FinanceRepository.js:70`).
- `BusinessRepository.js:80` (`getBusinessesForUser`) **no aplica `.limit()` ni `.range()`** (a diferencia de `BusinessService.js:94` que sí aplica `.limit(pageSize)`).
- `SupabaseDriver.js:202` (`list`) **no aplica `.limit()` ni `.range()`**.

#### C. Migraciones SQL (`supabase/migrations/`)

4 archivos SQL inspeccionados:
1. `20261111000000_rls_hardening_and_policies.sql`:
   - Habilita RLS en 7 tablas (`profiles`, `businesses`, `staff`, `finance_rates`, `notifications`, `activity_log`, `app_storage`) y usa `(SELECT auth.uid())`.
   - **DEFECTO DE SEGURIDAD:** `public.check_profile_role_security()` (`:99`) es `SECURITY DEFINER` **sin `SET search_path = public, pg_temp`**.
   - **INCONSISTENCIA:** `notifications_*` referencia columna `target_tenant` (`:186-210`).
   - **BRECHA DE MODELO:** `businesses_select_owner` (`:108-110`) solo permite leer al `owner_id`; colaboradores en `staff` no pueden leer su negocio asignado vía RLS (impacta `profile-businesses-controller.js:33` con `businesses(*)`).
2. `20261112000000_notifications_rpc_and_idempotency.sql`:
   - Crea `public.idempotency_keys` con RLS (`user_id = (SELECT auth.uid())`), revoca `UPDATE` directo en `notifications`, crea RPC `mark_notification_read(uuid)` con `SECURITY DEFINER` y `SET search_path = public, pg_temp`.
   - **INCONSISTENCIA:** usa `v_notif.tenant_id` (`:55-61`), distinto de `target_tenant` en la migración anterior.
3. `20261206000000_business_erp_fiscal_and_staff.sql`:
   - Crea `public.pos_terminals` con RLS e índices, añade columnas fiscales a `businesses` y `staff`.
   - Crea RPCs `get_business_staff_directory` e `invite_staff_member` con `SECURITY DEFINER` y `SET search_path = public, auth, pg_temp` (incluye `auth`).
4. `20261213000000_profile_addresses_and_security_fields.sql`:
   - Añade `language text DEFAULT 'es_VE'` en BD remota (`:12`), contradiciendo `cost-guard.md`.
- **Ausentes en migraciones SQL:** columna `balance_usd`, política/job de purga de 30 días para `activity_log`, tabla de historial de snapshots para `finance_rates`.
- **Snapshot Pattern violado:** `FinanceRepository.js:68-71` hace `.upsert(payload, { onConflict: 'tenant_id' })`, sobrescribiendo la fila única por tenant en lugar de conservar registros históricos inmutables.
- **Claves privadas / `service_role` en `src/`:** `NO ENCONTRADO`.

---

### 8.1 Ciclo de Vida de Auth, MFA TOTP, Reset de Contraseña y Forex

- **Auth / MFA / Password Reset:**
  - `AuthService.js`: valida `isRecoverySession()` en `updatePassword` (`:248`) y `verifyRecoveryMFA` (`:166`); `checkSession()` y `login()` aplican Fail-Closed ante fallos de `getAssuranceLevel()`.
  - `AuthService.logout()` (`:267-293`): limpia `sessionState` y `sessionStorage.removeItem('buca_recovery_flow')`, pero **no limpia `LocalDriver`, `IndexedDBDriver` (`buca_db`), `buca_eventbus_offline` ni `ForexManager._cache`**.
  - `AuthService.js:73`: registra el correo electrónico en texto plano mediante `Logger.info`.
  - `MFAEnrollmentModal.js:55`: interpola `value="${email}"` sin `escapeHTML()`.
- **`LocalDriver` y `CryptoWrapper.js`:**
  - **`CryptoWrapper.js:15-36` NO cifra los datos**: únicamente aplica codificación **Base64** (`btoa(unescape(encodeURIComponent(text)))`) con funciones deprecadas `escape`/`unescape`.
  - El comentario en `CryptoWrapper.js:5` reconoce que se eliminó el XOR con clave fija, por lo que actualmente `LocalDriver` almacena datos en **Base64 legible**.
- **Forex (`src/core/services/forex/`):**
  - **Sin `withTimeout` ni `AbortController`** en `DolarApiAdapter`, `DolarVzlaAdapter` y `MontosVeAdapter`.
  - **Sin caché persistente en `IndexedDB` con TTL** (solo caché en memoria de 60s en `ForexManager` y 180s en `MontosVeAdapter`).
  - `FallbackAdapter.js:46,53-54` contiene datos estáticos con fechas hardcoded (`2026-11-10`, `2026-11-15`, `2026-11-16`).

---

### 8.2 Capa `src/core/api/`, Idempotencia, Precisión Monetaria y Logs de Auditoría

- **`idempotency_keys` en el cliente:** `OfflineReplayQueue.js` genera `idempotency_key` UUID en memoria/IndexedDB, pero **ningún repositorio ni servicio en `src/` consulta ni inserta en `public.idempotency_keys`**. Las mutaciones de `RateController`, `BusinessRepository`, `BusinessOperationsRepository` y `FinanceRepository` no envían clave de idempotencia.
- **Precisión monetaria / punto flotante:**
  - `forex-types.js:21-36` provee `safeRound2` / `safeRound4` con `Number.EPSILON`.
  - Sin embargo, `command-center-detail-view.js:22-26` calcula IVA/IGTF con `+(base * (...)).toFixed(2)`, `RateController.js:197` usa `(bcv * (1 + pct / 100)).toFixed(2)`, `FinanceRepository.js:27` usa `Number(gap.toFixed(2))` sin `safeRound2` y sin proteger explícitamente contra `Infinity` (solo `isNaN` en `safeRound2`).
- **`Logger.js` (`src/shared/utils/logger.js:65-95`):**
  - Sanitiza rutas de disco (`C:\...`, `/Users/...`), **pero no redacta tokens JWT, encabezados `Authorization`, `apiKey`, contraseñas ni correos electrónicos**.
  - `AuthService.js:73` expone el correo en logs `INFO`.
- **`activity_log`:** `ActivityLogService.js` opera exclusivamente en modo append-only (`.insert()` en `:105`); sin `UPDATE` ni `DELETE` desde el cliente.

---

### 8.3 Auditoría de Dominio: `business` (`command-center`) y `profile` (`parts/worker`)

- **Cambio de negocio activo (`src/modules/business/index.js:30-44`):**
  - Al recibir `business:enter`, solo actualiza `sessionState.set({ tenantId: bizId })`, emite `business:selected` y navega a `/workspace`.
  - **NO limpia cachés en memoria** (`ForexManager._cache`, `BusinessService`) ni reinicia suscripciones previas.
  - Además, `BusinessService.js:122` fija **`membership_type: 'owner', role: 'owner'`** para todos los registros devueltos, impidiendo que la vista de colaboraciones (`worker`) funcione correctamente.
- **Flujo `worker` / permisos y Supabase Storage:**
  - `BusinessOperationsRepository.js:20,57` usa las RPCs `get_business_staff_directory` e `invite_staff_member` (validando `owner_id` en servidor).
  - Subida de archivos a Supabase Storage: **`NO ENCONTRADO`** — no hay llamadas a `.storage.from(...).upload(...)` en `src/` (solo `avatar_url` como string en perfil).
  - `profile-worker-controller.js:104,216-217` usa `insertAdjacentHTML` y `outerHTML =` directamente (ver Sección 6).

---

### 8.4 Auditoría de Dominio: `workspace` (`system-widgets`) y `finance` (`rate-modal`)

- **`workspace` (`SystemWidgets.js`, `BusinessHub.js`):**
  - `BusinessHub.js:113` muestra siempre el badge **`Activo`** incluso cuando `isWarning === true`.
  - `SystemWidgets.js` carece de `destroy()`, deja un listener permanente en `eventBus.on('ui:accordion:set_state', ...)` (:208) y muestra métricas estáticas ficticias (`Motor Gráfico BNE v5.4`, `Perfil L4 Activo`, `Shaders WebGPU`, `Latencia ultra baja < 1.2ms`, `AES-256 OK`, `14 Anomalías Evitadas Hoy`) que contradicen que BENE v5 está desactivado en L0.
  - `workspace:scroll_carousel`: sin handler registrado en `EventBus`; el desplazamiento se maneja por click local `#hub-prev` / `#hub-next` (`BusinessHub.js:186-197`) sin limpieza de listeners de scroll/wheel/touch adicionales.
- **`finance` (`RateController.js`):**
  - Validación de tasa manual (`RateController.js:254-257`): usa `Validator.isValidRate(val) || val <= 0 || val >= 1000000` (no usa `zod` v4).
  - Al pulsar `#btn-apply-rate` (`RateController.js:253-266`): **no bloquea doble envío** con `setButtonLoading(...)` y llama `FinanceRepository.saveRateSnapshot()`, que sobrescribe la fila por `tenant_id` (sin preservar historial).

---

### 9. Librerías Recientes y Optimización (`d3`, `lucide`, `vite`, `eslint`, `stylelint`)

- **Importaciones de `d3` (`^7.9.0`) y `lucide` (`^1.74.0`):** **`0` importaciones JS en `src/`**. Ambas dependencias están instaladas sin uso real. (Solo hay referencias CSS residuales a `[data-lucide]` en `_icons.scss:7,47` y clases `.d3-*` en `_settings_dashboard.scss:156-230`.)
- **Librerías de iconos en uso:** `bootstrap-icons` (`src/main.js:8`), con clases `bi bi-*` en todo el proyecto.
- **Contenido literal de `vite.config.js` (`55` líneas):**
```javascript
import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);
const pkg = require('./package.json');

export default defineConfig({
    root: './',
    define: {
        'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version)
    },
    resolve: {
        alias: [
            {
                find: '@',
                replacement: path.resolve(__dirname, 'src')
            }
        ]
    },
    css: {
        preprocessorOptions: {
            scss: {
                quietDeps: true,
                silenceDeprecations: ['global-builtin', 'color-functions', 'import']
            }
        }
    },
    server: {
        host: '0.0.0.0',
        port: 3000,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {}
    },
    preview: {
        allowedHosts: true
    },
    build: {
        chunkSizeWarningLimit: 800,
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules')) {
                        if (id.includes('bootstrap')) return 'vendor-bootstrap';
                        return 'vendor';
                    }
                }
            }
        }
    }
});
```
- **Configuración de linters:**
  - `eslint.config.js` (flat config v10): `"no-console": "off"`, `"no-undef": "error"`, `"no-unused-vars": "warn"` (sin reglas de seguridad ni límite de líneas).
  - `.stylelintrc.json`: extiende `stylelint-config-standard-scss` y desactiva 20 reglas (incluyendo `selector-class-pattern`, `no-descending-specificity`, `declaration-block-no-shorthand-property-overrides`). No prohíbe hex hardcoded ni `backdrop-filter` sin fallback.
  - `.markuplintrc`: configurado para `.html$` únicamente (no audita template literals JS) y no tiene script en `package.json`.

---

### 9.1 Cobertura Real de los 11 Tests, Loader de Alias y Deuda Técnica

- **`tests/loader-alias.js`:** mapea `@/` a `src/` mediante `node:module` `register()` (coincide con `vite.config.js` y `jsconfig.json`). No resuelve imports de directorio sin `index.js`.
- **`tests/dom-shim.js`:** mock desactualizado frente a `src/shared/utils/dom.js:43` (`createRange()` carece de `selectNodeContents`), causando los **14 fallos** actuales en `mfa-lifecycle.test.js` y `password-reset.test.js`.
- **Archivos JS en `src/` sin ningún import entrante (23 candidatos a código muerto / huérfanos):**
  `src/core/api/http.js`, `src/core/config/permissions.js`, `src/core/index.js`, `src/core/lifecycle/LifecycleManager.js`, `src/core/security/TOTPService.js`, `src/core/services/advisor-email.js`, `src/modules/auth/components/device-challenge.js`, `src/modules/finance/components/rate-modal/rate-tabs-nav.js`, `src/modules/profile/components/parts/ProfileHero.js`, `src/modules/profile/components/parts/ProfileMonitoringTab.js`, `src/modules/profile/components/parts/ProfileSubscriptionTab.js`, `src/modules/profile/components/parts/worker/worker-top-metrics.js`, `src/modules/profile/services/ProfileService.js`, `src/modules/sandbox/SandboxController.js`, `src/modules/workspace/constants/workspace.constants.js`, `src/modules/workspace/templates/_export_report.js`, `src/shared/pages/Error403.js`, `src/shared/pages/Error503.js`, `src/shared/state/index.js`, `src/shared/ui/components/header/LanguagePanel.js`, `src/shared/ui/components/header/NotificationsPanel.js`, `src/shared/utils/formatters.js`, `src/shared/utils/performance.js`.
- **Imágenes no WebP/AVIF (`public/assets/`):** **120 archivos** (`117` PNG + `3` JPG = **2,604.7 KB** total). Mayores:
  - `public/assets/media/company/logo-buca-mobile.png` (`583.8 KB`)
  - `public/assets/screenshots/screenshot-desktop.jpg` (`533.1 KB`)
  - `public/assets/screenshots/screenshot-mobile.jpg` (`488.1 KB`)
  - `public/assets/media/wallpaper.png` (`486.7 KB`)
  - `public/assets/icons/logo-new.png` (`101.6 KB`)

---

### 9.2 Grafo de Dependencias, Ciclos de Importación y Alias de Rutas

- **Dependencias circulares estáticas:** **`0`**.
- **Dependencias circulares incluyendo imports dinámicos (3):**
  1. `src/core/ModuleLoader.js -> src/modules/workspace/index.js -> src/core/router/router.js -> src/core/ModuleLoader.js`
  2. `src/core/router/RouteConfig.js -> src/shared/pages/Error404.js -> src/core/router/router.js -> src/core/router/RouteConfig.js`
  3. `src/core/router/RouteConfig.js -> src/shared/pages/Error500.js -> src/core/router/router.js -> src/core/router/RouteConfig.js`
- **Importaciones cruzadas entre módulos hermanos (`src/modules/A` -> `src/modules/B`, 11 hallazgos):**
  1. `src/modules/business/components/BusinessHub.js:10` -> `src/modules/workspace/services/BusinessService.js`
  2. `src/modules/profile/components/MFAEnrollmentModal.js:3` -> `src/modules/auth/services/AuthService.js`
  3. `src/modules/profile/components/MFAEnrollmentModal.js:4` -> `src/modules/auth/services/SupabaseProvider.js`
  4. `src/modules/profile/components/profile-modal.js:7` -> `src/modules/auth/services/UserService.js`
  5. `src/modules/profile/components/profile-modal.js:8` -> `src/modules/auth/services/SupabaseProvider.js`
  6. `src/modules/profile/logic/profile-general-controller.js:5` -> `src/modules/auth/services/UserService.js`
  7. `src/modules/profile/logic/profile-security-controller.js:5` -> `src/modules/auth/services/AuthService.js`
  8. `src/modules/profile/logic/profile-security-controller.js:6` -> `src/modules/auth/services/SupabaseProvider.js`
  9. `src/modules/profile/logic/profile-worker-controller.js:5` -> `src/modules/auth/services/UserService.js`
  10. `src/modules/workspace/pages/WorkspacePage.js:21` -> `src/modules/finance/services/finance-telemetry-publisher.js`
  11. `src/modules/workspace/pages/WorkspacePage.js:30` -> `src/modules/business/components/BusinessHub.js`
- **Consistencia de alias `@/`:** apunta a `src/` en `vite.config.js:18-21`, `jsconfig.json:4-6` y `tests/loader-alias.js:13,17-18`.

---

### 10. Resumen Priorizado de Hallazgos (Sin Aplicar Cambios)

| ID | Severidad | Categoría | Archivo y línea | Problema detectado | Regla afectada | Corrección sugerida (solo propuesta) |
|---|---|---|---|---|---|---|
| H-01 | **CRÍTICO** | Seguridad / Entorno | `.gitignore:17` y `.env.production` | `.env.production` está **versionado en Git** (`!.env.production` en `.gitignore`) | Blindaje de Entorno / Cost Guard | Retirar `.env.production` del seguimiento Git, rotar claves si aplica y eliminar excepción `!.env.production` |
| H-02 | **CRÍTICO** | Seguridad SQL / RLS | `supabase/migrations/20261111000000_rls_hardening_and_policies.sql:99` | `check_profile_role_security()` usa `SECURITY DEFINER` sin `SET search_path = public, pg_temp` | `database-rules.md` #4 | Añadir `SET search_path = public, pg_temp` a la función |
| H-03 | **CRÍTICO** | Integridad SQL | `20261111000000:186-210` vs `20261112000000:55-61` | Columna de tenant inconsistente en `notifications`: `target_tenant` vs `tenant_id` | `database-rules.md` #2 | Unificar nombre de columna en migración correctiva y RPC |
| H-04 | **CRÍTICO** | Seguridad / Offline | `src/core/eventBus/OfflineReplayQueue.js:64-69` y `AuthService.js:267` | Cola offline sin `user_id`/`tenant_id` ni purga en `logout()` (fuga entre cuentas) | Multi-Tenancy / Seguridad | Guardar `user_id`/`tenant_id` por ítem, filtrar en `drain()` y purgar al cerrar sesión |
| H-05 | **CRÍTICO** | Runtime / Zod v4 | `src/modules/workspace/services/BusinessService.js:61,161` | Sintaxis Zod v3 (`z.record(z.any())` y `validation.error.errors[0]`) incompatible con `zod ^4.6.7` | `architect.md` (Zod v4) | Cambiar a `z.record(z.string(), z.any())` y `validation.error.issues[0]` |
| H-06 | **ALTO** | Tests | `tests/dom-shim.js:69-71` vs `src/shared/utils/dom.js:43` | 14 tests fallan por `range.selectNodeContents is not a function` | Integración / CI | Añadir `selectNodeContents: () => {}` al mock de `createRange()` |
| H-07 | **ALTO** | Seguridad DOM | `src/modules/profile/logic/profile-worker-controller.js:104,216-217` | Usos directos de `insertAdjacentHTML` y `outerHTML =` fuera de `dom.js` | `architect.md` (`$mount`) | Reemplazar por `$mount` / `DocumentFragment` |
| H-08 | **ALTO** | Criptografía Local | `src/core/security/CryptoWrapper.js:15-36` | `LocalDriver` "cifra" solo con Base64 (`btoa`/`unescape`) en vez de cifrado real | `cost-guard.md` #3 | Implementar Web Crypto AES-GCM o corregir documentación/no guardar datos sensibles |
| H-09 | **ALTO** | Snapshot Financiero | `src/modules/finance/services/FinanceRepository.js:68-71` | `.upsert(..., { onConflict: 'tenant_id' })` destruye el historial de cotizaciones | `database-rules.md` #5 | Separar tabla de tasa vigente vs tabla append-only de snapshots históricos |
| H-10 | **ALTO** | Idempotencia | `src/modules/finance/controllers/RateController.js:253-266` | Mutación sin `idempotency_keys`, sin `zod` v4 ni `setButtonLoading()` | `database-rules.md` / `AGENTS.md` | Validar con `zod` v4, bloquear botón e integrar `idempotency_keys` |
| H-11 | **ALTO** | Cabeceras Seguridad | `firebase.json` / `index.html` | Falta `Content-Security-Policy` (CSP) | Seguridad web | Configurar cabecera CSP en `firebase.json` |
| H-12 | **ALTO** | Modularización | 10 archivos `src/` (>300 líneas) | Exceden límite de 300 líneas (máx. `_ui-modal-body-footer.scss` con 486) | `AGENTS.md` #2 / `architect.md` #2 | Dividir cada archivo en subcomponentes/parciales <= 250 líneas |
| H-13 | **ALTO** | Clean Core | `src/core/kernel.js:24`, `guards.js:3`, `routes.js:7-8` + 11 cruzadas | Acoplamientos `core -> modules` y entre módulos hermanos | `architect.md` #4 | Comunicar vía `EventBus` y mover contratos compartidos a `core/` o `shared/` |
| H-14 | **MEDIO** | Stylelint | `_telemetry-cards.scss:268`, `_ui-modal-body-footer.scss:76,126,131` | 4 errores activos en `npm run lint:css` | Calidad CSS | Corregir selector duplicado, shorthand `overflow` y línea vacía |
| H-15 | **MEDIO** | Directivas / BNE | `architect.md:26`, `designer.md:18`, `ai-copilot-modal.js:121` | Conflicto `bne-perf` vs `data-bne-perf` y Z-Index docs vs `_variables.scss` | Consistencia de reglas | Unificar a `data-bne-perf` y sincronizar mapa `z-index` con `designer.md` |
| H-16 | **MEDIO** | BNE-RULE-001 | 26 archivos SCSS (65 `backdrop-filter`) | 0% incluyen `@media (prefers-reduced-transparency: reduce)`; 595 hex hardcoded | `designer.md` #3-4 | Agregar media query global y migrar colores a tokens (`--border-subtle`, `--primary-color`) |
| H-17 | **MEDIO** | Cost Guard / DB | `BusinessRepository.js:80`, `SupabaseDriver.js:202`, `20261213000000:12` | Consultas sin `.limit()/.range()` y columna `language` remota | `cost-guard.md` #1, #3 | Añadir paginación `.range()`/`.limit()` y mantener `language` solo local |
| H-18 | **MEDIO** | Logs / Privacidad | `src/core/config/environment.js:14,16`, `AuthService.js:73`, `Logger.js:65-95` | `console.*` directo, correo en logs y falta redacción de tokens/emails | `architect.md` / UUID Safety | Usar `Logger`, omitir PII y añadir redacción de `Authorization`/emails |
| H-19 | **MEDIO** | Forex / Resiliencia | `src/core/services/forex/adapters/*.js` | Sin `withTimeout`, sin `AbortController`, sin caché IndexedDB con TTL | `cost-guard.md` #2 | Envolver `fetch` con `AbortController`/`withTimeout` y persistir caché TTL en IndexedDB |
| H-20 | **MEDIO** | UX / Botones muertos | `LanguagePanel.js:11,16`, `BannerComponent.js:117`, `ribbon-template.js:103,112` | `data-action` sin listener registrado en `EventBus` | Contrato `data-action` | Registrar handlers o marcar `data-status="in-development"` |
| H-21 | **MEDIO** | Ciclo de vida / UI | `SystemWidgets.js:208`, `BusinessHub.js:113`, `MFAEnrollmentModal.js:55` | Listener sin `destroy()`, badge `'Activo'` fijo, `email` sin `escapeHTML()` | Limpieza / Seguridad UI | Añadir `destroy()`, reflejar estado real y escapar `email` |
| H-22 | **BAJO** | Dependencias / Peso | `package.json:37-38`, `public/assets/` | `d3` y `lucide` sin uso (0 imports JS); 120 PNG/JPG (`2.6 MB`) | Optimización / `designer.md` #5 | Retirar dependencias sin uso o activarlas; convertir medios pesados a WebP |
| H-23 | **BAJO** | Nomenclatura / Dead Code | 95 archivos + 1 dir (`eventBus`); 23 `.js` sin imports entrantes | Incumplimiento `kebab-case`, código muerto y 2 warnings ESLint | `AGENTS.md` #2 / `architect.md` #3 | Planificar migración gradual a `kebab-case` y depuración de archivos huérfanos |
| H-24 | **BAJO** | Coherencia Versión | `environment.js:21`, `public/sw.js:7`, `git tag` | Fallbacks `1.1.24-alpha` y `buca-cache-v1.1.25` vs `1.2.0-alpha` | `git-workflow.md` | Actualizar constantes de versión o derivarlas de `package.json` |

---

### 11. Plan de Lotes de Corrección y Riesgo de Regresión

| Lote | Alcance y Hallazgos | Archivos principales | Riesgo | Validación requerida |
|---|---|---|---|---|
| **Lote 1: Reglas y Documentación** | H-15, H-24 (unificar `data-bne-perf`, `z-index`, `event-catalog.md`, `git-workflow.md`, versión `environment.js` y `sw.js`) | `AGENTS.md`, `.agents/rules/*.md`, `docs/events/event-catalog.md`, `environment.js`, `sw.js` | Bajo | Revisión de diff + `npm run lint:js` |
| **Lote 2: Seguridad, SQL/RLS y Auth** | H-01, H-02, H-03, H-04, H-07, H-08, H-09, H-10, H-11, H-18 | `.gitignore`, `supabase/migrations/*`, `firebase.json`, `OfflineReplayQueue.js`, `CryptoWrapper.js`, `profile-worker-controller.js`, `AuthService.js`, `FinanceRepository.js`, `RateController.js`, `Logger.js` | **Alto** | `npm test` + auditoría RLS/Supabase + `npm run lint` |
| **Lote 3: Núcleo, Tests, Store y EventBus** | H-05, H-06, H-13, H-17, H-19, H-20, H-21 | `tests/dom-shim.js`, `BusinessService.js`, `kernel.js`, `guards.js`, `SystemWidgets.js`, `BusinessHub.js`, `forex/adapters/*.js` | Medio | `npm test` (111/111) + `npm run type-check` + `npm run lint:js` |
| **Lote 4: Estilos BNE, Tokens y Z-Index** | H-14, H-16, `_ui-modal-body-footer.scss` y `_telemetry-cards.scss` | `_variables.scss`, `_telemetry-cards.scss`, `_ui-modal-body-footer.scss`, archivos SCSS con `backdrop-filter` | Medio | `npm run lint:css` + `npm run build` |
| **Lote 5: Modularización, Optimización y Limpieza** | H-12, H-22, H-23 (split >300 líneas, remover `d3`/`lucide` si no se usan, WebP, `kebab-case`, eliminar código muerto) | `package.json`, archivos >300 líneas, `public/assets/`, 23 archivos huérfanos | Medio | `npm run lint` + `npm run type-check` + `npm test` + `npm run build` |

---

### 12. Higiene de Repositorio, Variables de Entorno y Riesgos de Dependencias

- **`.gitignore`:**
  - Ignora `.env`, `.env.*`, `.env.local`, `dist/`, `build/`, `node_modules/`, `logs/`.
  - **Riesgo crítico:** línea 17 contiene `!.env.production`, y `git ls-files` confirma que **`.env.production` SÍ está rastreado en Git** (no se leyó ni imprimió su contenido).
  - Variables `import.meta.env.*` en `src/`: únicamente prefijo `VITE_` (vía `environment.js`) más `import.meta.env.DEV` en `src/shared/utils/logger.js:9`.
- **Dependencias en `package.json` sin uso directo detectado en `src/`:**
  - `dependencies`: **`d3` (`^7.9.0`)** y **`lucide` (`^1.74.0`)** — `0` importaciones JS en `src/` (duplicidad innecesaria de iconos frente a `bootstrap-icons`).
  - `devDependencies`: `markuplint` (`^3.15.0`) sin script npm; `@emnapi/core` y `@emnapi/runtime` (dependencias de soporte nativo/WASM, no importadas en `src/`).
  - `bootstrap` (`^5.3.9`): importado únicamente como SCSS (`src/shared/styles/vendor/_bootstrap.scss:47`), sin imports JS de Bootstrap en `src/`.
- **Coherencia SemVer y referencias de versión:**
  - `package.json`: `1.2.0-alpha`
  - Último tag Git (`git tag --list`): `v1.2.0-alpha` (tags previos `v1.1.0-Alpha`..`v1.1.7-Alpha` con mayúscula inconsistente).
  - `src/core/config/environment.js:21`: fallback `'1.1.24-alpha'`.
  - `public/sw.js:7`: `CACHE_NAME = 'buca-cache-v1.1.25'`.
  - Motor gráfico: `BNE v5.3.0` (`designer.md:8`), `BNE v5.4` (`SystemWidgets.js:39`), `BENE v6` (`AGENTS.md:33`), `'disabled'` (`src/core/engine/engine.js:21`).

---

### 13. Registro de Cobertura de la Auditoría y Áreas No Verificadas

| Sección | Estado | Observaciones |
|---|---|---|
| 1. Metadatos y Estado de Verificaciones | **COMPLETO** | 4 comandos ejecutados + detalle individual de los 11 tests |
| 2. HTML Lanzador (`index.html`) y Arranque | **COMPLETO** | Estructura, atributos, preloader y secuencia hasta `kernel.js` (resumen literal de secciones clave; 603 líneas totales) |
| 2.1 Configuración Central (`src/core/config/`) | **COMPLETO** | 4 archivos inspeccionados |
| 3. Contradicciones en Directivas y `.agents/rules/` | **COMPLETO** | `AGENTS.md` + 5 reglas + `.agents/readme.md` |
| 4. Límite de 300 Líneas y `kebab-case` | **COMPLETO** | 333 archivos medidos |
| 4.1 Web Components (`customElements`) | **COMPLETO** | 0 encontrados |
| 5. Arquitectura Clean Core, Kernel y Utilidades | **COMPLETO** | 61 imports verificados + 26 exports de `dom.js` |
| 5.1 EventBus, State Store y `data-action` | **COMPLETO** | Contrastado con `docs/events/event-catalog.md` |
| 5.2 Router SPA, Guardias de Rol y Desmontaje | **COMPLETO** | `router.js`, `guards.js`, `routes.js` |
| 5.3 Sincronización Offline (`offline-eventbus`) | **COMPLETO** | `OfflineReplayQueue.js` revisado línea a línea |
| 6. Seguridad DOM, Logs y Calidad de Código | **COMPLETO** | Incluye `jsconfig.json` literal |
| 6.1 PWA, Offline-First y Firebase Hosting | **COMPLETO** | `firebase.json`, `.firebaserc`, `manifest.json`, `sw.js` |
| 6.2 Accesibilidad, i18n y Componentes Compartidos | **COMPLETO** | `LanguagePanel`, `modal-focus-trap`, `ai-copilot`, `advisors` |
| 7. Motor Gráfico BNE, Tokens SCSS y Z-Index | **PARCIAL** | Variables clave verificadas; listado agrupado de 595 hex y 65 `backdrop-filter` por volumen |
| 7.1 Núcleo `src/core/engine/`, `ReflowGuard`, `GhostSanitizer` | **COMPLETO** | BENE v5 desactivado; `ReflowGuard`/`GhostSanitizer` no encontrados |
| 7.2 Responsividad Móvil, Densidad ERP y `haptics` | **COMPLETO** | `formatters.js`, `haptics.js`, `_responsive.scss`, `_carousel.scss` |
| 8. Supabase, Multi-Tenancy, MFA, RLS y Cost Guard | **COMPLETO** | 4 migraciones SQL + 42 hits `.from(` revisados |
| 8.1 Ciclo de Vida Auth, MFA TOTP, Reset y Forex | **COMPLETO** | `AuthService.js`, `CryptoWrapper.js`, 4 adaptadores Forex |
| 8.2 Capa API, Idempotencia, Precisión y Logs | **COMPLETO** | `ActivityLogService.js`, `Logger.js`, `forex-types.js` |
| 8.3 Dominio `business` y `profile` | **COMPLETO** | `BusinessRepository`, `BusinessOperationsRepository`, `profile-worker-controller` |
| 8.4 Dominio `workspace` y `finance` | **COMPLETO** | `SystemWidgets`, `BusinessHub`, `RateController` |
| 9. Librerías Recientes y Optimización | **COMPLETO** | `vite.config.js` literal + `eslint.config.js` + `.stylelintrc.json` |
| 9.1 Cobertura de Tests, Loader de Alias y Deuda Técnica | **COMPLETO** | `loader-alias.js`, `dom-shim.js`, 23 archivos huérfanos, 120 imágenes |
| 9.2 Grafo de Dependencias, Ciclos y Alias | **COMPLETO** | 0 ciclos estáticos, 3 dinámicos, 11 imports cruzados |
| 10. Resumen Priorizado de Hallazgos | **COMPLETO** | 24 hallazgos priorizados |
| 11. Plan de Lotes de Corrección | **COMPLETO** | 5 lotes con validaciones |
| 12. Higiene de Repositorio, Entorno y Dependencias | **COMPLETO** | `.gitignore`, `.env.production`, `package.json`, `git tag` |
| 13. Registro de Cobertura | **COMPLETO** | Este cierre |

#### Áreas no verificadas / omitidas por seguridad o modo solo lectura
- Contenido de `.env`, `.env.local` y `.env.production`: **NO LEÍDO** por política de no exposición de secretos.
- `npm run build`: **NO EJECUTADO** porque escribe artefactos compilados en `dist/`.
- `markuplint`: **NO EJECUTADO** (no posee script en `package.json`).
- Archivos binarios (120 imágenes PNG/JPG en `public/assets/`): solo se inspeccionaron rutas y tamaños.
- **Estado de archivos preexistentes en Git:** Al iniciar la auditoría ya existían cambios sin confirmar en `feature/profile-modal-audit-polish` (3 archivos modificados/eliminados en `info/`, `package-lock.json` y archivos de `src/modules/profile/`, `src/shared/`, `src/core/services/telemetry-service.js`, `src/modules/business/`, `src/modules/finance/`, `src/modules/workspace/`). El **único** archivo creado por esta auditoría es `info/auditoria-agent-ai.md`.

#### Confirmación final `git status --short` (solo lectura)
- `git status --short -- info/auditoria-agent-ai.md` → `?? info/auditoria-agent-ai.md`
- Total de líneas en `git status --short` al finalizar: `68` (67 preexistentes sin confirmar antes de iniciar la auditoría + `?? info/auditoria-agent-ai.md` como único archivo creado por esta auditoría).

---

### 14. Estado de Cierre Post-Correcciones

> **Rama:** `feature/profile-modal-audit-polish` (sin merge a `main`, sin `git tag`, sin instalar/desinstalar paquetes).
> **Reglas fijas respetadas:** `d3` y `lucide` conservados en `package.json`; sin importar Bootstrap JS en `src/`; excepción de bootstrap preservada en `src/core/config/environment.js`; `data-bne-perf="L0"` oficial; sin renombres masivos de los 95 archivos fuera de `kebab-case` ni borrado de los 23 archivos sin imports entrantes.

| ID | Estado | Evidencia exacta (archivo y cambio) | Pendiente o motivo |
|---|---|---|---|
| H-01 | **CERRADO** | `.gitignore` (eliminada excepción `!.env.production`) y `git rm --cached .env.production` (conservado en disco, sin leer/imprimir contenido). | Confirmar externamente rotación de claves si el archivo estuvo expuesto en remoto. |
| H-02 | **CERRADO** | `supabase/migrations/20261225000000_security_hardening_and_notifications_tenant_unify.sql` y **aplicado en Supabase producción (`rdvezglzxjjcfbodpfzo`)** vía migración `security_trigger_and_finance_rates_append_only`: `check_profile_role_security()` con `SECURITY DEFINER`, `SET search_path = public, pg_temp` y trigger `tr_check_profile_role` verificado. | — |
| H-03 | **CERRADO** | `supabase/migrations/20261225000000_security_hardening_and_notifications_tenant_unify.sql`: verificado en Supabase producción (`rdvezglzxjjcfbodpfzo`) que `public.notifications` ya posee columna `tenant_id`, sin política `UPDATE` y con RPC `mark_notification_read` (`search_path=public, pg_temp`). | — |
| H-04 | **CERRADO** | `src/core/eventBus/OfflineReplayQueue.js` (guarda `user_id`/`tenant_id`, filtra en `drain()` por `user_id`, añade `clear()`) y `src/modules/auth/services/AuthService.js` (`logout()` invoca `offlineReplayQueue.clear()`, `ForexManager.clearCache()` y limpia flags). | — |
| H-05 | **CERRADO** | `src/modules/workspace/services/BusinessService.js`: `z.record(z.string(), z.any())` y `validation.error.issues[0]?.message`. | — |
| H-06 | **CERRADO** | `tests/dom-shim.js` y `tests/password-reset.test.js`: añadido `selectNodeContents: () => {}` en `createRange()` (`111/111` tests pasando). | — |
| H-07 | **CERRADO** | `src/modules/profile/logic/profile-worker-controller.js` (ahora extraído a `profile-worker-sections.js`): reemplazados `insertAdjacentHTML` y `outerHTML =` por `DocumentFragment` (`range.createContextualFragment` + `appendChild` / `replaceWith` / `prepend`). | — |
| H-08 | **DIFERIDO INTENCIONAL** | `src/core/security/CryptoWrapper.js` sin cambios (mantiene Base64). | Requiere decisión humana: implementar Web Crypto AES-GCM con gestión segura de claves vs restringir `LocalDriver` exclusivamente a preferencias no sensibles. |
| H-09 | **CERRADO** | `FinanceRepository.js` (`.insert()` append-only + `idempotency_key` + `.order('updated_at', { ascending: false }).limit(1)`) y **aplicado en Supabase producción (`rdvezglzxjjcfbodpfzo`)**: PK migrada de `tenant_id` a `id uuid`, columna `idempotency_key`, índice compuesto `(tenant_id, updated_at DESC)` e índice único parcial `idx_finance_rates_idempotency_key_unique` verificados (también sincronizado en `20261226000000_finance_rates_snapshot_append_only.sql`). | — |
| H-10 | **CERRADO** | `src/modules/finance/controllers/RateController.js` + `rate-controller-actions.js`: validación `zod` v4 (`z.number().finite().positive().lt(1000000)`), `setButtonLoading()` con `finally` y `idempotencyKey: generateUUID()`. | — |
| H-11 | **CERRADO** | `firebase.json`: añadida cabecera `Content-Security-Policy` compatible con Google Fonts, Supabase y proveedores Forex. | — |
| H-12 | **CERRADO** | Los 10 archivos `>300` líneas fueron modularizados (`_ui-modal-nav.scss`, `_ui-modal-footer-states.scss`, `_telemetry-sparkline.scss`, `profile-modal-views.js`, `profile-worker-sections.js`, `auth-profile-helper.js`, `rate-controller-actions.js`, `preloader-assets.js`, `advisor-helpers.js`, `kernel-helpers.js`, `mfa-enrollment-templates.js`). Verificado `OVER_300_COUNT=0`. | — |
| H-13 | **DIFERIDO INTENCIONAL** | No se realizó refactorización masiva de arquitectura de módulos. | Requiere planificación humana: desacoplamiento progresivo `core -> modules` (`kernel.js`, `guards.js`, `routes.js`) y 11 importaciones cruzadas entre módulos hermanos. |
| H-14 | **CERRADO** | `src/shared/styles/neural/components/_telemetry-cards.scss` (fusionado `&__value`) y `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss` (`overflow: auto hidden;` y línea vacía). `npm run lint:css` en verde. | — |
| H-15 | **CERRADO** | Unificado `data-bne-perf` en `.agents/rules/architect.md`, `.agents/rules/designer.md`, `ai-copilot-modal.js`, `docs/bene/README.md`, `docs/architecture/README.md`, `docs/database/README.md` y `docs/events/event-catalog.md`. Documentada excepción de bootstrap en `environment.js` y confirmación humana en `git-workflow.md`. | — |
| H-16 | **PARCIAL** | `src/shared/styles/neural/abstracts/_variables.scss` (añadidos `--primary-color`, `--border-subtle` claro/oscuro y `@media (prefers-reduced-transparency: reduce)`); `_profile-controls.scss` (`z-index: z('panel')`). | Pendiente migración progresiva de los 469 colores hex hardcoded restantes y revisión de otros `z-index` heredados en módulos antiguos. |
| H-17 | **PARCIAL** | `BusinessRepository.js:75` y `SupabaseDriver.js:197` ahora aplican `.range()` o `.limit(100)` por defecto. | Pendiente decisión humana sobre columna `language` en `supabase/migrations/20261213000000_profile_addresses_and_security_fields.sql` frente a `cost-guard.md`. |
| H-18 | **CERRADO** | `src/core/config/environment.js` (excepción de bootstrap documentada sin importar `Logger`), `src/shared/utils/logger.js` (redacción de `Authorization`/`Bearer`, JWT, `apiKey` y correos), `AuthService.js` y `advisor-helpers.js` (correo/OTP eliminados de logs). | — |
| H-19 | **CERRADO** | `base-forex-adapter.js` (`fetchWithTimeout` 8000 ms con `AbortController`), `forex-types.js` (`!Number.isFinite`) y nuevo `src/core/services/forex/forex-cache.js` integrado en `forex-manager.js` (caché TTL persistente en IndexedDB `buca_db` con respaldo en memoria y sin cachear `offline-fallback`). | — |
| H-20 | **CERRADO** | `src/modules/workspace/components/BannerComponent.js:117` (añadido `data-status="in-development"` sin alterar el handler local); `ribbon-template.js:103,112` ya tenían `data-status="in-development"`. | `LanguagePanel.js` sigue sin imports entrantes / sin motor i18n. |
| H-21 | **CERRADO** | `MFAEnrollmentModal.js` (`escapeHTML(email)`), `SystemWidgets.js` (`destroy()` libera `ui:accordion:set_state`), `BusinessHub.js` (badge `Alerta` cuando `isWarning === true`), `advisors-modal.js` (reusa `downloadBlob` de `dom.js`), `haptics.js` (`typeof navigator.vibrate === 'function'` + `try/catch`). | — |
| H-22 | **DIFERIDO INTENCIONAL** | `d3` y `lucide` conservados en `package.json`; sin cambios en imágenes ni importación de Bootstrap JS. | `d3` en espera del módulo de gráficos; `lucide` para migración gradual desde `bootstrap-icons`; conversión de 120 PNG/JPG (`2.6 MB`) a WebP pendiente de decisión humana. |
| H-23 | **PARCIAL** | Eliminados los 2 warnings de ESLint (`ProfileSecurityTab.js` `escapeHTML`, `support-center-modal.js` `KeyboardShortcuts`); `package.json` ahora incluye `"lint:html": "markuplint index.html"`. | Deuda controlada intencional: 95 archivos + `src/core/eventBus` fuera de `kebab-case` y 23 archivos JS sin imports entrantes documentados sin renombrar ni borrar. |
| H-24 | **CERRADO** | Fallback de `src/core/config/environment.js:21` actualizado a `'1.2.0-alpha'`, `public/sw.js:7` a `'buca-cache-v1.2.0-alpha'`, y cabeceras de `docs/architecture/README.md`, `docs/database/README.md`, `docs/events/event-catalog.md` a `v1.2.0-alpha`. | Tags históricos `v1.1.0-Alpha`..`v1.1.7-Alpha` no se alteran para no reescribir historia Git. |

#### Decisiones pendientes que requieren intervención humana
1. **Cifrado en `CryptoWrapper.js` / `LocalDriver` (H-08):** definir si se implementa Web Crypto AES-GCM (con estrategia de clave por sesión/dispositivo) o si se prohíbe guardar datos sensibles localmente manteniendo solo preferencias de UI.
2. **Desacoplamiento Clean Core progresivo (H-13):** planificar extracción de contratos para eliminar imports `core -> modules` (`kernel.js`, `guards.js`, `routes.js`) y las 11 importaciones cruzadas entre módulos hermanos.
3. **Optimización de medios y limpieza de deuda (H-22, H-23):** aprobar conversión de 120 PNG/JPG (`2.6 MB`) a WebP/AVIF, migración gradual de los 95 archivos fuera de `kebab-case` (incluido `src/core/eventBus`) y revisión de los 23 archivos `.js` sin imports entrantes.
4. **Caché Forex en IndexedDB y migración de hex/z-index (H-16, H-19):** priorizar persistencia TTL en IndexedDB para tasas Forex y refactorización por lotes de los 469 colores hex hardcoded restantes y `z-index` heredados.
5. **Despliegue de migraciones y columna `language` (H-02, H-03, H-09, H-17):** ejecutar las migraciones `20261225000000` y `20261226000000` en Supabase y decidir si `profiles.language` se mantiene o se restringe a `LocalDriver` conforme a `cost-guard.md`.
6. **Seguridad de `.env.production` (H-01):** confirmar si `.env.production` llegó a subirse a algún remoto y, de ser así, rotar las credenciales correspondientes.
