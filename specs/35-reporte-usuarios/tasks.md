# Tasks: US 35 - Reporte de Usuarios y Moderación Administrativa (Frontend)

**Feature**: `35-reporte-usuarios`  
**Branch**: `35-reporte-usuarios`  
**Input**: `specs/35-reporte-usuarios/spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/interfaces.md`, `contracts/backend-api-contracts.md` y `quickstart.md`  
**Target Output**: Sistema integral de reporte de usuarios y panel de moderación administrativa para AlToque:
1. Acción de reportar usuario en fichas públicas ajenas (Cliente y Profesional) con modal accesible, selección múltiple de causas, descripción condicional obligatoria para "Otro", adjunto de hasta 5 fotos (JPG/PNG, máx. 5 MB) con vista previa y revocación de URLs de objeto, bloqueo de doble envío y confirmación visual con autocierre a los 2.5 s.
2. Incorporación robusta del rol `ADMIN` en sesión y enrutamiento: layout exclusivo en slate oscuro, rutas `/admin` y `/admin/reportes/:id` bajo `ProtectedRoute`, redirección defensiva fuera de rutas generales, menú de usuario adaptado y exclusión de consultas de perfil de cliente/profesional.
3. Manejo de cuentas sancionadas (`ACCOUNT_BANNED`, `ACCOUNT_RESTRICTED`): interceptor de API con evento global desacoplado y semáforo reiniciable, aviso flash en `sessionStorage`, mensajes en español con fecha formateada en el login y omisión de reenvío de verificación.
4. Panel de administración: tarjetas métricas, tabla de reportes con filtro por estado y paginación numerada, detalle con visor de evidencias cargadas como Blob autenticado, actualización de estado a Revisado/Desestimado y aplicación/revocación de sanciones.

---

## Reglas de Ejecución

- Cada fase corresponde a un commit atómico y deja `npm run typecheck` y `npm test` pasando en verde.
- Cada tarea incluye sus tests colocalizados o actualiza las suites existentes correspondientes.
- No se agregan dependencias externas a `package.json`.
- Las sesiones guardadas sin roles o sin role no deben romper la aplicación (`roles` y `role` opcionales en todo momento).
- `[P]` solo se aplica a tareas que tocan archivos distintos y no dependen entre sí.
- Rutas relativas en las importaciones, consistentes con las convenciones del repositorio.

---

## Phase 1: Tipos y Servicios Base

**Purpose**: Definir las interfaces TypeScript del contrato backend para reportes, administración y sanciones, extender el modelo de autenticación con `ADMIN` y desarrollar los servicios HTTP colocalizados con sus pruebas.

**Checkpoint**: `src/types/reports.ts`, `src/types/admin.ts` y `src/types/auth.ts` tipados en modo estricto sin `any`. `reportService.ts` y `adminService.ts` testeados con mocks de `apiClient` cubriendo serialización multipart, query params y manejo de errores. `npm run typecheck` y `npm test` en verde.

- [x] T001 [P] Crear tipos de datos y DTOs para reportes en `src/types/reports.ts` y tests de compatibilidad en `src/types/reports.test.ts`.
  - **Detalle**: Definir `ReportReason` (`'COMPORTAMIENTO_INADECUADO' | 'INCUMPLIMIENTO' | 'FRAUDE' | 'OTRO'`), `ReportStatus` (`'PENDIENTE' | 'REVISADO' | 'DESESTIMADO'`), `ReportTarget` (tipo discriminado para cliente con `clientId: number` o profesional con `professionalId: string`), `CreateReportParams` y `ReportResponse` (`id`, `reporterId`, `reportedUserId`, `status`, `reasons`, `description`, `evidenceCount`, `createdAt`). Sin `any`.
  - **Tests**: Validar compatibilidad estructural de payloads válidos y contratos de respuesta.

- [x] T002 [P] Crear tipos de datos para administración y sanciones en `src/types/admin.ts` y tests en `src/types/admin.test.ts`.
  - **Detalle**: Definir `AdminDashboardSummary` (`totalClients`, `totalProfessionals`, `pendingReports`), `AdminReportUserSummary`, `AdminReportListItem`, `AdminReportsPageResponse` (`content`, `page`, `size`, `totalElements`, `totalPages`), `AdminEvidence` (`id`, `originalFilename`, `mimeType`, `fileSize`, `downloadUrl`), `SanctionType` (`'BAN' | 'RESTRICCION'`), `ActiveSanction`, `AdminReportDetail`, `ApplySanctionRequest` (`sanctionType`, `reason`, `originReportId?`, `durationYears?`, `durationMonths?`, `durationDays?`), `SanctionResponse` y `RevokeSanctionResponse`.
  - **Tests**: Validar consistencia de tipos discriminados y esquemas de respuesta del panel.

- [x] T003 Extender tipos de autenticación con rol `ADMIN` y errores de sanción en `src/types/auth.ts` y tests en `src/types/authRole.test.ts`.
  - **Detalle**: Extender `UserRole = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN'`. Incorporar `AuthSanctionErrorPayload` (`code: 'ACCOUNT_BANNED' | 'ACCOUNT_RESTRICTED'`, `message: string`, `endsAt?: string`). Extender `AuthFeedbackType` con `'account_banned'` y `'account_restricted'`. Agregar `endsAt?: string` opcional a `StatusFeedback`.
  - **Tests**: Verificar que `UserRole` admite `'ADMIN'` y que las interfaces de sesión aceptan los nuevos valores.

