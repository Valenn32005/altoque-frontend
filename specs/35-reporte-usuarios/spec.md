# Feature Specification: US 35 - Reporte de Usuarios y Moderación Administrativa

**Feature Directory**: `specs/35-reporte-usuarios`  
**Created**: 2026-11-03  
**Status**: Draft  
**Scope**: Frontend AlToque (repositorio `Frontend_AlToque`)  
**Backend Reference**: `specs/35-reporte-usuarios/contracts/backend-api-contracts.md` (rama `feature/us-35-reporte-usuarios`)

---

## Executive Summary & User Stories

Como **Usuario autenticado (Cliente o Profesional)** quiero reportar el perfil o comportamiento de otro usuario especificando la causa y adjuntando evidencias, para alertar a la plataforma sobre conductas inapropiadas, fraude o incumplimientos.

Como **Administrador** quiero revisar los reportes y sancionar cuentas (baneo permanente o restricción temporal) desde un panel propio, para moderar la plataforma y proteger a la comunidad.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reportar un Usuario desde su Perfil Público (Priority: P1)

Un usuario autenticado (Cliente o Profesional) visita el perfil público de otro usuario (cliente o profesional). Visualiza la acción de reportar usuario, abre un formulario modal accesible, selecciona una o varias causas, añade una descripción (obligatoria si selecciona "Otro") y opcionalmente adjunta hasta 5 imágenes de evidencia con validación inmediata. Al enviar el formulario, el sistema envía la información al servidor, previene doble envío y muestra una confirmación de éxito cerrando el modal.

**Why this priority**: Es el punto de partida del flujo de moderación comunitaria. Sin la capacidad de reportar, no existe contenido ni alertas para el panel de administración.

**Independent Test**:
Puede probarse iniciando sesión como Cliente o Profesional, navegando a la ficha de otro usuario (`/clientes/:id` o `/profesionales/:id`), abriendo el modal, completando los campos con evidencias y verificando que el backend responde 201 y la interfaz notifica el éxito.

**Acceptance Scenarios**:
1. **Given** un usuario autenticado con rol `CLIENT` o `PROFESSIONAL` navegando el perfil público de otro usuario, **When** visualiza la página, **Then** el botón "Reportar usuario" está visible y accesible.
2. **Given** un usuario anónimo (sin sesión activa) o un usuario con rol `ADMIN`, **When** visita cualquier perfil público, **Then** el botón "Reportar usuario" no se muestra.
3. **Given** un usuario autenticado visitando su propio perfil (`/mi-perfil`, `/clientes/me`, o su propio id de cliente/profesional), **When** visualiza la página, **Then** el botón "Reportar usuario" nunca se muestra.
4. **Given** el modal de reporte abierto, **When** el usuario selecciona motivos predefinidos (`COMPORTAMIENTO_INADECUADO`, `INCUMPLIMIENTO`, `FRAUDE`), **Then** la descripción es opcional (máx. 1000 caracteres) y el botón de enviar se habilita.
5. **Given** el modal de reporte abierto, **When** el usuario marca la casilla `OTRO`, **Then** se despliega el campo de texto de descripción y el envío permanece deshabilitado hasta que se ingrese al menos un caracter no vacío (respetando el máximo de 1000).
6. **Given** el modal de reporte abierto, **When** el usuario selecciona fotos de evidencia, **Then** el sistema valida en el cliente que sean formato JPG, JPEG o PNG, de hasta 5 MB cada una, hasta un tope total de 5 fotos, mostrando miniaturas con opción de eliminarlas individualmente.
7. **Given** un usuario que ya reportó previamente al mismo usuario destinatario, **When** intenta enviar un nuevo reporte, **Then** el servidor responde conflicto 409 (`REPORT_ALREADY_EXISTS`) y el modal muestra el mensaje en español: "Ya reportaste a este usuario".

---

### User Story 2 - Acceso al Panel de Administración y Métricas Resumen (Priority: P1)

Un usuario con rol `ADMIN` inicia sesión en la plataforma y es dirigido de manera automática a la ruta `/admin`. Visualiza un layout administrativo exclusivo con identidad visual neutra/oscura (paleta `slate`), sin los componentes públicos ni selectores de rol de clientes/profesionales. En la pantalla principal visualiza tarjetas con indicadores métricos clave (Total de clientes, Total de profesionales, Reportes pendientes) y el listado de reportes moderables con filtros por estado.

**Why this priority**: Provee la infraestructura de acceso segura y la vista inicial de trabajo para los administradores de la plataforma.

**Independent Test**:
Iniciar sesión con credenciales de administrador y verificar la redirección a `/admin`, la ausencia de cabeceras de cliente/profesional, el consumo de `GET /api/v1/admin/dashboard/summary` y la visualización de los contadores métricos.

