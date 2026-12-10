# Plan de Investigación y Refactorización: Perfil de Usuario, ModalService V2 & Templates Reutilizables

> **Estado:** Planificado y Auditado (Pendiente de ejecución por fases)  
> **Módulos involucrados:** `src/modules/profile/`, `src/shared/ui/services/modal/`, `src/shared/ui/templates/`, `src/shared/styles/neural/components/ui-modal/`, Supabase (`public.profiles`, `public.worker_profile`, `auth.users`)  
> **Principios:** Clean Core Vanilla JS ES6+, máx. 300 líneas/archivo, `kebab-case`, base CSS limpia sin efectos Glass/BNE legacy (los efectos serán gestionados por atributos en BENE v6), 0 fugas de memoria (`AbortSignal`).

---

## 1. Auditoría de `ModalServiceV2`: Código Actual, Esqueleto, Legacy y Consumidores

### 1.1 Dónde vive el código y el esqueleto de `ModalServiceV2`
El sistema de modales v2 está modularizado en `src/shared/ui/services/modal/`:
- **`modal-service-v2.js`:** Orquestador principal (`ModalServiceV2`). Contiene el esqueleto HTML base (`MODAL_SHELL_HTML`) con los slots: `header` (`left`, `center`, `right`), `body` (`skeleton`, `nav`, `content`) y `footer` (`left`, `center`, `right`). Soporta tamaños `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `full`.
- **`modal-renderer.js`:** Hidratación segura de slots (`$mount`), manejo de estado `loading`/skeleton y alertas temporales en `header-center` (`notifyHeader`).
- **`modal-nav-controller.js`:** Controla `nav-left`, `nav-right`, `nav-top`, colapso del sidebar (`data-nav-collapsed="true|false"`), vistas con `preserveState` y lifecycle `onEnter({ signal })`.
- **`modal-nav-carousel.js`:** Tarjetas promocionales/documentación en el sidebar y tiras rápidas cuando está colapsado.
- **`modal-focus-trap.js`:** Aislamiento de foco accesible (`Tab` / `Esc`).
- **`modal-legacy-bridge.js` + `ModalService.js`:** Puente de compatibilidad para modales antiguos que aún usan el API v1.
- **Estilos:** `src/shared/styles/neural/components/ui-modal/_ui-modal-shell.scss`, `_ui-modal-body-footer.scss` y parciales hermanos.

### 1.2 Inventario de Consumidores Legacy (`ModalService.js` v1) — Plan de Retiro
Los siguientes archivos aún importan `ModalService.js` (v1) en lugar de `modalServiceV2`:
1. `src/modules/profile/components/MFAEnrollmentModal.js` (Prioridad alta: se migrará dentro de la refactorización de Seguridad 2FA en Perfil).
2. `src/modules/workspace/components/PerformanceModal.js` (**Motor BENE v6 — Componente Global:** Al refactorizarse a `ModalServiceV2` en `size: 'full'`, debe **salir de `workspace/`** y moverse a `src/shared/ui/components/`, ya que el motor gráfico es global y no pertenece a un módulo).
3. `src/modules/workspace/components/TelemetryComponent.js` (**Telemetría Global Reutilizable — Investigación Futura:** Por ahora permanece sin tocar lógica, pero su evolución será convertirse en un **esqueleto UI hueco tipo plantilla** en `src/shared/ui/templates/` —separando datos de presentación, ej. carrusel tipo Tasa BCV, tarjetas métricas— para que cualquier módulo como Finanzas/Tasas o POS pueda inyectar/exportar sus datos hacia el Workspace o su propio modal).
4. `src/modules/sandbox/SandboxController.js` (Pruebas internas).
5. `src/modules/auth/index.js` (**Nota:** El módulo `auth` tendrá una refactorización de diseño **sin modal**, por lo que simplemente se desacoplará del `ModalService` legacy).
6. `src/core/kernel.js` (Bootstrap global).
7. `src/shared/ui/services/shared-actions.js` (Acciones compartidas).

**Objetivo:** Migrar estos 7 puntos a `modalServiceV2` nativo y luego eliminar `ModalService.js` y `modal-legacy-bridge.js`, dejando `ModalServiceV2` como único sistema predeterminado.

### 1.3 Consumidores Actuales de `ModalServiceV2` (Análisis de Impacto)
Actualmente **14+ componentes** usan directamente `modalServiceV2`:
`profile-modal.js`, `business-wizard-modal.js`, `command-center-modal.js`, `command-center-extra-views.js`, `RateController.js`, `export-report-modal.js`, `advisors-modal.js`, `ai-copilot-modal.js`, `audit-terminal-modal.js`, `global-docs-modal.js`, `feature-previews-modal.js`, `command-palette-modal.js`, `support-center-modal.js`, `KeyboardShortcuts.js`, `shared-actions.js`.

> [!WARNING]
> **Riesgo de ruptura si se modifica el esqueleto sin control:**  
> Cambiar clases existentes, eliminar `navHeaderHtml` o alterar el comportamiento por defecto de `nav-left`/`nav-right`/`nav-top` afectaría a los 14+ modales anteriores.  
> **Regla de compatibilidad (Cero Regresiones):** Toda nueva capacidad en `ModalServiceV2` (`body.navAvatar`, `body.navWidth`, `header.center` enriquecido) es **100% opt-in (opcional)** — pensada para el modal de Perfil o cualquier modal específico que la solicite, nunca obligatoria.

---

## 2. Conflicto Crítico Detectado: Avatar en Menú Lateral Colapsable y Navbar Horizontal

### 2.1 El conflicto en el código actual
En `src/shared/styles/neural/components/ui-modal/_ui-modal-body-footer.scss`:
1. Cuando el menú lateral se colapsa (`&[data-nav-collapsed="true"]`, líneas 36–60), **oculta `.ui-modal__nav-header` con `display: none`**.
2. Cuando el modal es estrecho o está en móvil (`@container ui-modal-dialog (max-width: 680px)`, líneas 74–108), el menú lateral (`nav-left` o `nav-right`) **se transforma automáticamente en una navbar horizontal superior** (`flex-direction: row`), y allí **también oculta `.ui-modal__nav-header`**.

**Consecuencia:** Si se colocara la foto de perfil dentro de `body.navHeaderHtml` (`.ui-modal__nav-header`), **desaparecería** al colapsar el menú o al pasar a vista móvil/navbar.

### 2.2 Solución Técnica (Avatar Adaptable Multi-Estado, Opt-in)
Implementar la propiedad opcional `body.navAvatar` en `ModalNavController` (usada por Perfil y cualquier otro modal específico que la requiera) que renderice `.ui-modal__nav-avatar` **fuera** de `.ui-modal__nav-header`:

| Estado del Menú (`navEl`) | Tamaño del Avatar | Comportamiento Visual |
| :--- | :--- | :--- |
| **Lateral Expandido** (`data-nav-collapsed="false"`) | `40px × 40px` circular (`object-fit: cover`) | Muestra foto (o iniciales), nombre corto y badge de estado/rol al lado. |
| **Lateral Colapsado** (`data-nav-collapsed="true"`) | `32px × 32px` circular centrado (`flex-shrink: 0`) | Oculta el texto/badge (`display: none`), mantiene visible el círculo con foto/iniciales + `data-tooltip` con el nombre. |
| **Navbar Horizontal** (`nav-top` o `@container max-width: 680px`) | `26px × 26px` circular (`flex-shrink: 0`) | Alineado a la altura exacta de los iconos del navbar sin desbordar ni deformar la barra; texto oculto. |

> [!TIP]
> Si `avatar_url` falla al cargar, usar un listener `error` registrado con `{ signal }` (nunca `onerror` inline) para hacer fallback automático a las iniciales del usuario sobre fondo `--buca-blue`.

---

## 3. Esqueletos y Plantillas Reutilizables (`src/shared/ui/templates/`)

> [!IMPORTANT]
> **Directiva CSS Limpia (Cero Glass/BNE Legacy):**  
> Los efectos `glass` y `BNE` son **legacy**. La base CSS está migrando gradualmente hacia superficies limpias (`--surface-solid`, `--border-subtle`, tokens neutros). Los efectos visuales avanzados serán manejados exclusivamente por atributos en el futuro motor **BENE v6**. Ninguna plantilla nueva debe usar clases `glass-*` ni `backdrop-filter` hardcoded.

### 3.1 Nuevas plantillas propuestas (ahorro de HTML y <300 líneas/archivo)
- `src/shared/ui/templates/ui-section-card.js`: Tarjeta estándar de base sólida limpia con icono, título, descripción corta, badge de estado y slot de contenido.
- `src/shared/ui/templates/ui-subtabs.js`: Barra de sub-pestañas internas reutilizable con soporte para badges, iconos y cambio de panel (`data-subtab`) sin destruir estado.
- `src/shared/ui/templates/ui-keyvalue-meta.js`: **¿Para qué sirve?** Es una grilla compacta reutilizable para mostrar **metadatos de solo lectura** en pares `Etiqueta -> Valor` (con soporte de badge y botón de copiar al portapapeles). Evita repetir `<div class="row">` manuales cada vez que se muestran datos informativos no editables como: `UID de Usuario`, `Fecha de Alta`, `Último Inicio de Sesión`, `Rol de Plataforma`, `Estado de Verificación Auth`, `IP/Navegador` o `ID de Negocio/Tenant`.
- `src/shared/ui/templates/modals/modal-empty-state.js`: Esqueleto vacío estandarizado para listas/tablas sin registros.

### 3.2 Reemplazo de patrones obsoletos
- Sustituir `innerHTML` directo o listeners sin `AbortSignal` por `$mount()` + `$on(..., { signal })` conectado al `signal` del ciclo de vida de `ModalServiceV2` (`onEnter({ signal })` / `onOpen({ signal })`) -> **0 fugas de memoria y 0 eventos duplicados**.
- Centralizar atajos en `KeyboardShortcuts.bindScope(ctx.modalEl, ..., { signal })`.

---

## 4. Auditoría de Base de Datos (`public.profiles`, `public.worker_profile`) y Nuevos Campos

### 4.1 Campos actuales verificados (`src/modules/auth/schemas/userProfileSchema.js`)
`username`, `firstName`, `lastName`, `mail`, `phone`, `tax_id`, `fiscal_address`, `city_state`, `active_mode`, `pin_code`, `session_timeout_mins`, `avatar_url`, `timezone`, `preferred_currency`, `language`.

### 4.2 Campos nuevos recomendados para agregar en Supabase
1. **Separación de Domicilio Personal vs. Dirección de Facturación (`public.profiles`):**
   - `home_address` (`jsonb`): Dirección residencial/personal (`country`, `state`, `city`, `line1`, `reference`, `zip_code`).
   - `billing_address` (`jsonb`, complementando `tax_id` y `fiscal_address`): Razón social de facturación, dirección fiscal, teléfono/correo fiscal, independientes del domicilio personal.
2. **Seguridad Grado Militar (`public.profiles`):**
   - `recovery_email` (`text`): Correo secundario de recuperación independiente del correo principal de Auth.
   - `recovery_email_verified` (`boolean`): Estado de verificación del correo de respaldo.
   - `security_alerts_enabled` (`boolean`): Alertas ante nuevos inicios de sesión o cambios de PIN/2FA.
   - `pin_updated_at` (`timestamptz`): Trazabilidad de última rotación del PIN Universal.
3. **Talento, Habilidades y Ficha Laboral (`public.worker_profile`):**
   - Mantener `reputation_score`, `total_shifts_completed`, `job_title`, `availability_status`, `bio`.
   - Estructurar `skills` (`jsonb`) separado de `experience_cards` (`jsonb`).
   - Agregar `certifications` (`jsonb`) y `years_experience` (`integer`) para telemetría de ficha laboral.

---

## 5. Reestructuración de Pestañas del Perfil (`profile-modal.js` en `size: 'full'`)

1. **Modal en Full Screen (`size: 'full'`):** `nav-left` (o `nav-right`) colapsable con `body.navAvatar`, `header.center` con indicadores interactivos (completitud %, nivel AAL2, estado de sincronización) y atajos (`Ctrl+S`, `Ctrl+1..8`).
2. **Pestaña 1 — Identidad & Cuenta:** Identidad Personal (editable), Cuenta Corporativa (solo lectura con `ui-keyvalue-meta.js`), Contacto, Regionalización & Moneda de Sesión.
3. **Pestaña 2 — Direcciones (Domicilio & Facturación):** Dos bloques independientes (*Domicilio Personal* vs *Facturación / Fiscal*) con acción opcional "Copiar desde domicilio".
4. **Pestaña 3 — Operación & Inactividad:** Separar *Rol / Modo Operativo* (`active_mode`, acceso POS) del *Control de Inactividad y Bloqueo de Sesión* (`session_timeout_mins`).
5. **Pestaña 4 — Talento, Habilidades & Ficha (3 Sub-pestañas internas):**
   - *Telemetría & Talento* | *Habilidades (Skills)* | *Ficha Laboral (Experiencia de Campo)*.
6. **Pestaña 5 — Seguridad Grado Militar (4 Sub-pestañas internas):**
   - *PIN Universal* | *Doble Factor 2FA (TOTP, migrando `MFAEnrollmentModal` a V2)* | *Contraseña* | *Correo & Recuperación*.
7. **Pestaña 6 & 7 — Sesiones Activas y Dispositivos (Vistas separadas y enlazadas):**
   - Control de sesiones activas + dispositivos confiables con botones directos de navegación cruzada (`ctx.setView('devices')` <-> `ctx.setView('sessions')`).
8. **Pestaña 8 — Personalización (Completa):**
   - **Notificaciones Push HUD:** Posición en las 4 esquinas (`top-left`, `top-right`, `bottom-left`, `bottom-right`), duración visible (`2.5s`, `4s`, `6s`), modo compacto vs detallado, sonido/feedback háptico al recibir alerta crítica.
   - **Apariencia & Densidad:** Tema (`Claro`, `Oscuro`, `Sistema`), densidad de tablas/tarjetas ERP (`Compacta`, `Estándar`, `Confortable`), tamaño de fuente base.
   - **Navegación & Workspace:** Posición del menú en modales (`Izquierda` / `Derecha`), recordar estado colapsado del sidebar, pestaña inicial predeterminada al abrir Perfil.
   - **Formato Regional de Sesión:** Formato de fecha (`DD/MM/YYYY` vs `YYYY-MM-DD`), reloj (`12h` vs `24h`), separador decimal.
   - **Atajos de Teclado:** Habilitar/deshabilitar atajos rápidos y guía visual de combinaciones (`Ctrl+K`, `Ctrl+.`, `Ctrl+,`, `Ctrl+S`).

---

## 6. Fases de Ejecución (0 Regresiones / 0 Fugas)
- **Fase 1:** Crear plantillas limpias en `src/shared/ui/templates/` (`ui-section-card.js`, `ui-subtabs.js`, `ui-keyvalue-meta.js`, `modals/modal-empty-state.js`) + soporte **opt-in** `body.navAvatar` en `ModalNavController` y `_ui-modal-body-footer.scss` (sin afectar a los 14 modales existentes).
- **Fase 2:** Migración SQL en Supabase para los nuevos campos de `public.profiles` y `public.worker_profile`, actualización de `userProfileSchema.js` + `UserService.js`.
- **Fase 3:** Refactorización de `profile-modal.js` a `size: 'full'` con sus 8 pestañas y sub-pestañas modulares (<300 líneas por archivo, todo en `kebab-case`, usando `signal` en todos los controladores).
- **Fase 4:** Migrar los consumidores legacy de `ModalService.js` a `modalServiceV2` (moviendo `PerformanceModal` a global `src/shared/ui/components/`), desacoplar `auth`, y eliminar `ModalService.js` + `modal-legacy-bridge.js`.

---

## 7. Auditoría Final: Puntos Adicionales Recomendados (Checklist de Cierre)
1. **Gestión de Avatar en Storage (`$0.00 Cost Guard`):** Definir subida de `avatar_url` con compresión client-side previa (WebP/JPEG max `256×256` px) hacia Supabase Storage (bucket `avatars` con RLS por `uid`) y reemplazo/limpieza del archivo anterior para no consumir cuota gratuita.
2. **Seguridad RLS en nuevas columnas:** Verificar que las políticas RLS de `public.profiles` y `public.worker_profile` usen `(SELECT auth.uid())` para evaluación $O(1)$ y bloqueen cualquier intento de escalada sobre `platform_role`.
3. **Pruebas de Integridad por Fase (0 Bugs / 0 Fugas):**
   - Abrir/cerrar `profile-modal` 5 veces seguidas verificando 0 listeners duplicados y limpieza correcta de `AbortController`.
   - Probar los 3 estados del menú lateral (`expandido`, `colapsado`, `navbar < 680px`) validando el avatar circular y el resto de los 14 modales existentes.