- [x] T004 Implementar servicio de reportes en `src/services/reportService.ts` y sus pruebas en `src/services/reportService.test.ts`.
  - **Detalle**: Exportar `reportService` con el método `createReport(params: CreateReportParams): Promise<ReportResponse>`. Construir `FormData` con las claves exactas del contrato: `reportedClientId` (Long) o `reportedProfessionalId` (UUID), `reasons` (entradas repetidas para cada causa), `description` (si existe texto) y `files` (cada archivo File adjunto). Despachar `POST /api/v1/reports` con `multipart/form-data`.
  - **Tests**: Validar armado correcto de `FormData` con destinatario cliente o profesional; validar múltiples causas en `reasons`; validar inclusión de adjuntos en `files`; validar captura y propagación de errores HTTP (400, 404, 409).

- [x] T005 Implementar servicio de administración en `src/services/adminService.ts` y sus pruebas en `src/services/adminService.test.ts`.
  - **Detalle**: Exportar `adminService` con los métodos: `getSummary()`, `getReports(status?, page?, size?)` con query string ordenada, `getReport(id)`, `getEvidenceBlob(reportId, evidenceId)` con `responseType: 'blob'`, `updateReportStatus(id, status)`, `applySanction(userId, request)` y `revokeSanction(sanctionId)`.
  - **Tests**: Validar llamadas a endpoints correctos; serialización de query params en `getReports`; respuesta de Blob binario en evidencias; payloads JSON en actualización de estado y aplicación/revocación de sanciones.

---

## Phase 2: Rol ADMIN en Sesión y Enrutamiento

**Purpose**: Adaptar la sesión, autenticación y enrutamiento del frontend para soportar formalmente el rol `ADMIN`: omitir consultas de perfil en la hidratación, restringir conmutación de roles, blindar guardas de rutas, redirigir administradores a `/admin` y adaptar menús y layouts.

**Checkpoint**: `npm run typecheck` y `npm test` en verde. Un admin que inicia sesión llega a `/admin`; si intenta ir a `/dashboard`, `/mi-perfil` o `/buscar` es redirigido a `/admin` sin bucles. Un usuario no admin en `/admin` ve pantalla de sin permiso.

- [x] T006 [US6] Adaptar validación de sesión de usuario en `src/services/authService.ts` y tests en `src/services/authService.test.ts`.
  - **Detalle**: Modificar `isUserSession(value: unknown)` para admitir `value.role === 'ADMIN'` junto a `CLIENT` y `PROFESSIONAL`, evitando que `getStoredSession()` descarte sesiones de administradores.
  - **Tests**: Validar que `isUserSession` retorne `true` para objetos con `role: 'ADMIN'`.

- [x] T007 [US6] Adaptar hidratación de sesión y exclusión de conmutación de roles en `src/context/AuthContext.tsx` y tests en `src/context/AuthContext.test.tsx`.
  - **Detalle**:
    - En el `useEffect` de hidratación: si `stored.role === 'ADMIN'`, omitir explícitamente las consultas a `getMyProfessionalProfile` y `getMyClientProfile` (un admin no posee perfiles en esas tablas).
    - En `login` y `loginWithGoogle`: para un usuario `ADMIN`, `roles` contiene `["ADMIN"]` (longitud 1), por lo que se persiste directamente sin abrir `RoleSelectorModal`.
    - En `switchRole` y `selectRole`: si el rol activo es `ADMIN`, no ejecutar acción de cambio o lanzar excepción controlada.
  - **Tests**: Verificar que la sesión `ADMIN` se hidrata sin invocar servicios de perfil de clientes ni profesionales; verificar que no se dispara `pendingRoleSelection`.

- [x] T008 [US2] [US6] Adaptar control de acceso y redirección defensiva en `src/components/routing/ProtectedRoute.tsx` y tests en `src/components/routing/ProtectedRoute.test.tsx`.
  - **Detalle**:
    - Soportar `'ADMIN'` en `allowedRoles`.
    - Si la ruta requiere roles específicos (ej. `['ADMIN']`) y el usuario no lo posee, renderizar la pantalla de "sin permiso".
    - Si la ruta NO especifica `allowedRoles` (o solo permite `CLIENT`/`PROFESSIONAL`) y el usuario activo tiene `user.role === 'ADMIN'`, redirigir inmediatamente a `/admin` con `{ replace: true }`.
  - **Tests**: Validar acceso concedido a `ADMIN` en rutas con `allowedRoles={['ADMIN']}`; validar bloqueo de cliente/profesional en rutas de admin; validar redirección de `ADMIN` a `/admin` en rutas protegidas generales.

- [x] T009 [US2] [US6] Configurar rutas `/admin`, `/admin/reportes/:id`, `RootRoute` y `AppLayout` en `src/App.tsx` y tests en `src/App.test.tsx`.
  - **Detalle**:
    - En `RootRoute`: si `isAuthenticated` es verdadero y `user.role === 'ADMIN'`, redirigir a `/admin` con `{ replace: true }`. Para otros roles, redirigir a `DASHBOARD_PATH`.
    - En `AppLayout`: evaluar `const isAdminRoute = location.pathname.startsWith('/admin')`. Si es ruta de admin, renderizar directamente `<AppRoutes />` sin `Header` ni `Footer` públicos.
    - Declarar las rutas protegidas `/admin` (renderizando `AdminDashboardPage`) y `/admin/reportes/:id` (renderizando `AdminReportDetailPage`) con `allowedRoles={['ADMIN']}`.
  - **Tests**: Validar redirección de `RootRoute` según rol; validar ausencia de `Header`/`Footer` en `/admin`; validar montaje de páginas administrativas.