**Acceptance Scenarios**:
1. **Given** un usuario autenticado con rol `ADMIN`, **When** inicia sesión tradicional o federada, o visita la ruta raíz `/`, **Then** es dirigido a `/admin`.
2. **Given** un usuario autenticado con rol `ADMIN`, **When** intenta navegar rutas de cliente o profesional (tales como `/dashboard`, `/mi-perfil`, `/buscar`, `/solicitudes`), **Then** es redirigido inmediatamente a `/admin`.
3. **Given** un usuario no autenticado o con rol `CLIENT` o `PROFESSIONAL`, **When** intenta ingresar a cualquier ruta bajo `/admin/**`, **Then** un anónimo es redirigido a `/login` y un usuario sin privilegios visualiza la pantalla de "sin permiso" (`403`).
4. **Given** la página de inicio del administrador (`/admin`), **When** se carga la vista, **Then** se muestran tres tarjetas métricas con valores numéricos provistos por el backend: Clientes registrados, Profesionales registrados y Reportes pendientes.

---

### User Story 3 - Listado y Detalle de Reportes con Evidencias Seguras (Priority: P1)

El administrador visualiza una tabla o listado de reportes recibidos con información resumida (motivos, nombre y datos del reportante, nombre y datos del reportado, fecha de creación, cantidad de evidencias y estado actual). Puede filtrar por estado (`PENDIENTE`, `REVISADO`, `DESESTIMADO`) y paginar. Al seleccionar un reporte, accede a la vista de detalle completa donde se describe la denuncia, se visualiza la sanción activa si existiese y se cargan las evidencias fotográficas de manera segura (vía Blob con cabecera de autenticación), permitiendo ampliarlas y liberando la memoria al cerrar.

**Why this priority**: Es indispensable para que el moderador evalúe los fundamentos del reporte y decida el curso de acción.

**Independent Test**:
Ingresar como administrador a `/admin`, filtrar reportes por estado `PENDIENTE`, hacer clic en un reporte, verificar que los datos coinciden con `GET /api/v1/admin/reports/{id}`, comprobar que las imágenes de evidencia se renderizan descargadas mediante peticiones con token Bearer y que al cerrarlas o desmontar el componente se revocan los Object URLs.

**Acceptance Scenarios**:
1. **Given** el listado de reportes en `/admin`, **When** el administrador selecciona una pestaña o filtro de estado, **Then** la lista se actualiza mostrando solo los reportes correspondientes y paginados según respuesta del backend.
2. **Given** el detalle de un reporte en estado `PENDIENTE`, **When** el administrador lo inspecciona, **Then** se muestran los motivos, la descripción textual, los datos del reportante, los datos del reportado y su estado de sanción vigente si existe (`activeSanction`).
3. **Given** un reporte con evidencias adjuntas, **When** el administrador accede al detalle, **Then** cada evidencia se solicita al endpoint seguro `GET /api/v1/admin/reports/{reportId}/evidences/{evidenceId}` usando el token de autenticación del administrador, se genera un Object URL seguro para la vista previa y se revoca limpiamente al desmontar el componente.
4. **Given** un reporte en estado `PENDIENTE`, **When** el administrador presiona "Marcar como revisado" o "Desestimar", **Then** se despacha `PATCH /api/v1/admin/reports/{id}/status` con `REVISADO` o `DESESTIMADO`, el estado se actualiza en la vista y las acciones de cambio de estado se ocultan o deshabilitan.

---

### User Story 4 - Aplicación y Revocación de Sanciones a Cuentas (Priority: P2)

Desde la vista de detalle de un reporte (o panel de moderación del usuario reportado), el administrador puede aplicar una sanción a la cuenta: un Baneo permanente (`BAN`) o una Restricción temporal (`RESTRICCION`). El baneo exige motivo obligatorio y confirmación explícita. La restricción temporal exige motivo y al menos un valor mayor a cero entre años, meses y días. Si el usuario ya posee una sanción activa, el administrador puede revocarla anticipadamente.

**Why this priority**: Permite tomar acciones disciplinarias efectivas frente a faltas graves, cerrando el ciclo de moderación.

**Independent Test**:
Desde el detalle de un reporte, abrir el diálogo de sanción, aplicar una restricción de 15 días con motivo, verificar el HTTP 201 de `POST /api/v1/admin/users/{userId}/sanctions` con `originReportId`, comprobar que la sanción activa se refleja inmediatamente en la interfaz y verificar que el botón "Levantar sanción" ejecuta exitosamente `POST /api/v1/admin/sanctions/{id}/revoke`.

**Acceptance Scenarios**:
1. **Given** el administrador revisando un reporte con usuario reportado sin sanción activa, **When** decide aplicar sanción tipo `BAN`, **Then** se solicita confirmación modal, motivo textual obligatorio, y al confirmar se envía la petición sin parámetros de duración.
2. **Given** el administrador revisando un reporte, **When** selecciona sanción tipo `RESTRICCION`, **Then** el formulario solicita motivo obligatorio y campos numéricos para años, meses y días, validando en el cliente que al menos uno sea mayor a 0 antes de permitir el envío.
3. **Given** una sanción aplicada con éxito, **When** la respuesta es 201, **Then** el detalle del reporte muestra la insignia de sanción activa con su fecha de vencimiento (`endsAt`) o indicación de baneo permanente, y asocia el `originReportId`.
4. **Given** un usuario reportado que ya cuenta con una sanción activa (`activeSanction`), **When** el administrador hace clic en "Levantar sanción" y confirma la acción, **Then** se despacha `POST /api/v1/admin/sanctions/{id}/revoke`, la sanción se revoca y la interfaz actualiza el estado reflejando la ausencia de sanción activa.

