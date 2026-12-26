# Auditoría Completa UI, UX, IXD, Datos y Arquitectura: Modal de Perfil V2

- **Fecha:** 2026-12-13
- **Alcance:** Auditoría de solo lectura (sin modificar código de `src/` ni base de datos) sobre las vistas de `profile-modal.js`, `ModalServiceV2`, esquema Supabase (`docs/database/schema-and-tables.md`) y componentes faltantes.

---

## 1. Hallazgos Transversales (UI / UX / IXD / Código)

1. **Cero Emojis en la Interfaz (Usar `bi-*` Oficiales):**
   - **Corrección:** Mantener y aprovechar los iconos oficiales de **Bootstrap Icons (`bi-*`)** y SVGs limpios; **eliminar todos los emojis Unicode** dentro de textos, `<option>`, etiquetas y alertas (ej. `👑 Propietario Total`, `⏳ 30 Minutos`, `🏅 Habilidades Prácticas`, `⚠️`, `🛡️`), ya que rompen la estética corporativa y varían según el sistema operativo.
2. **Menú Lateral Izquierdo (`navTitle`, Avatar Interactivo y Nuevas Pestañas):**
   - Agregar `body.navTitle: 'Mi Cuenta'` para que el botón de colapsar no quede huérfano arriba del sidebar.
   - **Eliminar avatar `SA` duplicado** en `Identidad General` (`ProfileHero`), ya que `.ui-modal__nav-avatar` cumple esa función en el menú lateral.
   - **Foto de Perfil:** Convertir el avatar del sidebar en disparador para *Subir / Cambiar / Quitar foto* (mostrado en **escala de grises — En desarrollo** hasta habilitar el bucket `avatars` en Supabase Storage).
   - **Visor Lateral Derecho (`body.whatsNew` / `body.docs`):** Usar los botones rápidos del modal para abrir novedades o guía de ayuda contextual sin abandonar la pestaña actual.
3. **Lenguaje Humano (Cero Jerga Técnica):**
   - Sustituir *"Sincronizado Supabase"*, *"Supabase Auth Verificado"*, *"Gestionado por Supabase Auth"*, *"AAL2 Activo"*, *"Cifrado con PBKDF2 + Salt"* por textos comprensibles para cualquier comerciante: *"Sincronizado en la nube"*, *"Cuenta verificada"*, *"Verificación en 2 pasos activa"*, *"Cifrado de alta seguridad"*.
4. **Header Center & Acciones:**
   - Aprovechar `header.center` con estado compacto (`Perfil 100%`, estado de verificación y recordatorio de atajo `Ctrl+S`).
   - Eliminar el badge técnico redundante dentro de `Identidad General` si `#btn-profile-refresh` ya vive en `header.right`.
5. **Reubicación Lógica de Secciones (UX y Seguridad):**
   - **Rol Operativo:** No debe editarse libremente en Perfil; mostrar **solo lectura** (los roles reales por comercio vienen de `public.staff`).
   - **Bloqueo por Inactividad:** Mover de *Identidad General* hacia **Seguridad**.
   - **Regionalización (Zona horaria, Moneda, Idioma):** Mover hacia **Personalización & Preferencias** (con autodetección automática).

---

## 2. Verificación de Base de Datos (¿Qué Falta y Qué Ya Existe?)

Tras contrastar `docs/database/schema-and-tables.md` y la BD real en Supabase (`rdvezglzxjjcfbodpfzo`):