- [x] T010 [US6] Adaptar menú contextual de usuario en `src/components/layout/Header.tsx` y tests en `src/components/layout/Header.test.tsx`.
  - **Detalle**: Si el usuario autenticado tiene `user.role === 'ADMIN'`, el menú desplegable de usuario debe mostrar únicamente: enlace a "Panel de administración" (`/admin`) y botón "Cerrar sesión". Ocultar "Mi perfil", "Editar perfil", "Mis Favoritos", "Mis cotizaciones" y conmutación de rol.
  - **Tests**: Validar renderizado de opciones de menú para rol `ADMIN`; validar ausencia de enlaces a perfiles de cliente y profesional.

- [x] T011 [P] [US6] Blindar redirección para `ADMIN` en `src/components/layout/DashboardLayout.tsx` y tests en `src/components/layout/DashboardLayout.test.tsx`.
  - **Detalle**: Si `user?.role === 'ADMIN'`, retornar `<Navigate to="/admin" replace />`. Asegurar que la lógica de selección de tema (`sidebarTheme`) no asuma que si no es profesional es cliente cuando se evalúa un admin.
  - **Tests**: Validar redirección inmediata a `/admin` cuando un usuario con rol `ADMIN` entra a `DashboardLayout`.

- [x] T012 [P] [US6] Blindar vistas de perfil propio para `ADMIN` en `src/pages/MyProfilePage.tsx` y `src/pages/EditProfilePage.tsx` con sus tests colocalizados.
  - **Detalle**: En ambas páginas, agregar salvaguarda al inicio: si `user?.role === 'ADMIN'`, redirigir a `/admin` con `<Navigate to="/admin" replace />`.
  - **Tests**: Validar redirección a `/admin` en `MyProfilePage.test.tsx` y `EditProfilePage.test.tsx` cuando la sesión es de rol `ADMIN`.

- [x] T013 [US2] [US6] Adaptar redirecciones post-login y sesión activa en `src/pages/LoginPage.tsx` y tests en `src/pages/LoginPage.test.tsx`.
  - **Detalle**:
    - Resolver la ruta de destino: `const targetPath = user?.role === 'ADMIN' ? '/admin' : DASHBOARD_PATH;`.
    - Usar `targetPath` en el `useEffect` de sesión activa y en los callbacks `onSuccess` del formulario tradicional y de Google.
  - **Tests**: Validar que el login de un administrador redirige a `/admin` y el de un cliente/profesional a `/dashboard`.

---

## Phase 3: Sanciones en Login y en Requests

**Purpose**: Interceptar errores HTTP 403 con códigos `ACCOUNT_BANNED` y `ACCOUNT_RESTRICTED` tanto en peticiones de API activas (desalojo de sesión y aviso flash) como en el formulario de login (mensaje en español con fecha formateada sin reenvío de correo).

**Checkpoint**: `src/services/apiClient.test.ts`, `src/services/authService.test.ts` y `src/components/auth/LoginForm.test.tsx` en verde. Interceptor actúa solo en 403 con código de sanción, ignora URLs de login y es idempotente ante ráfagas concurrentes pero se reinicia tras nuevo login.

- [x] T014 [US5] Implementar interceptor de respuestas 403 por sanción e idempotencia con reinicio en `src/services/apiClient.ts` y tests en `src/services/apiClient.test.ts`.
  - **Detalle**:
    - Agregar interceptor de respuesta en `apiClient.interceptors.response.use`.
    - Filtrar: solo actuar si `error.response?.status === 403` y `error.config?.url` NO contiene `/api/v1/login`.
    - Verificar payload: `const code = error.response?.data?.code; if (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_RESTRICTED')`.
    - Semáforo `let isHandlingSanction = false`. Solo la primera petición emite `window.dispatchEvent(new CustomEvent('al_toque:account_sanctioned', { detail }))` y guarda en `sessionStorage.setItem('al_toque_sanction_notice', JSON.stringify(detail))`.
    - Exportar función `resetSanctionHandling()` para permitir reiniciar el semáforo cuando se establece una nueva sesión o finaliza el procesamiento.
  - **Tests**: Validar emisión de evento y guardado en `sessionStorage` ante 403 con código de sanción; validar que ignora `/api/v1/login`; validar idempotencia frente a 5 peticiones 403 simultáneas; validar que tras invocar `resetSanctionHandling()`, una nueva sanción vuelve a emitir el evento.

- [x] T015 [US5] Integrar listener del evento de sanción y reinicio de semáforo en `src/context/AuthContext.tsx` y tests en `src/context/AuthContext.test.tsx`.
  - **Detalle**:
    - En `AuthProvider`: suscribirse al evento `al_toque:account_sanctioned`. Al recibirlo, invocar `logout()`, limpiar estados y navegar a `/login` con `{ replace: true }`.
    - En `login`, `loginWithGoogle`, `establishSession` y `selectRole`: invocar `resetSanctionHandling()` para que una segunda sanción en la misma pestaña vuelva a cortar la sesión.
  - **Tests**: Validar que el evento ejecuta `logout()`; validar escenario de sanción -> logout -> nuevo login -> nueva sanción que vuelve a cerrar la sesión.