---

### User Story 5 - Manejo de Cuentas Sancionadas en Login y Navegación Activa (Priority: P2)

Cuando una cuenta de usuario se encuentra sancionada (baneada o restringida temporalmente), cualquier intento de iniciar sesión (tradicional o Google) o cualquier llamada a la API autenticada devuelve un error HTTP 403 con código `ACCOUNT_BANNED` o `ACCOUNT_RESTRICTED`. El frontend debe identificar estos códigos de sanción, diferenciándolos del error 403 de cuenta no verificada (`unverified_account`), y mostrar al usuario un mensaje claro con el motivo y la fecha límite en caso de restricción temporal, sin ofrecer el botón de reenviar verificación por correo. Si la sanción ocurre con una sesión ya iniciada en el navegador, la sesión se destruye y se redirige al login mostrando dicho aviso.

**Why this priority**: Evita la confusión del usuario sancionado, garantiza que no se le ofrezca reenvío de activación de cuenta y mantiene la seguridad de la plataforma cerrando sesiones bloqueadas.

**Independent Test**:
Simular una respuesta 403 con `{ code: "ACCOUNT_BANNED", message: "Tu cuenta ha sido suspendida permanentemente..." }` en el formulario de login y verificar que se muestra la alerta de baneo sin enlace de reenviar correo. Probar lo mismo con `ACCOUNT_RESTRICTED` y `endsAt`, verificando el formateo de fecha legible en español. Simular una respuesta 403 con código de sanción en una llamada autenticada y verificar la desautenticación inmediata y redirección a login.

**Acceptance Scenarios**:
1. **Given** un usuario sancionado con `ACCOUNT_BANNED` intentando iniciar sesión, **When** el servidor responde 403 con `code: "ACCOUNT_BANNED"`, **Then** el formulario de login muestra un mensaje de suspensión permanente y no renderiza el botón de reenviar verificación.
2. **Given** un usuario sancionado con `ACCOUNT_RESTRICTED` intentando iniciar sesión, **When** el servidor responde 403 con `code: "ACCOUNT_RESTRICTED"` y `endsAt`, **Then** el formulario muestra un mensaje indicando que la cuenta está temporalmente restringida hasta la fecha `endsAt` formateada en español (día, mes, año y hora), sin opción de reenvío de verificación.
3. **Given** un usuario con sesión activa en el navegador cuya cuenta es sancionada en segundo plano, **When** el usuario realiza cualquier petición autenticada que devuelve 403 con `code: "ACCOUNT_BANNED"` o `ACCOUNT_RESTRICTED`, **Then** el sistema destruye la sesión en `localStorage`, limpia el token y redirige a `/login` presentando el mensaje de la sanción.

---

### User Story 6 - Blindaje e Integración del Rol ADMIN en la Navegación (Priority: P3)

La arquitectura de sesiones y enrutamiento del frontend soporta formalmente el rol `ADMIN` en `UserRole`, evitando que las ramificaciones binarias legadas (`user.role === 'CLIENT' ? ... : ...`) asuman que un administrador es un profesional o cliente. Las sesiones de administradores no poseen perfil de cliente ni de profesional, no muestran selector de conmutación de roles ni menús de "Mi perfil" o "Editar perfil", y navegan exclusivamente la interfaz administrativa.

**Why this priority**: Garantiza la estabilidad de tipos, evita errores de ejecución (crashes) y mantiene estricta separación de responsabilidades en la UI.

**Independent Test**:
Iniciar sesión con un usuario con `role: "ADMIN"` y verificar que `useAuth().user.role` es `'ADMIN'`, que no se disparan peticiones a `/api/v1/clients/me` ni `/api/v1/professionals/me`, que no se abre `RoleSelectorModal` y que la cabecera/sidebar no muestra opciones de cliente ni profesional.

**Acceptance Scenarios**:
1. **Given** un usuario con rol `ADMIN` en la respuesta de login, **When** se establece la sesión, **Then** `roles` es `["ADMIN"]`, `professionalId` es `null`, y no se abre el modal de selección de roles múltiples.
2. **Given** una sesión persistida en `localStorage` con `role: "ADMIN"`, **When** se recarga la página, **Then** la hidratación de sesión en `AuthContext` reconoce el rol sin consultar los endpoints de perfil de cliente o profesional.
3. **Given** un usuario con rol `ADMIN`, **When** se renderiza la interfaz, **Then** no se muestran botones para conmutar a rol Cliente o Profesional.

---

## Edge Cases