| Tabla / Almacén | Estado Actual | ¿Requiere cambios en BD? |
| :--- | :--- | :---: |
| **`public.profiles`** | Ya tiene `home_address`, `billing_address`, `recovery_email`, `recovery_email_verified`, `security_alerts_enabled`, `pin_updated_at`, `language`, `trusted_devices`, `avatar_url`. | ❌ **No** (ya migrado) |
| **`public.app_storage` (`worker_profile_<uid>`)** | Almacena el JSON de perfil laboral (`job_title`, `skills`, `experience_cards`, etc.). Campos nuevos (`certifications`, `years_experience`) entran en este JSON sin tocar SQL. | ❌ **No** |
| **`public.businesses` & `public.staff`** | Ya existen con RPCs (`get_business_staff_directory`) para listar comercios y el rol real del usuario en cada uno. | ❌ **No** |
| **`public.activity_log`** | Ya registra eventos personales de seguridad/cuenta filtrados por usuario. | ❌ **No** |
| **Supabase Storage (`avatars`)** | Solo necesario cuando se active la subida real de foto de perfil (hasta entonces, UI en **escala de grises**). | 🟡 **Opcional futuro** |

**Conclusión BD:** **No se deben crear nuevas tablas ni columnas.** Toda la UI completa del Perfil se alimenta de lo que ya existe en Supabase + preferencias locales (`LocalDriver` para UI/HUD bajo `$0.00 Cost Guard`).

---

## 3. Mapa Completo de Pestañas Propuesto (8 Vistas + Escala de Grises)

| # | Vista en Sidebar (`bi-*`) | Sub-pestañas (`ui-subtabs.js`) y Contenido | Estado / Responsividad |
| :---: | :--- | :--- | :--- |
| **1** | **Identidad General** (`bi-person-vcard`) | Cabecera limpia (sin avatar repetido) + **Datos Personales** + **Contacto & Verificación** en `col-12 col-md-6 col-xl-4` con etiquetas claras (`Obligatorio`, `Solo lectura`, alertas descriptivas). | Activa (rediseño UI) |
| **2** | **Direcciones** (`bi-geo-alt`) | **Domicilio Personal** y **Dirección Fiscal** lado a lado en `col-12 col-xl-6` (apiladas en móvil/tablet) + botón *Copiar desde domicilio*. | Activa (fix 2 cols) |
| **3** | **Talento & Ficha** (`bi-briefcase`) | KPIs superiores limpios + sub-tabs: **Habilidades & Ocupación** \| **Fichas Laborales** (corregir typo *"Fichas Laboral"*) \| **Certificaciones** (*escala de grises*). | Activa + gris |
| **4** | **Comercios & Roles** (`bi-buildings`) *(Nueva)* | Lista de solo lectura de comercios vinculados (`public.businesses` + `public.staff`) mostrando rol asignado (`Propietario`, `Gerente`, `Operador`) sin permitir auto-escalada desde Perfil. | Nueva (lectura) |
| **5** | **Seguridad** (`bi-shield-lock`) | Sub-tabs: **PIN Operativo** \| **Doble Factor (2FA)** (integrar `MFAEnrollmentModal` aquí) \| **Contraseña** \| **Respaldo, Alertas & Bloqueo por Inactividad** (*respaldo/alertas en escala de grises*). | Activa + gris |
| **6** | **Dispositivos & Sesiones** (`bi-laptop`) | Sub-tabs: **Sesiones Activas** \| **Dispositivos Confiables** (separación clara dentro de la misma vista + cierre remoto). | Activa (sub-tabs) |
| **7** | **Actividad de Cuenta** (`bi-clock-history`) *(Nueva)* | Historial personal de eventos de seguridad e inicios de sesión (`public.activity_log` paginado). | Nueva / gris si vacío |
| **8** | **Personalización** (`bi-sliders`) | Grilla `col-12 col-lg-6`: **Notificaciones HUD** (posición activa + duración/sonido en *escala de grises*) \| **Regionalización** (movida aquí) \| **Apariencia & Densidad ERP** (*escala de grises*) \| **Atajos de Teclado** (`KeyboardShortcuts`, *escala de grises*). | Activa + gris |

---

## 4. Reglas de Seguridad UI y Escala de Grises
- Todo elemento en **escala de grises** (foto de perfil, certificaciones, correo de respaldo, alertas de seguridad, tema/densidad, atajos editables) debe usar `disabled` + `aria-disabled="true"` + badge `En desarrollo` (cero lógica falsa ni errores en consola).
- Todos los listeners nuevos deben conectarse al `AbortSignal` de `onEnter({ signal })`.