- [x] T016 [US5] Mapear errores de sanción 403 en `src/services/authService.ts` y tests en `src/services/authService.test.ts`.
  - **Detalle**:
    - En `toAuthServiceError`: si `status === 403`, inspeccionar `payload.code`. Si es `ACCOUNT_BANNED`, retornar `AuthServiceError` con `feedbackType: 'account_banned'` y mensaje del backend o fallback. Si es `ACCOUNT_RESTRICTED`, retornar `feedbackType: 'account_restricted'`, mensaje y `endsAt`. Si no hay código de sanción, mantener `unverified_account`.
    - En `toGoogleLoginError`: aplicar la misma detección antes del fallback de token inválido.
  - **Tests**: Validar retorno de `account_banned` y `account_restricted` con `endsAt` en login tradicional y Google; validar que un 403 estándar sigue mapeando a `unverified_account`.

- [x] T017 [US5] Presentar alertas de sanción sin reenvío y con fecha formateada en `src/components/auth/LoginForm.tsx` y `src/pages/LoginPage.tsx` con sus tests colocalizados.
  - **Detalle**:
    - Crear helper `formatSanctionDate(endsAt: string)` que formatea en español neutro (ej. `"17 de diciembre de 2026 a las 20:15"`).
    - En `LoginForm`: si `feedback.type === 'account_banned'`, mostrar alerta roja con mensaje de suspensión permanente. Si `feedback.type === 'account_restricted'`, mostrar alerta con mensaje de restricción hasta la fecha formateada. En ninguno de estos casos renderizar el botón de reenviar verificación.
    - En `LoginPage`: al montar, leer `sessionStorage.getItem('al_toque_sanction_notice')`. Si existe, inicializar el feedback del formulario con el aviso de sanción y removerlo inmediatamente de `sessionStorage` (aviso flash de un solo uso).
  - **Tests**: Validar renderizado de mensajes de ban y restricción; validar ausencia de botón de reenvío de correo; validar consumo y limpieza del aviso flash de `sessionStorage`.

---

## Phase 4: Reportar Usuario en Fichas Públicas

**Purpose**: Implementar el modal de reporte, validaciones de motivos y fotos, previsualizaciones con revocación de Object URLs, confirmación intermedia de éxito con autocierre y botón con detección de perfil propio agnóstica de rol integrado en perfiles ajenos.

**Checkpoint**: `ReportUserButton.test.tsx`, `ReportUserModal.test.tsx`, `ClientProfilePage.test.tsx` y `ProfessionalProfilePage.test.tsx` en verde. El botón nunca aparece en el perfil propio (incluso con doble rol en modo opuesto), ni para anónimos ni para ADMIN. El modal envía `FormData` correcto y muestra confirmación con autocierre a 2.5 s.

- [x] T018 [P] [US1] Implementar hook de estado y validación para el reporte en `src/hooks/useReportUser.ts` y tests en `src/hooks/useReportUser.test.ts`.
  - **Detalle**: Manejar estados de apertura del modal, causas seleccionadas, texto de descripción, lista de archivos `{ file: File, previewUrl: string }`, errores de validación, estado de envío (`isSubmitting`), estado de éxito (`isSuccess`) y error de red (`errorMessage`). Exponer métodos para alternar motivos, cambiar texto, agregar archivos (validando formato JPG/PNG y 5 MB máx., hasta 5 fotos en total), quitar archivo (revocando su URL), resetear y enviar invocando `reportService.createReport`.
  - **Tests**: Validar obligatoriedad de descripción si se selecciona `OTRO`; validar descarte de archivos inválidos o pesados; validar tope de 5 fotos; validar revocación de URLs al quitar foto; mapeo de error 409 a *"Ya reportaste a este usuario"*.

- [x] T019 [US1] Implementar modal accesible de reporte con confirmación visual en `src/components/reports/ReportUserModal.tsx` y tests en `src/components/reports/ReportUserModal.test.tsx`.
  - **Detalle**:
    - Modal accesible (`role="dialog"`, `aria-modal="true"`, foco atrapado, Escape para cerrar).
    - Casillas de verificación para `COMPORTAMIENTO_INADECUADO`, `INCUMPLIMIENTO`, `FRAUDE`, `OTRO`.
    - Área de texto para descripción con contador de caracteres (máx. 1000), desplegada u obligatoria si se selecciona `OTRO`.
    - Selector de imágenes con miniaturas, nombre, tamaño y botón para quitar cada foto.
    - Botón de envío deshabilitado si no hay causas, si falta descripción con `OTRO` o durante el envío (`isSubmitting`).
    - Al tener éxito: mostrar tarjeta intermedia con checkmark verde, mensaje de confirmación y autocierre programado a los 2.5 segundos con `setTimeout`, además de botón manual de cerrar.
  - **Tests**: Validar accesibilidad del diálogo; habilitación/deshabilitación del botón de enviar; renderizado de miniaturas; pantalla de éxito con autocierre; visualización de errores del backend.

- [x] T020 [US1] Implementar botón de reporte con detección agnóstica de perfil propio en `src/components/reports/ReportUserButton.tsx` y tests en `src/components/reports/ReportUserButton.test.tsx`.
  - **Detalle**:
    - Recibir `target: ReportTarget` y `targetFullName: string`.
    - Evaluar visibilidad: si `!user` o `user.role === 'ADMIN'`, retornar `null`.
    - Detección agnóstica de perfil propio: si `target.type === 'client'` y `(target.clientId === user.id || String(target.clientId) === 'me')`, retornar `null`. Si `target.type === 'professional'` y `(target.professionalId === 'me' || (Boolean(user.professionalId) && user.professionalId === target.professionalId))`, retornar `null`.
    - Botón accesible con ícono de bandera/alerta en esquina superior de cabecera que abre `ReportUserModal`.
  - **Tests**: Validar visibilidad para cliente y profesional en fichas ajenas; validar que se oculta para anónimos, admin y perfil propio en ambos roles.