- **Intento de auto-reporte**: El botón de reporte se oculta en el perfil propio (`isOwnProfile === true`). Si se manipulara la URL, el backend respondería `400 CANNOT_REPORT_SELF` y el modal mostraría el error en español.
- **Intento de reportar a un administrador**: Si un usuario intentara reportar una cuenta administrativa mediante API, el backend responde `400 CANNOT_REPORT_ADMIN`; el frontend muestra el mensaje de error.
- **Doble clic o peticiones concurrentes**: Todos los formularios y acciones críticas (enviar reporte, cambiar estado de reporte, aplicar sanción, levantar sanción) implementan deshabilitación de controles y estado de carga (`isSubmitting`) para impedir múltiples envíos concurrentes.
- **Archivos adjuntos con formato o peso no permitido**: El componente de carga valida los archivos en tiempo real antes de incorporarlos al estado. Si un archivo supera los 5 MB o no es JPG/PNG, se descarta y se muestra un mensaje de advertencia específico.
- **Límite de evidencias**: La selección de archivos bloquea la adición de más de 5 imágenes en total.
- **Contraseña incorrecta de cuenta sancionada**: El backend devuelve 401 por credenciales inválidas antes de validar sanciones; el frontend muestra el error normal de credenciales sin revelar el estado de la cuenta.
- **Pérdida de conectividad durante la carga de evidencias en Admin**: Si una imagen de evidencia falla al descargarse como Blob, se muestra un estado de error en la tarjeta de la miniatura con opción de reintentar la descarga.
- **Cierre del modal con Object URLs activas**: Al cerrar el modal de reporte o salir de la pantalla de detalle de admin, se invocan inmediatamente los métodos de revocación (`URL.revokeObjectURL`) para evitar fugas de memoria.

---

## Functional Requirements

### Módulo de Reporte de Usuarios (Clientes y Profesionales)

- **FR-001**: El sistema DEBE mostrar un botón accesible "Reportar usuario" en la ficha pública de Cliente (`/clientes/:clientId`, `/clients/:clientId`) y de Profesional (`/profesionales/:id`).
- **FR-002**: El botón "Reportar usuario" DEBE mostrarse ÚNICAMENTE a usuarios autenticados con rol `CLIENT` o `PROFESSIONAL`. DEBE permanecer oculto para visitantes anónimos, usuarios con rol `ADMIN` y en el perfil propio del usuario autenticado.
- **FR-003**: Al presionar "Reportar usuario", el sistema DEBE abrir un diálogo modal accesible (`role="dialog"`, `aria-modal="true"`, foco atrapado, cierre con tecla Escape y clic en backdrop).
- **FR-004**: El modal de reporte DEBE permitir la selección múltiple de causas entre las siguientes opciones:
  - `COMPORTAMIENTO_INADECUADO`: "Comportamiento inadecuado"
  - `INCUMPLIMIENTO`: "Incumplimiento del servicio o acuerdo"
  - `FRAUDE`: "Fraude o actividad sospechosa"
  - `OTRO`: "Otro motivo"
- **FR-005**: Si la causa `OTRO` es seleccionada, el sistema DEBE desplegar un área de texto para la descripción detallada del reporte, con indicador de longitud (máx. 1000 caracteres) y obligatoriedad de al menos un carácter no vacío.
- **FR-006**: Si la causa `OTRO` no está seleccionada, el área de texto de descripción DEBE ser opcional con un límite máximo de 1000 caracteres.
- **FR-007**: El modal DEBE permitir adjuntar de forma opcional hasta 5 imágenes de evidencia con extensiones permitidas `.jpg`, `.jpeg`, `.png` y un tamaño máximo individual de 5 MB.
- **FR-008**: Para cada imagen seleccionada, el sistema DEBE generar una vista previa en miniatura con un botón accesible para quitarla de la lista de adjuntos.
- **FR-009**: El botón de envío del reporte DEBE permanecer deshabilitado hasta que:
  - Se haya seleccionado al menos una causa.
  - La descripción esté presente si se seleccionó la causa `OTRO`.
  - No existan errores de validación de archivos pendientes.
  - No haya un envío en curso (`isSubmitting === false`).
- **FR-010**: Al confirmar el envío, el sistema DEBE despachar una petición `POST /api/v1/reports` utilizando `multipart/form-data`, enviando:
  - `reportedClientId` si el reporte se originó en la ficha de un cliente.
  - `reportedProfessionalId` si el reporte se originó en la ficha de un profesional.
  - Múltiples entradas para `reasons`.
  - `description` si fue provista.
  - Lista de archivos binarios bajo la clave `files`.
- **FR-011**: Al recibir una respuesta exitosa (HTTP 201), el sistema DEBE cerrar el modal de reporte y presentar una confirmación visual clara al usuario indicando que el reporte fue enviado para revisión.
- **FR-012**: En caso de error HTTP 409 (`REPORT_ALREADY_EXISTS`), el sistema DEBE mostrar dentro del modal el mensaje: "Ya reportaste a este usuario".
- **FR-013**: Para otros errores de la API (HTTP 400, 404, 500 o error de red), el sistema DEBE presentar mensajes en español amigables y legibles dentro del modal, manteniendo los datos ingresados para que el usuario pueda corregirlos o reintentar.

---

### Módulo de Panel de Administración (Rol ADMIN)