---

## 5. Mejoras Adicionales de IXD, Resiliencia y Accesibilidad

1. **Indicador de Cambios por Pestaña (`dirtyTabs`):** Además del badge global en el footer, marcar con un punto indicador la pestaña exacta del sidebar que tiene cambios sin guardar.
2. **Manejo de Error al Cargar Perfil:** Si `userService.getUserFullProfile(uid)` falla o vence el timeout, no mostrar campos vacíos en silencio; renderizar estado de error con botón **"Reintentar"** (`modal-empty-state.js`).
3. **Validación Instantánea en Campos Críticos:** Validar formato de RIF (`V-/J-/E-/G-`), teléfono y PIN numérico (4–6 dígitos) en `input`/`blur` con mensaje claro debajo del campo.
4. **Atajos `Ctrl+1..8` y Foco WCAG:** Permitir saltar entre las 8 vistas con `Ctrl+1..8`, guardar la vista activa con `Ctrl+S` y mover el foco al primer título/campo al cambiar de sub-pestaña (`aria-selected`, `role="tabpanel"`).
5. **Sincronización de Foto en Vivo (`sessionState`):** Cuando se habilite el cambio de foto de perfil (con compresión local Canvas a WebP `< 50 KB`), actualizar simultáneamente `.ui-modal__nav-avatar` y el avatar de `TopBar` vía `sessionState`.
6. **Bloque "Privacidad & Exportación" (Escala de Grises):** Incluir en *Personalización* o *Seguridad* una tarjeta en escala de grises para *"Exportar copia de mis datos (JSON)"* y *"Solicitar desactivación de cuenta"*.

---

## 6. Frontera Estricta: ¿Qué NO debe ir en el Perfil? (Pertenece a Negocio / Otras Áreas)

| Elemento Actual o Sugerido | ¿Por qué NO pertenece al Perfil? | Dónde debe vivir |
| :--- | :--- | :--- |
| **Razón Social y Dirección Fiscal de Empresa** | Un usuario puede administrar 2 o más comercios distintos, cada uno con su propio RIF y dirección fiscal. Mezclarlo en Perfil genera conflictos multi-inquilino. | **Módulo `business`** (Wizard / Centro de Comando). En Perfil solo va el **Domicilio Personal** (y opcionalmente RIF personal como trabajador). |
| **Selector editable de Rol (`Propietario / Gerente / Operador`)** | Los permisos operativos no son una preferencia personal; dependen de la asignación en cada comercio (`public.staff`). | **Solo lectura** en Perfil (*Comercios & Roles*); edición exclusiva en gestión de Staff del comercio. |
| **Tasas BCV, Caja POS, Terminales o Impuestos (IGTF/IVA)** | Son configuraciones operativas y contables de cada unidad comercial. | **Módulos `finance` y `business`**. |

---

## 7. Contenido Detallado que SÍ Necesita cada Vista y Sub-Vista

1. **Identidad General:** Nombre y apellido, `@alias`, **Cédula / Documento personal**, correo principal (con badge *"Verificado"*), teléfono / WhatsApp, estado de cuenta y resumen compacto (sin avatar repetido).
2. **Direcciones:** **Domicilio Personal** completo (país, estado, ciudad, dirección, código postal, punto de referencia) y, solo si aplica a honorarios personales, *Datos de contacto para recibos personales* (en 2 columnas `col-xl-6`).
3. **Talento & Ficha:**
   - *Habilidades & Ocupación:* ocupación, **años de experiencia**, disponibilidad (`Disponible`, `En turno`, `No disponible`), biografía breve y etiquetas de habilidades.
   - *Fichas Laborales:* historial de comercios, cargo, rango de fechas, sede y sello de verificado.
   - *Certificaciones* *(escala de grises)*: constancias, cursos o licencias.