- [x] T021 [US1] Integrar `ReportUserButton` en fichas públicas ajenas en `src/pages/ClientProfilePage.tsx` y `src/pages/ProfessionalProfilePage.tsx` con sus tests colocalizados.
  - **Detalle**:
    - En `ClientProfilePage`: ubicar `ReportUserButton` en el encabezado de la ficha de cliente pasando `target={{ type: 'client', clientId: Number(effectiveClientId) }}`.
    - En `ProfessionalProfilePage`: ubicar `ReportUserButton` en `ProfileHeader` pasando `target={{ type: 'professional', professionalId: id }}`.
  - **Tests**: Validar presencia del botón en `ClientProfilePage.test.tsx` y `ProfessionalProfilePage.test.tsx` solo cuando corresponde; validar apertura del modal al hacer clic.

---

## Phase 5: Panel de Admin - Métricas, Lista, Filtros y Paginación

**Purpose**: Desarrollar la primera parte del panel de administración: layout slate oscuro, pantalla principal `/admin`, tarjetas con métricas de `dashboard/summary`, tabla de reportes, selector de filtros por estado y paginación numerada.

**Checkpoint**: `src/pages/admin/AdminDashboardPage.test.tsx`, `AdminSummaryCards.test.tsx`, `AdminReportsFilter.test.tsx`, `AdminReportsTable.test.tsx` y `AdminPagination.test.tsx` en verde. Un admin visualiza contadores, filtra por estado y navega páginas numéricamente.

- [ ] T022 [P] [US2] Implementar layout de administración en slate oscuro en `src/components/admin/AdminLayout.tsx` y tests en `src/components/admin/AdminLayout.test.tsx`.
  - **Detalle**: Maquetar contenedor con fondo `bg-slate-900` / `bg-slate-800` y texto claro, barra superior con logo AlToque, etiqueta de "Administración", nombre del administrador autenticado y botón accesible de "Cerrar sesión" invocando `logout()`. Sin buscador de profesionales ni menús de clientes/profesionales.
  - **Tests**: Validar renderizado de elementos del layout; ejecución de logout al presionar salir; estructura semántica.

- [ ] T023 [P] [US2] Implementar hook y tarjetas de métricas en `src/hooks/useAdminSummary.ts` y `src/components/admin/AdminSummaryCards.tsx` con tests en `src/components/admin/AdminSummaryCards.test.tsx`.
  - **Detalle**: Hook que consulta `adminService.getSummary()`. Componente que renderiza 3 tarjetas: Total de Clientes (`totalClients`), Total de Profesionales (`totalProfessionals`) y Reportes Pendientes (`pendingReports`) con íconos alusivos y estados de carga skeleton.
  - **Tests**: Validar renderizado de valores numéricos; visualización de estados de carga y error con botón de reintentar.

- [ ] T024 [P] [US3] Implementar selector de filtros por estado y paginación numerada en `src/components/admin/AdminReportsFilter.tsx` y `src/components/admin/AdminPagination.tsx` con sus tests colocalizados.
  - **Detalle**:
    - `AdminReportsFilter`: pestañas o botones para filtrar por `'TODOS'`, `'PENDIENTE'`, `'REVISADO'`, `'DESESTIMADO'`.
    - `AdminPagination`: controles "Anterior", "Siguiente" y botones numéricos de página según `page` y `totalPages` (con elipsis si hay muchas páginas), deshabilitando botones en extremos.
  - **Tests**: Validar emisión de cambio de filtro; validación de números de página y emisión de cambio de página; deshabilitación de anterior en página 0 y siguiente en última página.

- [ ] T025 [US3] Implementar hook de listado y tabla de reportes en `src/hooks/useAdminReports.ts` y `src/components/admin/AdminReportsTable.tsx` con tests en `src/components/admin/AdminReportsTable.test.tsx`.
  - **Detalle**:
    - Hook `useAdminReports`: orquesta carga de reportes según filtro de estado y página actual invocando `adminService.getReports`.
    - Componente `AdminReportsTable`: tabla con columnas: ID, Fecha, Motivos (badges), Reportante (nombre y email), Reportado (nombre, rol y enlace externo con `target="_blank"` a su perfil público), Estado (badge de color) y Acción ("Ver detalle" navegando a `/admin/reportes/:id`). Estado vacío y skeletons de carga.
  - **Tests**: Validar renderizado de filas; formato de fecha local; enlaces con `target="_blank"`; navegación a detalle al hacer clic.

- [ ] T026 [US2] [US3] Integrar pantalla principal del panel de administración en `src/pages/admin/AdminDashboardPage.tsx` y tests en `src/pages/admin/AdminDashboardPage.test.tsx`.
  - **Detalle**: Integrar `AdminLayout`, `AdminSummaryCards`, `AdminReportsFilter`, `AdminReportsTable` y `AdminPagination` en la vista de la ruta `/admin`.
  - **Tests**: Validar renderizado integral de la pantalla; actualización de la tabla al cambiar filtros o de página.

---

## Phase 6: Panel de Admin - Detalle, Evidencias, Estado y Sanciones

**Purpose**: Desarrollar la segunda parte del panel de administración: vista de detalle `/admin/reportes/:id`, galería de evidencias con Blobs autenticados y visor ampliado, cambio de estado (Revisado/Desestimado) y modales para aplicar sanción (BAN o RESTRICCION) y revocar sanción activa.