- **FR-014**: El sistema DEBE proveer un layout administrativo dedicado para las rutas `/admin/**`, con esquema de color neutro oscuro (`slate-900` / `slate-800`), navegación propia, logotipo de AlToque, nombre del administrador y botón de cerrar sesión.
- **FR-015**: El layout administrativo NO DEBE incluir la barra de búsqueda de profesionales, el selector de roles de cliente/profesional, ni los enlaces a favoritos, solicitudes, cotizaciones o perfiles públicos.
- **FR-016**: La ruta `/admin` DEBE consultar `GET /api/v1/admin/dashboard/summary` y renderizar tarjetas métricas con:
  - Total de Clientes registrados (`totalClients`).
  - Total de Profesionales registrados (`totalProfessionals`).
  - Reportes pendientes de revisión (`pendingReports`).
- **FR-017**: En `/admin`, el sistema DEBE presentar la lista de reportes consultando `GET /api/v1/admin/reports`, con selector de filtro por estado (`TODOS`, `PENDIENTE`, `REVISADO`, `DESESTIMADO`) y soporte de paginación.
- **FR-018**: Por cada reporte en el listado, el sistema DEBE exhibir: identificador, causas asociadas, nombre del reportante, nombre del reportado, fecha de creación en formato local legible, estado actual y número de evidencias adjuntas.
- **FR-019**: Al seleccionar un reporte, el sistema DEBE navegar a la vista de detalle `/admin/reportes/:id` consultando `GET /api/v1/admin/reports/{id}`.
- **FR-020**: La vista de detalle del reporte DEBE presentar:
  - Información completa del reportante (nombre completo, correo electrónico).
  - Información completa del usuario reportado (nombre completo, correo electrónico).
  - Estado de sanción activa del reportado (`activeSanction`), indicando tipo (`BAN` o `RESTRICCION`) y fecha de vencimiento (`endsAt`) si aplica, o indicación de sin sanciones activas.
  - Causas del reporte y descripción detallada completa.
  - Galería de evidencias fotográficas adjuntas.
- **FR-021**: Cada imagen de evidencia DEBE descargarse mediante `GET /api/v1/admin/reports/{reportId}/evidences/{evidenceId}` incluyendo la cabecera `Authorization: Bearer <token>`, convirtiendo la respuesta en un `Blob` y generando un Object URL para renderizado seguro.
- **FR-022**: El sistema DEBE revocar todos los Object URLs de evidencias activas cuando la vista de detalle se desmonte o cuando se cierre el visualizador ampliado de imágenes.
- **FR-023**: Si el reporte se encuentra en estado `PENDIENTE`, el sistema DEBE habilitar las acciones:
  - "Marcar como revisado": envía `PATCH /api/v1/admin/reports/{id}/status` con `{ status: "REVISADO" }`.
  - "Desestimar reporte": envía `PATCH /api/v1/admin/reports/{id}/status` con `{ status: "DESESTIMADO" }`.
- **FR-024**: Si el reporte se encuentra en estado `REVISADO` o `DESESTIMADO`, las acciones de cambio de estado DEBEN mostrarse deshabilitadas o inactivas, indicando el estado final del reporte.
- **FR-025**: La vista de detalle DEBE permitir aplicar una sanción al usuario reportado mediante un modal interactivo con dos opciones de sanción:
  - `BAN`: Baneo permanente. Exige motivo (`reason`) obligatorio y un diálogo de confirmación explícito.
  - `RESTRICCION`: Restricción temporal. Exige motivo (`reason`) obligatorio y campos para ingresar años, meses y días de duración, exigiendo que la suma o al menos uno de los valores sea mayor a cero.
- **FR-026**: Al confirmar la sanción, el sistema DEBE enviar `POST /api/v1/admin/users/{userId}/sanctions` incluyendo `sanctionType`, `reason`, `originReportId: reportId`, y las duraciones si aplica. Al recibir HTTP 201, se actualiza la información de la sanción activa en el detalle.
- **FR-027**: Si el usuario reportado posee una sanción activa (`activeSanction`), la vista DEBE ofrecer la acción "Levantar sanción", la cual solicita confirmación y despacha `POST /api/v1/admin/sanctions/{sanctionId}/revoke`, actualizando el estado de la vista al completarse.

---

### Módulo de Manejo de Cuentas Sancionadas

- **FR-028**: En el formulario de inicio de sesión tradicional y Google (`LoginPage`), si el backend responde con HTTP 403 y un cuerpo que contiene `code: "ACCOUNT_BANNED"`, el sistema DEBE mostrar un mensaje de error destacado indicando que la cuenta fue suspendida permanentemente por la administración, suprimiendo cualquier opción de reenvío de correo de verificación.
- **FR-029**: En el formulario de inicio de sesión tradicional y Google, si el backend responde con HTTP 403 y un cuerpo que contiene `code: "ACCOUNT_RESTRICTED"`, el sistema DEBE mostrar un mensaje de error destacado indicando que la cuenta se encuentra temporalmente restringida hasta la fecha y hora indicadas en `endsAt` (formateada en español con zona horaria local), sin opción de reenvío de verificación.
- **FR-030**: Si una sesión activa recibe una respuesta HTTP 403 con `code: "ACCOUNT_BANNED"` o `code: "ACCOUNT_RESTRICTED"` en cualquier petición interceptada por el cliente de API, el sistema DEBE:
  - Limpiar la sesión activa de `localStorage` y la memoria del cliente.
  - Redirigir al usuario a la página de login (`/login`).
  - Mostrar en la página de login el mensaje informativo correspondiente a la sanción recibida.