4. **Comercios & Roles *(Nueva, solo lectura)*:** Tarjetas compactas con cada comercio vinculado, rol asignado y acceso rápido *"Ir al comercio"*.
5. **Seguridad:**
   - *PIN Operativo:* crear/rotar PIN (4–6 dígitos) + fecha de última rotación (`pin_updated_at`).
   - *Doble Factor (2FA):* estado actual, vincular/desvincular autenticador y **códigos de respaldo de emergencia**.
   - *Contraseña:* cambio de clave con medidor visual de fortaleza en tiempo real.
   - *Respaldo, Alertas & Sesión:* **Bloqueo automático por inactividad** (15m / 30m / 1h / Nunca), correo secundario de respaldo *(escala de grises)* y alertas de inicio de sesión *(escala de grises)*.
6. **Dispositivos & Sesiones:**
   - *Sesiones Activas:* sesión actual destacada (*"Este dispositivo"*), navegador/SO, última actividad y botón *"Cerrar otras sesiones"*.
   - *Dispositivos Confiables:* equipos autorizados con botón *"Revocar confianza"*.
7. **Actividad de Cuenta *(Nueva)*:** Últimos eventos personales (`public.activity_log`) con filtro simple (`Todos` / `Seguridad`).
8. **Personalización:**
   - *Notificaciones HUD:* esquina de pantalla (activo), duración/sonido y filtros de avisos *(escala de grises)*.
   - *Regionalización:* zona horaria, moneda visual de referencia e idioma.
   - *Apariencia, Atajos & Privacidad:* tema/densidad ERP, `KeyboardShortcuts` y *Exportar mis datos / Desactivar cuenta* *(escala de grises)*.

---

## 8. Orden Recomendado de Implementación (3 Fases)

| Fase | Alcance | Riesgo |
| :---: | :--- | :---: |
| **Fase 1** | Limpieza de emojis → `bi-*`, lenguaje humano (0 jerga técnica), `navTitle: 'Mi Cuenta'`, separadores `dividerBefore` en sidebar, eliminar avatar duplicado en `ProfileHero`, carrusel inteligente en `header.center` y pasar `Direcciones` a 2 columnas (`col-xl-6`). | Bajo |
| **Fase 2** | Reestructurar **Talento & Experiencia** (typo + sub-tabs), **Seguridad** (4 sub-tabs + mover *Bloqueo por Inactividad* + integrar `MFAEnrollmentModal`) y **Sesiones & Equipos** (2 sub-tabs). | Medio |
| **Fase 3** | Añadir **Mis Comercios** (`public.businesses`/`staff`), **Mi Actividad** (`activity_log`), ampliar **Preferencias** (duración HUD, tema, densidad, regionalización, escala de grises) + soporte `Ctrl+1..8` y manejo de error de carga. | Medio |

---

## 9. Refinamiento del Header y Menú Lateral (UX / IXD)

1. **Separaciones en Menú Lateral (`dividerBefore: true`) y Nombres Refinados:**
   `ModalNavController` ya soporta `dividerBefore: true`. Se organizan las 8 vistas en 3 grupos claros:
   - **Cuenta Personal:** `Mi Identidad` · `Domicilio` · `Talento & Experiencia` · `Mis Comercios`
   - *(Separador)* **Acceso & Protección:** `Seguridad` · `Sesiones & Equipos` · `Mi Actividad`
   - *(Separador)* **Ajustes:** `Preferencias`
2. **Header Center Inteligente (Carrusel de Estado y Pendientes):**
   Reemplazar el único badge `Perfil 100%` por un **mini carrusel inteligente** (`< [Píldora Activa] >`) que calcula en vivo lo que está **bien** (verde) y lo que **falta** (ámbar/rojo), permitiendo hacer clic para ir directo a resolverlo:
   - Positivos: `Identidad 100%`, `2FA Activo`, `PIN Activo`.
   - Pendientes clicables: `Falta configurar PIN → Ir a Seguridad`, `Activa 2FA → Ir a Seguridad`, `Falta teléfono → Ir a Mi Identidad`.