**Checkpoint**: `src/pages/admin/AdminReportDetailPage.test.tsx`, `AdminEvidenceGallery.test.tsx`, `ApplySanctionModal.test.tsx` y `ActiveSanctionCard.test.tsx` en verde. Las evidencias se cargan en paralelo con token y revocan sus Object URLs al salir; el cambio de estado y las sanciones se ejecutan con bloqueo de doble envío.

- [ ] T027 [US3] Implementar hook de carga segura de evidencias y galería con visor ampliado en `src/hooks/useAdminEvidence.ts` y `src/components/admin/AdminEvidenceGallery.tsx` con tests en `src/components/admin/AdminEvidenceGallery.test.tsx`.
  - **Detalle**:
    - Hook `useAdminEvidence`: descarga cada evidencia en paralelo mediante `adminService.getEvidenceBlob(reportId, evidence.id)`. Almacena las URLs en `activeUrlsRef = useRef<string[]>([])` y las revoca en el return del efecto de limpieza.
    - Componente `AdminEvidenceGallery`: cuadrícula de miniaturas con spinner individual por foto y reintento en caso de fallo. Al hacer clic en una foto, abre modal de visor ampliado (lightbox) con imagen completa, nombre original, tamaño, descarga directa y cierre por Escape.
  - **Tests**: Validar llamadas paralelas; visualización de miniaturas y errores individuales; apertura y cierre del lightbox; revocación de Object URLs al desmontar.

- [ ] T028 [P] [US3] Implementar botones de cambio de estado en `src/components/admin/AdminStatusActionButtons.tsx` y tests en `src/components/admin/AdminStatusActionButtons.test.tsx`.
  - **Detalle**: Si el reporte está `PENDIENTE`, renderizar botones "Marcar como revisado" y "Desestimar reporte". Al hacer clic, invocar `adminService.updateReportStatus` con feedback de carga y bloqueo de doble envío. Si el estado es `REVISADO` o `DESESTIMADO`, mostrar badge inmutable sin botones de cambio.
  - **Tests**: Validar despacho de `PATCH /status`; estados de loading; ausencia de botones para reportes ya revisados o desestimados.

- [ ] T029 [P] [US4] Implementar modal para aplicar sanción en `src/components/admin/ApplySanctionModal.tsx` y tests en `src/components/admin/ApplySanctionModal.test.tsx`.
  - **Detalle**:
    - Opciones: `BAN` (baneo permanente) o `RESTRICCION` (restricción temporal).
    - Campo de motivo obligatorio (mínimo 5 caracteres, máx. 500).
    - Si es `BAN`: checkbox de confirmación explícita obligatorio ("Confirmo que deseo suspender permanentemente la cuenta...").
    - Si es `RESTRICCION`: inputs numéricos para años (0-10), meses (0-11) y días (0-30), validando en cliente que al menos uno sea mayor a 0.
    - Parámetro `originReportId` asociado automáticamente si se pasa por props.
    - Bloqueo de doble envío (`isSubmitting`) y mapeo de errores en español.
  - **Tests**: Validar deshabilitación de envío si falta motivo o checkbox en BAN; validación de al menos un valor > 0 en RESTRICCION; despacho exitoso de `POST /sanctions`.

- [ ] T030 [P] [US4] Implementar tarjeta de sanción activa con revocación en `src/components/admin/ActiveSanctionCard.tsx` y tests en `src/components/admin/ActiveSanctionCard.test.tsx`.
  - **Detalle**: Renderizar estado de la sanción vigente (`activeSanction`): tipo (`BAN` permanente o `RESTRICCION` con fecha `endsAt` formateada). Botón accesible "Levantar sanción" que solicita confirmación y despacha `adminService.revokeSanction` con estado de carga.
  - **Tests**: Validar renderizado de baneo y restricción; confirmación y ejecución de revocación; actualización de interfaz tras revocar.

- [ ] T031 [US3] [US4] Integrar hook de detalle y pantalla `/admin/reportes/:id` en `src/hooks/useAdminReportDetail.ts` y `src/pages/admin/AdminReportDetailPage.tsx` con tests en `src/pages/admin/AdminReportDetailPage.test.tsx`.
  - **Detalle**:
    - Hook `useAdminReportDetail`: carga el reporte por ID (`adminService.getReport`), gestiona mutaciones de estado y actualización de sanción activa.
    - Página `AdminReportDetailPage`: envuelta en `AdminLayout`. Muestra miga de pan hacia `/admin`, cabecera con estado y fecha, datos del reportante y reportado (con link a su perfil público), causas, descripción completa, `AdminStatusActionButtons`, `ActiveSanctionCard` (o botón para abrir `ApplySanctionModal`), y `AdminEvidenceGallery`.
  - **Tests**: Validar carga completa del detalle; integración del cambio de estado; apertura del modal de sanción y reflejo de la sanción activa aplicada.

---

## Phase 7: Verificación Final y Calidad del Repositorio

**Purpose**: Ejecutar las suites globales de TypeScript, ESLint, pruebas unitarias y build de producción para certificar que el frontend compila limpiamente y todas las historias de usuario funcionan según la especificación.

**Checkpoint**: `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` en verde sin advertencias ni errores.

- [ ] T032 Validar suite integral de tipos, linter, tests y build conforme a `specs/35-reporte-usuarios/quickstart.md`.
  - **Detalle**:
    - Ejecutar `npm run typecheck` y verificar 0 errores en TypeScript estricto.
    - Ejecutar `npm run lint` y verificar 0 advertencias o errores de ESLint.
    - Ejecutar `npm test` verificando que toda la suite de pruebas unitarias colocalizadas pasa en verde.
    - Ejecutar `npm run build` certificando que el empaquetado de producción en `dist/` se genera exitosamente.
  - **Tests**: Verificación de toda la suite de pruebas del proyecto.