---

## Technical & Architectural Mapping (Impact of `ADMIN` in `UserRole`)

La incorporación del valor `'ADMIN'` en el tipo unión `UserRole` (`export type UserRole = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';`) impacta múltiples piezas de la aplicación donde existían asunciones binarias. A continuación se detalla el comportamiento especificado para cada punto:

1. **`src/types/auth.ts`**:
   - `UserRole` se extiende a `'CLIENT' | 'PROFESSIONAL' | 'ADMIN'`.
   - `UserSession` y `LoginResponse` admiten `role?: UserRole`.
   - Se incorporan los tipos para errores de sanción (`AuthSanctionErrorPayload` con `code: 'ACCOUNT_BANNED' | 'ACCOUNT_RESTRICTED'`, `message: string`, `endsAt?: string`).
   - Se incorporan DTOs de reportes y administración (`CreateReportRequest`, `ReportResponse`, `AdminDashboardSummary`, `AdminReportItem`, `AdminReportDetail`, `ApplySanctionRequest`, `SanctionResponse`, etc.).

2. **`src/services/authService.ts`**:
   - `isUserSession`: debe aceptar `value.role === 'ADMIN'`.
   - `toAuthServiceError` y `toGoogleLoginError`: deben inspeccionar el payload de respuestas con status 403. Si el payload contiene `code === 'ACCOUNT_BANNED'` o `code === 'ACCOUNT_RESTRICTED'`, se genera un `AuthServiceError` con tipos de feedback dedicados (`account_banned`, `account_restricted`) y se almacena la fecha `endsAt` y el mensaje del backend, en lugar de asumir `unverified_account`.

3. **`src/context/AuthContext.tsx`**:
   - **Hidratación de sesiones sin rol**: El bloque que intenta resolver el rol consultando `getMyProfessionalProfile` y `getMyClientProfile` DEBE omitirse si `stored.role === 'ADMIN'` o si el token/usuario pertenece a un administrador. Un administrador no tiene perfil de cliente ni de profesional; consultar esos endpoints provocaría errores 403.
   - **Flujo de login y Google login**: Para un usuario con rol `ADMIN`, `roles` viene como `["ADMIN"]`. La condición `response.roles && response.roles.length === 2` es falsa, por lo que se persiste directamente la sesión sin abrir el selector de rol múltiple.
   - **`switchRole` y `selectRole`**: No aplican para administradores. Si un usuario con rol `ADMIN` invoca `switchRole`, la función no debe ejecutar ninguna acción o debe lanzar una excepción controlada.

4. **`src/components/auth/RoleSelectorModal.tsx`**:
   - Este modal solo gestiona la elección entre `CLIENT` y `PROFESSIONAL`. Al tener el usuario administrador un único rol en `roles`, nunca se activa ni se renderiza para administradores.

5. **`src/components/routing/ProtectedRoute.tsx`**:
   - El prop `allowedRoles?: readonly UserRole[]` admite `'ADMIN'`.
   - Para rutas protegidas con `allowedRoles={['ADMIN']}`, solo usuarios con `user.role === 'ADMIN'` tienen acceso. Cualquier otro rol ve la pantalla de acceso denegado ("No tenés permiso para ver esta página").
   - Para rutas protegidas existentes que no especifican `allowedRoles` (como `/mi-perfil` o `/dashboard`), si el usuario autenticado tiene rol `'ADMIN'`, el guard debe redirigirlo a `/admin` en lugar de permitirle entrar a páginas diseñadas para clientes o profesionales.

6. **`src/App.tsx`**:
   - **`RootRoute`**: Si `isAuthenticated` es verdadero: si `user.role === 'ADMIN'`, redirige a `/admin`; de lo contrario, redirige a `DASHBOARD_PATH`.
   - **`AppLayout`**: Debe detectar las rutas administrativas (`location.pathname.startsWith('/admin')`). Cuando la ruta es administrativa, no debe renderizarse el `Header` público ni el `Footer` público de la aplicación, dejando el control total al layout administrativo (`AdminLayout`).
   - **Rutas**: Se agregan las rutas administrativas protegidas:
     - `/admin`: Dashboard general y listado de reportes.
     - `/admin/reportes/:id`: Detalle y moderación de reporte.

7. **`src/components/layout/Header.tsx`**:
   - En caso de que el `Header` público llegara a renderizarse con un usuario `ADMIN` (por ejemplo, si visita la página de inicio o los términos y condiciones):
     - El menú desplegable de usuario NO debe mostrar "Mi perfil", "Editar perfil", "Mis Favoritos" ni "Mis cotizaciones".
     - Tampoco debe mostrar el botón de "Cambiar rol".
     - En su lugar, debe mostrar un enlace hacia "Panel de administración" (`/admin`) y la opción de "Cerrar sesión".
     - El avatar debe utilizar el esquema visual neutro en lugar del color verde de cliente o azul de profesional.