3. **Header Right (Acciones Útiles):**
   Además de *Actualizar datos*, incluir acciones rápidas útiles para cualquier persona: **"Copiar mi @alias"** y **"Ver atajos de teclado"**.

---

## 10. Ampliación de la Pestaña `Preferencias` (Real vs Escala de Grises)

- **Funciones reales y ligeras (listas para implementar en `LocalDriver` / `ThemeManager` sin tocar BD):**
  - **Notificaciones HUD:** Esquina en pantalla + **Duración visible** (`2.5s Rápida`, `4s Estándar`, `6s Extendida`).
  - **Apariencia & Densidad ERP:** Selector de **Tema** (`Claro`, `Oscuro`, `Sistema` conectado a `ThemeManager`) y **Densidad de interfaz** (`Compacta`, `Estándar`, `Confortable` vía `dataset.uiDensity`).
  - **Regionalización:** Zona horaria, moneda visual de referencia e idioma (con alerta informativa: *"Los ajustes visuales se guardan solo en este dispositivo"*).
- **En Escala de Grises (`disabled` + badge `En desarrollo`):**
  - Sonido / vibración háptica en alertas críticas, filtros de avisos por categoría, personalización de atajos de teclado (tabla actual en solo lectura + toggle edición en gris) y bloque *Privacidad & Exportación* (*Exportar mis datos JSON* / *Desactivar cuenta*).

---

## 11. Reglas de Ingeniería para 0 Fallos, 0 Deuda Técnica y 0 Errores UI/UX

1. **Separación Estricta (Template vs Controller):** Los archivos `parts/*.js` solo retornan HTML puro sanitizado con `escapeHTML()`; toda lógica vive en `logic/*.js` con `< 300` líneas por archivo.
2. **Ciclo de Vida `AbortSignal`:** Ningún listener ni `setTimeout` puede quedar huérfano; todo evento se registra con `{ signal }` de `onEnter({ signal })` / `onOpen({ signal })`.
3. **Validación Antes de Persistir:** Todo formulario valida con `Zod` (`userProfileSchema.js`) antes de llamar a Supabase y deshabilita el botón submit con `setButtonLoading()` para evitar dobles envíos.
4. **Aislamiento de Estado:** Preferencias de UI (`LocalDriver`) nunca se mezclan en el payload de `public.profiles`; cambios remotos actualizan `sessionState` de forma atómica tras confirmar respuesta exitosa del servidor.
5. **Cero Controles Rotos:** Todo elemento en escala de grises debe llevar `disabled` + `aria-disabled="true"` para no disparar eventos fantasma ni errores en consola.

---

## 12. Estándar de Pulido Visual (Márgenes, Padding, Iconos `bi-*` y Cero Deformaciones)

1. **Iconografía `bi-*` Uniforme:** Cero emojis Unicode. Todo icono `bi-*` en cabeceras, botones, alertas y `<label>` debe incluir `flex-shrink-0` y `aria-hidden="true"`, con separación uniforme (`gap-2` o `me-1.5`) y tamaño proporcional (`fs-6` en títulos/alertas, heredado en `btn-sm`) para evitar aplastamientos o desalineaciones.
2. **Ritmo de Márgenes y Padding:**
   - Contenedor raíz de cada vista: `d-flex flex-column gap-3` (sin márgenes dispares entre bloques).
   - Tarjetas (`ui-section-card.js`): `p-3 p-md-3.5 rounded-3 border` y cabecera `pb-2 mb-2.5 border-bottom`.
   - Grillas de formularios: `row g-3` con `mb-0` en cada `renderField` para simetría exacta en `SM`, `MD` y `XL`.
3. **Alineación y Cero Desbordes:**
   - Tarjetas en paralelo (`col-12 col-xl-6`) deben llevar `h-100` para igualar alturas.
   - Todo texto dinámico largo (correos, nombres, alias) en contenedores `flex` debe incluir `min-w-0` y `text-truncate` (o `text-break` donde corresponda) para evitar deformar columnas o botones.