---

## Dependencies & Execution Order

```mermaid
flowchart TD
    subgraph Fase 1: Tipos y Servicios Base
        T001[T001 Tipos Reports]
        T002[T002 Tipos Admin]
        T003[T003 Extensión Auth]
        T004[T004 reportService]
        T005[T005 adminService]
        T001 --> T004
        T002 --> T005
        T003 --> T004
        T003 --> T005
    end

    subgraph Fase 2: Rol ADMIN en Sesión y Enrutamiento
        T006[T006 authService isUserSession]
        T007[T007 AuthContext ADMIN]
        T008[T008 ProtectedRoute ADMIN]
        T009[T009 App Routes & Layout]
        T010[T010 Header ADMIN]
        T011[T011 DashboardLayout]
        T012[T012 Profile Pages]
        T013[T013 LoginPage Redirection]
        T003 --> T006 --> T007 --> T008 --> T009
        T007 --> T010
        T008 --> T011
        T008 --> T012
        T007 --> T013
    end

    subgraph Fase 3: Sanciones en Login y Requests
        T014[T014 apiClient Interceptor]
        T015[T015 AuthContext Listener]
        T016[T016 authService Mapeo 403]
        T017[T017 LoginForm & LoginPage Alertas]
        T003 --> T014 --> T015
        T003 --> T016 --> T017
    end

    subgraph Fase 4: Reportar Usuario
        T018[T018 useReportUser]
        T019[T019 ReportUserModal]
        T020[T020 ReportUserButton]
        T021[T021 Integración Fichas Públicas]
        T004 --> T018 --> T019 --> T020 --> T021
    end

    subgraph Fase 5: Panel Admin - Lista y Métricas
        T022[T022 AdminLayout]
        T023[T023 AdminSummaryCards]
        T024[T024 AdminReportsFilter & Pagination]
        T025[T025 AdminReportsTable]
        T026[T026 AdminDashboardPage]
        T005 --> T022
        T005 --> T023
        T005 --> T024 --> T025 --> T026
        T022 --> T026
    end

    subgraph Fase 6: Panel Admin - Detalle y Sanciones
        T027[T027 AdminEvidenceGallery]
        T028[T028 Status Action Buttons]
        T029[T029 ApplySanctionModal]
        T030[T030 ActiveSanctionCard]
        T031[T031 AdminReportDetailPage]
        T005 --> T027
        T005 --> T028
        T005 --> T029
        T005 --> T030
        T027 --> T031
        T028 --> T031
        T029 --> T031
        T030 --> T031
    end

    subgraph Fase 7: Verificación Final
        T032[T032 Suite Completa & Build]
        T009 --> T032
        T017 --> T032
        T021 --> T032
        T026 --> T032
        T031 --> T032
    end
```

---

## User Story Mapping

| User Story | Prioridad | Tareas Asociadas |
|---|---|---|
| **US1 - Reportar Usuario desde Perfiles Públicos** | P1 | T001, T004, T018, T019, T020, T021 |
| **US2 - Acceso al Panel de Administración y Métricas** | P1 | T002, T005, T008, T009, T013, T022, T023, T026 |
| **US3 - Listado y Detalle de Reportes con Evidencias** | P1 | T002, T005, T024, T025, T027, T028, T031 |
| **US4 - Aplicación y Revocación de Sanciones** | P2 | T002, T005, T029, T030, T031 |
| **US5 - Manejo de Cuentas Sancionadas en Login y Peticiones** | P2 | T003, T014, T015, T016, T017 |
| **US6 - Blindaje e Integración del Rol ADMIN** | P3 | T003, T006, T007, T008, T009, T010, T011, T012, T013 |
| **Cross-Cutting - Verificación Global** | N/A | T032 |

---

## Parallel Opportunities

- **Fase 1**: `T001` y `T002` pueden ejecutarse en paralelo (archivos independientes).
- **Fase 2**: `T011` y `T012` pueden ejecutarse en paralelo (tocan componentes visuales distintos).
- **Fase 4**: `T018` (hook) puede desarrollarse y testearse en paralelo con la estructura de `T019` (modal).
- **Fase 5**: `T022`, `T023` y `T024` pueden implementarse en paralelo por tocar piezas atómicas desacopladas.
- **Fase 6**: `T028`, `T029` y `T030` pueden desarrollarse en paralelo antes de la integración final en `T031`.

---

## Estrategia de Commits Atómicos

1. **Fase 1**:
   - **Mensaje**: `feat(reports): define report and admin types and base service clients`
   - **Archivos esperados**: `src/types/reports.ts`, `src/types/reports.test.ts`, `src/types/admin.ts`, `src/types/admin.test.ts`, `src/types/auth.ts`, `src/types/authRole.test.ts`, `src/services/reportService.ts`, `src/services/reportService.test.ts`, `src/services/adminService.ts`, `src/services/adminService.test.ts`.
2. **Fase 2**:
   - **Mensaje**: `feat(auth): support ADMIN role across session, guards, routes and layouts`
   - **Archivos esperados**: `src/services/authService.ts`, `src/context/AuthContext.tsx`, `src/components/routing/ProtectedRoute.tsx`, `src/App.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/DashboardLayout.tsx`, `src/pages/MyProfilePage.tsx`, `src/pages/EditProfilePage.tsx`, `src/pages/LoginPage.tsx`, y sus tests colocalizados.