8. **`src/components/layout/DashboardLayout.tsx`**:
   - Si un usuario `ADMIN` ingresara accidentalmente a un componente envuelto por `DashboardLayout`, el layout debe redirigirlo a `/admin`. La lógica que evalúa `isProfessional = ... || user?.role === 'PROFESSIONAL'` ya no asume que si no es profesional es cliente.

9. **`src/pages/MyProfilePage.tsx` y `src/pages/EditProfilePage.tsx`**:
   - La condición que bifurca entre `MyClientProfileView` y `MyProfessionalProfileView` no debe asumir que cualquier rol que no sea `'CLIENT'` es un profesional. Si `user.role === 'ADMIN'`, la página debe redirigir a `/admin` o mostrar un mensaje claro de que los administradores no poseen perfil de usuario.

---

## Key Entities

- **Report**: Representa una denuncia interpuesta por un usuario contra otro.
  - Atributos principales: `id` (Long), `reporter` (Usuario reportante con `id`, `fullName`, `email`), `reportedUser` (Usuario reportado con `id`, `fullName`, `email`, `role`, `professionalPublicId`), `status` (`PENDIENTE` | `REVISADO` | `DESESTIMADO`), `reasons` (lista de `COMPORTAMIENTO_INADECUADO`, `INCUMPLIMIENTO`, `FRAUDE`, `OTRO`), `description` (texto opcional/obligatorio, hasta 1000 caracteres), `evidenceCount` (entero), `createdAt` (timestamp ISO), `updatedAt` (timestamp ISO opcional).
- **ReportEvidence**: Representa una imagen adjunta como prueba en un reporte.
  - Atributos: `id` (Long), `originalFilename` (string), `mimeType` (`image/jpeg` | `image/png`), `fileSize` (bytes), `downloadUrl` (string con ruta al endpoint autenticado).
- **Sanction**: Representa una sanción disciplinaria aplicada sobre un usuario.
  - Atributos: `id` (Long), `userId` (Long), `adminId` (Long), `originReportId` (Long opcional), `sanctionType` (`BAN` | `RESTRICCION`), `reason` (string obligatorio), `endsAt` (timestamp ISO opcional, nulo para baneo permanente), `createdAt` (timestamp ISO), `revokedAt` (timestamp ISO opcional), `revokedBy` (Long opcional).
- **AdminDashboardSummary**: Métricas agregadas para la pantalla principal de administración.
  - Atributos: `totalClients` (número), `totalProfessionals` (número), `pendingReports` (número).
- **AuthSanctionError**: Estructura de error devuelta por el servidor con código HTTP 403 cuando una cuenta posee una sanción vigente.
  - Atributos: `code` (`ACCOUNT_BANNED` | `ACCOUNT_RESTRICTED`), `message` (string descriptivo), `endsAt` (timestamp ISO opcional).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El tiempo total requerido para que un usuario reporte a otro (desde que pulsa "Reportar usuario", selecciona una causa y confirma) no supera los 30 segundos en condiciones normales de uso.
- **SC-002**: El 100% de los intentos de adjuntar archivos que no cumplan el formato (`.jpg`, `.jpeg`, `.png`) o excedan 5 MB son bloqueados y notificados inmediatamente en el cliente sin consumir ancho de banda de subida.
- **SC-003**: El 100% de los reportes enviados por usuarios que ya poseían un reporte previo activo contra el mismo destinatario muestran la notificación explicativa correspondiente en español ("Ya reportaste a este usuario") en menos de 1 segundo tras la respuesta del backend.
- **SC-004**: Los administradores pueden visualizar el resumen de métricas y la primera página de reportes pendientes inmediatamente tras iniciar sesión, con carga de datos en una única vista consolidada.
- **SC-005**: El 100% de los accesos a evidencias fotográficas en el panel de administración se realizan mediante peticiones con token seguro y liberan la memoria asociada (`URL.revokeObjectURL`) inmediatamente al cerrar la vista o salir de la pantalla.
- **SC-006**: Una cuenta sancionada con restricción temporal o suspensión permanente que intenta iniciar sesión recibe información clara e inequívoca sobre su estado en menos de 1 segundo, sin que se le presente en ningún caso la opción errónea de reenviar correo de verificación.
- **SC-007**: El 100% de los intentos de acceso a rutas `/admin/**` por usuarios no autorizados (anónimos, clientes o profesionales) son bloqueados de forma inmediata sin mostrar datos del panel de administración.

---

## Assumptions

1. **Autenticación del Administrador**: El backend provee cuentas con rol `ADMIN` que autentican exitosamente en `/api/v1/login`, devolviendo `role: "ADMIN"`, `roles: ["ADMIN"]`, `professionalId: null` y un JWT portador de las autorizaciones requeridas para los endpoints `/api/v1/admin/**`.
2. **Identificadores en Fichas Públicas**:
   - En la ficha pública de Cliente (`ClientProfilePage`), el identificador disponible en la ruta (`useParams().clientId`) o en los datos del perfil corresponde al `reportedClientId` numérico requerido por `POST /api/v1/reports`.
   - En la ficha pública de Profesional (`ProfessionalProfilePage`), el identificador público (`id` tipo UUID) corresponde al `reportedProfessionalId` requerido por el backend.
3. **Persistencia de Sesión**: La clave de almacenamiento local `al_toque_session` continúa siendo la única fuente de verdad para la persistencia de la sesión activa tanto para clientes y profesionales como para administradores.
4. **Ausencia de Perfiles para Admin**: Las cuentas con rol `ADMIN` no cuentan con perfiles en las tablas de clientes o profesionales; las pantallas de administración operan con los identificadores de usuario (`userId`) devueltos en las entidades de reporte.

---

## Decisiones Registradas como Pendientes (Sin Resolver)

De acuerdo a las reglas del proyecto, las siguientes definiciones de diseño e interacción quedan formalmente registradas como **pendientes**, acompañadas por la recomendación técnica respectiva:

1. **Ubicación exacta del botón "Reportar usuario" en cada ficha**:
   - *Detalle*: La ficha de cliente (`ClientProfileCard`) y la de profesional (`ProfileHeader` / ficha de profesional) tienen maquetaciones diferentes.
   - *Recomendación*: En la ficha de profesional, ubicar un botón discreto con ícono de advertencia/bandera en la esquina superior derecha de la tarjeta de cabecera (`ProfileHeader`), junto al botón de compartir/volver. En la ficha de cliente (`ClientProfileCard`), ubicarlo al pie de la información principal o alineado con las acciones secundarias de la cabecera, con estilo secundario/outline para no competir con los llamados a la acción primarios.
2. **Estilo de la confirmación visual de envío exitoso**:
   - *Detalle*: Puede presentarse como un toast/alerta flotante temporal (auto-dismiss), un banner fijo en la cabecera de la ficha pública, o un estado de éxito dentro del mismo modal antes de cerrarse.
   - *Recomendación*: Mostrar una pantalla intermedia breve de éxito dentro del modal (ícono de verificación verde con mensaje "Tu reporte fue enviado. Nuestro equipo lo revisará a la brevedad") con un botón de cierre o autocierre a los 2.5 segundos, asegurando que el usuario perciba la confirmación sin depender de un toast efímero.
3. **Estilo de paginación del listado de reportes en el panel de admin**:
   - *Detalle*: La aplicación utiliza en algunas pantallas el patrón "Ver más" tipo scroll incremental (ej. en búsqueda de profesionales) y en otras paginación tradicional con controles numerados / "Anterior" y "Siguiente".
   - *Recomendación*: En un panel de auditoría y moderación administrativa se recomienda la paginación tradicional con números de página, selector de tamaño de página y botones "Anterior" / "Siguiente" (basado en `page`, `size`, `totalPages` que devuelve `GET /api/v1/admin/reports`), ya que permite a los moderadores auditar lotes de casos específicos y compartir referencias de páginas de trabajo.
4. **Manejo del 403 de sanción en peticiones activas sin hooks de React**:
   - *Detalle*: Un interceptor de respuesta en `apiClient` (`axios`) no puede ejecutar hooks de React (como `useAuth` o `useNavigate`).
   - *Recomendación*: Configurar un interceptor de respuesta en `apiClient` que, al detectar un status 403 cuyo cuerpo incluya `code === 'ACCOUNT_BANNED'` o `code === 'ACCOUNT_RESTRICTED'`, elimine la sesión de `localStorage` (`localStorage.removeItem(SESSION_STORAGE_KEY)` y `setAuthToken(null)`), almacene temporalmente los datos del mensaje de sanción en `sessionStorage` para lectura en el login, y ejecute una redirección directa de ventana (`window.location.assign('/login?sanctioned=true')`), o dispare un evento desacoplado `window.dispatchEvent(new CustomEvent('auth:sanctioned', { detail: data }))` que sea escuchado por `AuthProvider`.
5. **Navegación del Administrador a la ficha pública del usuario reportado**:
   - *Detalle*: El reporte contiene el nombre y datos del reportado, pero no se especifica si el administrador puede hacer clic para abrir la vista pública del usuario reportado.
   - *Recomendación*: Permitir que el administrador pueda abrir la ficha pública del profesional (`/profesionales/:professionalPublicId`) o cliente (`/clientes/:id`) en una pestaña nueva (`target="_blank"`), siempre y cuando las fichas públicas sean accesibles para lectura por administradores.
6. **Visualización del historial de sanciones previas del reportado**:
   - *Detalle*: El contrato de backend provee `activeSanction` (la sanción vigente o null), pero no una lista del historial histórico de sanciones ya cumplidas o revocadas.
   - *Recomendación*: En esta versión limitarse estrictamente a mostrar `activeSanction` conforme al contrato verificado. Si a futuro el backend expone un endpoint de historial de sanciones, integrarlo en una pestaña secundaria del detalle.