3. **Fase 3**:
   - **Mensaje**: `feat(auth): handle sanctioned account 403 errors in api client and login flows`
   - **Archivos esperados**: `src/services/apiClient.ts`, `src/services/apiClient.test.ts`, `src/context/AuthContext.tsx`, `src/services/authService.ts`, `src/components/auth/LoginForm.tsx`, `src/components/auth/LoginForm.test.tsx`, `src/pages/LoginPage.tsx`.
4. **Fase 4**:
   - **Mensaje**: `feat(reports): add report user button, modal, form validation and profile integration`
   - **Archivos esperados**: `src/hooks/useReportUser.ts`, `src/hooks/useReportUser.test.ts`, `src/components/reports/ReportUserButton.tsx`, `src/components/reports/ReportUserButton.test.tsx`, `src/components/reports/ReportUserModal.tsx`, `src/components/reports/ReportUserModal.test.tsx`, `src/pages/ClientProfilePage.tsx`, `src/pages/ProfessionalProfilePage.tsx` y tests asociados.
5. **Fase 5**:
   - **Mensaje**: `feat(admin): implement dark slate admin layout, dashboard metrics and paginated reports table`
   - **Archivos esperados**: `src/components/admin/AdminLayout.tsx`, `src/hooks/useAdminSummary.ts`, `src/components/admin/AdminSummaryCards.tsx`, `src/hooks/useAdminReports.ts`, `src/components/admin/AdminReportsFilter.tsx`, `src/components/admin/AdminPagination.tsx`, `src/components/admin/AdminReportsTable.tsx`, `src/pages/admin/AdminDashboardPage.tsx` y tests colocalizados.
6. **Fase 6**:
   - **Mensaje**: `feat(admin): implement report detail, secure evidence gallery and sanction management`
   - **Archivos esperados**: `src/hooks/useAdminEvidence.ts`, `src/components/admin/AdminEvidenceGallery.tsx`, `src/components/admin/AdminStatusActionButtons.tsx`, `src/components/admin/ApplySanctionModal.tsx`, `src/components/admin/ActiveSanctionCard.tsx`, `src/hooks/useAdminReportDetail.ts`, `src/pages/admin/AdminReportDetailPage.tsx` y tests colocalizados.
7. **Fase 7**:
   - **Mensaje**: `chore(reports): verify full test suite, typechecking, linting and build`
   - **Archivos esperados**: Ajustes finales de tipado y tests de integración.

---

## Notas Obligatorias

1. **Semáforo `isHandlingSanction` en `apiClient.ts`**:
   - DEBE reiniciarse (`resetSanctionHandling()`) cuando se establece una sesión nueva (`login`, `loginWithGoogle`, `establishSession` o `selectRole`) o al terminar de procesar el evento.
   - Esto garantiza que si una cuenta es sancionada, el usuario deslogueado inicia sesión con otra cuenta (o la misma tras levantarse la sanción) y vuelve a recibir un 403 de sanción en la misma pestaña del navegador sin recargar, el interceptor vuelva a actuar y cierre la sesión inmediatamente.
   - La suite `apiClient.test.ts` y `AuthContext.test.tsx` debe incluir una prueba explícita para este ciclo: sanción inicial -> logout -> nuevo login -> nueva sanción que vuelve a cortar la sesión.
2. **Restricción de URLs del interceptor**:
   - El interceptor de respuesta actúa ÚNICAMENTE ante HTTP 403 con `code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_RESTRICTED'`.
   - Ignora explícitamente las rutas `/api/v1/login` y `/api/v1/login/google` para que el formulario de login procese y renderice sus propios mensajes de error.
3. **Detección de perfil propio agnóstica de rol**:
   - El botón "Reportar usuario" se oculta para usuarios no autenticados, para usuarios con rol `ADMIN`, y en el perfil propio.
   - El perfil propio se detecta comparando `user.id` con el `clientId` de la ruta y `user.professionalId` con el UUID de la ruta, SIN importar cuál es el rol activo de la sesión (`CLIENT` o `PROFESSIONAL`), cubriendo cuentas con rol dual.
4. **Construcción exacta de `FormData` para reportes**:
   - El payload multipart debe incluir exactamente las claves del contrato del backend: `reportedClientId` (Long) o `reportedProfessionalId` (UUID), `reasons` (entradas repetidas), `description` (opcional salvo si se elige `OTRO`, máx. 1000 caracteres) y `files` (hasta 5 imágenes de máx. 5 MB c/u).
5. **Gestión de URLs de objeto y memoria**:
   - Todas las URLs creadas mediante `URL.createObjectURL` (vistas previas de imágenes en el modal de reporte y evidencias fotográficas en el panel de administración) DEBEN ser revocadas sistemáticamente (`URL.revokeObjectURL`) al quitar la imagen, cerrar el visor o desmontar los componentes.
6. **Aislamiento del Administrador (`ADMIN`)**:
   - Un usuario con rol `ADMIN` nunca ve el selector de rol (`RoleSelectorModal`) y jamás consulta los endpoints de perfil de cliente (`/api/v1/clients/me`) ni de profesional (`/api/v1/professionals/me`).
7. **Sin reenvío de correo ante sanción**:
   - Los errores 403 por sanción (`ACCOUNT_BANNED`, `ACCOUNT_RESTRICTED`) suprimen de manera absoluta cualquier botón o enlace para reenviar correos de verificación.
