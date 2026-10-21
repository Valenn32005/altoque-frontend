# Tasks: Edición del Perfil de Usuario (US 29)

**Feature**: `29-editar-perfil-usuario`  
**Branch**: `feature/us-29-editar-perfil-usuario`  
**Input**: `specs/29-editar-perfil-usuario/spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md` y `contracts/ui-contracts.md`  
**Target Output**: Vistas autenticadas de consulta y edición de perfil propio (`/mi-perfil`, `/mi-perfil/editar`), soporte de rol de usuario en sesión, menú en Header, guardias de ruta, registro, gestión y visualización de credenciales y comprobantes documentales, y enlace al portfolio profesional.

**Reglas de ejecución**:
- Cada tarea es atómica y deja `npm run typecheck` y `npm test` en verde, y sin errores de lint en los archivos modificados.
- Cada tarea incluye sus tests colocalizados.
- No se agrega ninguna dependencia a `package.json`.
- No se modifican `spec.md`, `plan.md`, `contracts/backend-profile-api.yaml`, la constitución ni `.specify/`.
- Se utilizan rutas relativas consistentes con el código existente.
- El marcador `[P]` se aplica únicamente a tareas en archivos distintos que no posean dependencias directas entre sí.

---

## Phase 1: Tipos y rol opcional en la sesión

**Purpose**: Extender los contratos de tipos de autenticación, perfil de cliente, perfil profesional y credenciales, permitiendo `role?: UserRole` en la sesión activa sin invalidar sesiones legadas.

**Checkpoint**: `npm run typecheck` compila exitosamente; `isUserSession` admite sesiones con o sin `role`, y `ClientProfile` incorpora `phone?: string | null`.

- [X] T001 [P] Actualizar tipos de sesión y login en `src/types/auth.ts` y crear `src/types/authRole.test.ts`.
  - **Detalle**: Definir `UserRole = 'CLIENT' | 'PROFESSIONAL'`. Agregar `role?: UserRole` en `UserSession` y `LoginResponse`. Validar en `src/types/authRole.test.ts` la compatibilidad de tipos con y sin rol. Sin `any`.

- [X] T002 Adaptar `isUserSession` y `toUserSession` en `src/services/authService.ts` y actualizar `src/services/authService.test.ts`.
  - **Detalle**: En `isUserSession`, verificar que acepte sesiones sin rol o con rol válido (`typeof value.role === 'undefined' || value.role === 'CLIENT' || value.role === 'PROFESSIONAL'`). En `toUserSession`, asignar `role: response.role`. Las sesiones en `localStorage` sin rol siguen siendo válidas para el inicio general de la app.
  - **Tests**: Verificar hidratación de sesión con rol `CLIENT`, con rol `PROFESSIONAL`, sin rol (sesión legada aceptada), y rechazo si `role` tiene un valor inválido (ej. `"ADMIN"` o número).

- [X] T003 [P] Reutilizar `ClientProfile` con `phone` opcional y definir `UpdateClientProfileRequest` en `src/types/clientProfile.ts` y crear `src/types/clientProfileTypes.test.ts`.
  - **Detalle**: Extender `ClientProfile` con `phone?: string | null` (nullable/opcional). Definir `UpdateClientProfileRequest` con campos en snake_case: `full_name?: string | null` (máx. 255), `phone?: string | null` (máx. 30), `profile_photo_url?: string | null` (máx. 512), `location_zone?: string | null` (máx. 150).
  - **Tests**: Validar compatibilidad de interfaces y asignaciones parciales en `src/types/clientProfileTypes.test.ts`.

- [X] T004 [P] Definir tipos de perfil profesional propio y credenciales en `src/types/professional.ts` y crear `src/types/professionalTypes.test.ts`.
  - **Detalle**: Definir `ProfessionalProfileOwnResponse` con `phone?: string | null` (opcional/ausente) y `active: boolean`. Definir `UpdateProfessionalProfileRequest` con campos en snake_case: `full_name?: string | null` (máx. 150), `phone?: string | null` (máx. 30), `profile_image_url?: string | null` (máx. 500), `active?: boolean | null`, `specialty_ids?: readonly string[] | null`. Definir `CreateCredentialRequest` en camelCase (`type`, `title`, `issuer?`, `licenseNumber?`) y `CredentialResponseDTO` (`id`, `type`, `title`, `issuer`, `licenseNumber`, `status`, `documentUrl`).
  - **Tests**: Validar en `src/types/professionalTypes.test.ts` la correcta estructura y campos de requests y responses.

---

## Phase 2: Validaciones y mensajes de error

**Purpose**: Implementar las funciones puras de validación de formularios y archivos documentales en el cliente, y el mapeo centralizado de errores HTTP.

**Checkpoint**: Tests unitarios de validación y mensajes de error cubren el 100% de los límites del contrato y códigos HTTP (400, 401, 403, 404, 413, 415).

- [X] T005 [P] Implementar `src/utils/profileValidation.ts` y sus pruebas en `src/utils/profileValidation.test.ts`.
  - **Detalle**: Validar en cliente: `full_name` obligatorio (no vacío ni espacios en blanco, máx. 255 para cliente, máx. 150 para profesional); `phone` opcional (máx. 30); `profile_photo_url`/`profile_image_url` opcional (máx. 512/500, formato URL válido); `location_zone` opcional (máx. 150); credencial `type` obligatorio, `title` obligatorio (máx. 150), `issuer` opcional (máx. 150), `licenseNumber` opcional (máx. 100); archivo documental de hasta 5 MB (`MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024` importado de `portfolioValidation.ts`), extensiones `pdf`, `jpg`, `jpeg`, `png`, tipos MIME `application/pdf`, `image/jpeg`, `image/png` y rechazo de archivo vacío.
  - **Tests**: Casos válidos, nombres con puros espacios, longitudes excedidas, archivos > 5 MB, formatos no admitidos (`.zip`, `.txt`), y archivos vacíos.

- [X] T006 [P] Implementar `src/utils/profileErrorMessages.ts` y sus pruebas en `src/utils/profileErrorMessages.test.ts`.
  - **Detalle**: Centralizar el mapeo de errores del backend: 400 (extraer `response.data.message` o fallback de validación), 401 ("Tu sesión ha expirado. Por favor, iniciá sesión nuevamente."), 403 ("No tenés permiso para ver esta página o gestionar este recurso."), 404 para visor ("El documento no está disponible") y para perfil ("Perfil no encontrado."), 413 ("El archivo supera el tamaño máximo permitido de 5 MB."), 415 ("Formato no permitido. Solo se aceptan archivos PDF, JPG, JPEG o PNG."), y errores de red o 5xx ("No fue posible conectar con el servidor. Revisá tu conexión a internet.").
  - **Tests**: Comprobar cada código HTTP con y sin mensaje en el cuerpo de la respuesta, y fallos de red sin respuesta del servidor.

---

## Phase 3: Servicios reales

**Purpose**: Extender los clientes de red existentes (`clientProfile.ts` y `professionalService.ts`) sobre `apiClient`, implementando soporte para PATCH, multipart con timeout de 60s y descarga como Blob.

**Checkpoint**: `clientProfileService` y `professionalService` ejecutan peticiones autenticadas y mapean errores a `ClientProfileApiError` y `ProfessionalApiError`.

- [X] T007 Extender `src/services/clientProfile.ts` y actualizar `src/services/clientProfile.test.ts`.
  - **Detalle**: Agregar a `clientProfileService`: `getMyProfile(): Promise<ClientProfile>` (`GET /api/v1/clients/me/profile`) y `updateMyProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile>` (`PATCH /api/v1/clients/me/profile`). Reutilizar manejo de errores existente mapeando a `ClientProfileApiError`.
  - **Tests**: Verificar URLs, verbos HTTP (GET y PATCH), envío de payload en snake_case, recepción de DTO en camelCase, y captura de errores 400, 401, 403, 500 y fallo de red.

- [X] T008 Extender `src/services/professionalService.ts` y actualizar `src/services/professionalService.test.ts`.
  - **Detalle**: Definir `IProfessionalService` ampliada y exportar `professionalServiceReal`. Agregar:
    - `getMyProfile(): Promise<ProfessionalProfileOwnResponse>` (`GET /api/v1/professionals/me/profile`).
    - `updateMyProfile(payload: UpdateProfessionalProfileRequest): Promise<ProfessionalProfileOwnResponse>` (`PATCH /api/v1/professionals/me/profile`).
    - `createCredential(payload: CreateCredentialRequest): Promise<CredentialResponseDTO>` (`POST /api/v1/professionals/me/credentials`).
    - `uploadCredentialDocument(credentialId: string, file: File): Promise<CredentialResponseDTO>` (`POST /api/v1/professionals/me/credentials/${id}/document` con `FormData`, `headers: { 'Content-Type': 'multipart/form-data' }` y `timeout: 60000`).
    - `getCredentialDocument(publicId: string, credentialId: string): Promise<Blob>` (`GET /api/v1/professionals/${publicId}/credentials/${credentialId}/document` con `responseType: 'blob'`).
  - **Tests**: Verificar endpoints, verbos HTTP, envío de `FormData` con timeout de 60 s en subida documental, recepción de Blob binario en descarga, y mapeo de errores 400, 401, 403, 404, 413, 415 y red.

---

## Phase 4: Mocks y selección por entorno

**Purpose**: Implementar los servicios mock en memoria para cliente y profesional con selección vía `VITE_ENABLE_MOCK_API`, garantizando compatibilidad con la ficha pública de US 31 y verificando stubs en `test/setup.ts`.

**Checkpoint**: `clientProfile.mock.ts` y `professionalService.mock.ts` operan en memoria sin backend; `professionalService.mock.ts` cubre `getProfessionalProfile(id)` para US 31.

- [X] T009 [P] Implementar `src/services/clientProfile.mock.ts` y crear `src/services/clientProfile.mock.test.ts`.
  - **Detalle**: Implementar `getMyProfile` y `updateMyProfile` en memoria. Estado inicial con cliente de prueba (`clientId: 101`, `fullName: 'Juan Pérez (Cliente)'`, `phone: '+541198765432'`, `avatarUrl: null`, `approximateZone: 'Palermo, CABA'`). En `updateMyProfile`, aplicar semántica PATCH: `null` conserva, `""` limpia el campo, y texto actualiza. Exponer `reset()` para tests.
  - **Tests**: Consulta de perfil propio, actualización parcial, borrado con cadena vacía, y restauración con `reset()`.

- [X] T010 [P] Implementar `src/services/professionalService.mock.ts` y crear `src/services/professionalService.mock.test.ts`.
  - **Detalle**: Implementar `IProfessionalService` en memoria. Cubrir `getMyProfile`, `updateMyProfile`, `createCredential`, `uploadCredentialDocument`, `getCredentialDocument` y `getProfessionalProfile(id)` (cubriendo la ficha pública de US 31 con datos mock coherentes). Emular subida documental asociando el Blob y retorno de Blob en descarga; emular 404 si la credencial no tiene documento. Exponer `reset()` para tests.
  - **Tests**: Consulta de perfil propio, actualización técnica (conmutar `active`, actualizar `specialty_ids`), creación de credencial en PENDING, subida y descarga de documento como Blob, consulta pública `getProfessionalProfile(id)`, y `reset()`.

- [X] T011 Configurar la selección real/mock mediante `VITE_ENABLE_MOCK_API` en `src/services/clientProfile.ts` y `src/services/professionalService.ts`, y verificar `src/test/setup.ts`.
  - **Detalle**: Exportar `clientProfileService` y `professionalService` condicionados a `import.meta.env.VITE_ENABLE_MOCK_API === 'true'` (utilizando el mock correspondiente si es true, o la implementación real si es false). Mantener exportadas las instancias reales para pruebas unitarias. Comprobar que `src/test/setup.ts` cuenta con los stubs de `URL.createObjectURL` y `URL.revokeObjectURL` sin duplicar.
  - **Tests**: Usar `vi.stubEnv` para verificar la selección dinámica del servicio en ambos casos (`true` y `false`).

---

## Phase 5: AuthContext, sesión en registro, ProtectedRoute y menú del Header

**Purpose**: Gestionar rol en la persistencia del usuario pendiente de activación, extender el contexto de autenticación con `updateSessionUser` y paso explícito de rol en registros, implementar la guardia de rutas y agregar el menú desplegable en el Header.

**Checkpoint**: Flujos de registro guardan y transmiten el rol; activación de cuenta deriva el rol a `establishSession` (o tolera sesiones legadas sin rol); `Header` despliega el menú interactivo; `ProtectedRoute` redirige o muestra aviso amigable de re-login ante `role === undefined`.

- [X] T012 [P] Extender `src/services/pendingRegistration.ts` para soportar rol opcional y crear `src/services/pendingRegistration.test.ts`.
  - **Detalle**: Agregar `role?: UserRole` a la interfaz `PendingRegistrationUser`. Adaptar `savePendingRegistrationUser` y `consumePendingRegistrationUser` para serializar y deserializar el rol, tolerando pendientes legados guardados sin `role` (devuelven `role: undefined`).
  - **Tests**: Guardar y consumir usuario pendiente con rol `CLIENT`, con rol `PROFESSIONAL`, y consumir registro legado sin rol (compatibilidad retroactiva).

- [X] T013 Actualizar `src/context/AuthContext.tsx`, los flujos de registro y la activación de cuenta con sus pruebas colocalizadas.
  - **Detalle**: Incorporar `updateSessionUser(updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>)` al contrato `AuthContextType` e implementación. Extender `EstablishSessionInput` con `role?: UserRole`. Actualizar `ClientRegistrationFlow.tsx` para pasar `role: 'CLIENT'` tanto en `savePendingRegistrationUser` como al llamar a `establishSession`. Actualizar `ProfessionalRegistrationFlow.tsx` para pasar `role: 'PROFESSIONAL'` en ambos puntos. Actualizar `VerifyAccountPage.tsx` para propagar `role: pending.role` a `establishSession` (si el pendiente no tiene rol por haberse guardado antes de este cambio, la sesión se crea tolerando `role === undefined`, quedando cubierta por el aviso de re-login de las vistas de perfil). Actualizar los tests colocalizados `src/context/AuthContext.test.tsx`, `src/pages/VerifyAccountPage.test.tsx` y los tests de registro asociados.
  - **Tests**: `updateSessionUser` actualiza reactivamente el usuario y lo persiste en `localStorage`; `establishSession` propaga el rol correctamente; `VerifyAccountPage` transfiere el rol desde el usuario pendiente; sesiones legadas sin rol se establecen correctamente con `role === undefined`.

- [X] T014 [P] Implementar `src/components/routing/ProtectedRoute.tsx` y crear `src/components/routing/ProtectedRoute.test.tsx`.
  - **Detalle**: Componente que valida `isAuthenticated` y `user.role`. Si no está autenticado, redirige a `/login` con `replace: true` (FR-024). Si está autenticado pero `user.role` es `undefined`, renderiza la pantalla informativa con mensaje *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"* y botón para cerrar sesión e ir a `/login`. Si el rol no está en `allowedRoles`, renderiza *"No tenés permiso para ver esta página"*. Si cumple los requisitos, renderiza `children` u `<Outlet />`.
  - **Tests**: Redirección a `/login` sin sesión, pantalla de re-login ante `role === undefined`, pantalla de permiso denegado ante rol no autorizado, y renderizado exitoso ante rol admitido.

- [X] T015 [P] Modificar `src/components/layout/Header.tsx` para incorporar el menú de usuario y actualizar `src/components/layout/Header.test.tsx`.
  - **Detalle**: Con sesión activa, hacer que el botón con avatar y nombre despliegue un menú flotante accesible (`role="menu"`) con las opciones "Mi perfil" (enlace a `/mi-perfil`), "Editar perfil" (enlace a `/mi-perfil/editar`) y "Cerrar sesión" (invoca `logout()`) (FR-023). Cerrar el menú automáticamente al hacer clic fuera o presionar la tecla Escape.
  - **Tests**: Apertura del menú, navegación hacia `/mi-perfil` y `/mi-perfil/editar`, cierre con Escape o clic exterior, e invocación de "Cerrar sesión".

---

## Phase 6: Hooks de perfil y credenciales

**Purpose**: Encapsular el estado asíncrono, ciclo de vida, mutaciones y manejo de sesión expirada (401 llamando a `logout()`) en hooks desacoplados de la UI.

**Checkpoint**: `useMyClientProfile`, `useMyProfessionalProfile` y `useCredentialDocument` manejan carga, guardado, errores y logout ante 401.

- [X] T016 [P] Implementar `src/hooks/useMyClientProfile.ts` y sus pruebas en `src/hooks/useMyClientProfile.test.ts`.
  - **Detalle**: Exponer `profile`, `isFetching`, `isSubmitting`, `errorMessage`, `successMessage`, `updateProfile(data)`, `refetch()` y `clearMessages()`. Obtener perfil al montar. Ante error 401, llamar a `logout()` de `AuthContext` y fijar mensaje de sesión expirada. Sincronizar nombre y avatar con `updateSessionUser`.
  - **Tests**: Carga exitosa, guardado exitoso con sincronización en AuthContext, error 400 con mensaje del servidor, error 401 con invocación a `logout()`, y resiliencia ante desmontaje.

- [X] T017 [P] Implementar `src/hooks/useMyProfessionalProfile.ts` y sus pruebas en `src/hooks/useMyProfessionalProfile.test.ts`.
  - **Detalle**: Exponer `profile`, `isFetching`, `isSubmitting`, `errorMessage`, `successMessage`, `updateProfile(data)`, `addCredential(data)`, `uploadDocument(credentialId, file)`, `removeSpecialty(specialtyId)`, `refetch()` y `clearMessages()`. Manejar tolerancia a `phone` ausente asignando `null`. Ante 401, llamar a `logout()`. En `removeSpecialty`, enviar `specialty_ids` filtrados verificando que conserve al menos una. Sincronizar nombre e imagen con `updateSessionUser`.
  - **Tests**: Carga inicial con `phone` ausente o presente, actualización de disponibilidad (`active`), agregado de credencial, subida documental, eliminación de especialidad con lista no vacía, bloqueo ante última especialidad, y 401 con `logout()`.

- [X] T018 [P] Implementar `src/hooks/useCredentialDocument.ts` y sus pruebas en `src/hooks/useCredentialDocument.test.ts`.
  - **Detalle**: Exponer `isLoading`, `blobUrl`, `errorMessage`, `fetchDocument(publicId, credentialId)` y `closeDocument()`. Descargar el Blob mediante `getCredentialDocument`, generar URL con `URL.createObjectURL(blob)` y revocarla con `URL.revokeObjectURL` al cerrar o desmontar. Mapear error 404 a *"El documento no está disponible"*; ante 401, llamar a `logout()`.
  - **Tests**: Descarga exitosa con creación de Blob URL, revocación al cerrar o desmontar, captura de 404 con mensaje amigable, y 401 con `logout()`.

---

## Phase 7: Perfil propio y edición del cliente (US 1)

**Purpose**: Construir la ficha de visualización del perfil propio del cliente y el formulario de edición de datos personales con validaciones.

**Checkpoint**: El cliente puede consultar sus datos y modificarlos (nombre obligatorio, teléfono, ubicación, foto URL); los campos vacíos limpian datos y el email se exhibe en solo lectura.

- [X] T019 [P] [US1] Implementar `src/components/profile/ClientProfileCard.tsx` y su prueba en `src/components/profile/ClientProfileCard.test.tsx`.
  - **Detalle**: Renderizar cabecera con avatar, nombre, teléfono (o "Sin completar"), ubicación (o "Sin completar"), fecha de miembro, resumen de calificaciones, métricas de actividad (solicitudes y contrataciones) y lista de reseñas. Incluir botón "Editar perfil" que navega a `/mi-perfil/editar`. Basado estrictamente en `AlToque_flujo_completo_v2.html`.
  - **Tests**: Renderizado completo de datos, visualización de "Sin completar" cuando faltan teléfono o zona, estado sin reseñas y navegación a edición.

- [X] T020 [US1] Implementar `src/components/profile/edit/ClientProfileEditForm.tsx` y su prueba en `src/components/profile/edit/ClientProfileEditForm.test.tsx`.
  - **Detalle**: Formulario de edición: avatar con preview por URL, campo `full_name` obligatorio con asterisco (validación en cliente contra vacío o puros espacios, máx. 255), campo `email` en solo lectura con nota aclaratoria tomada de `UserSession.email` (FR-010), campos opcionales `phone` (máx. 30), `location_zone` (máx. 150) y `profile_photo_url` (máx. 512). Si el usuario vacía un campo opcional, enviar `""`. Botón "Guardar cambios" con estado guardando deshabilitado con spinner/texto de progreso (FR-025), banner de error accesible y mensaje de éxito "Cambios guardados." (FR-001, FR-003, FR-008, FR-009).
  - **Tests**: Guardado exitoso, validación que bloquea `full_name` vacío con mensaje "El nombre no puede quedar vacío.", envío de cadena vacía al limpiar campos opcionales, email deshabilitado, y botón deshabilitado durante submit.

---

## Phase 8: Edición del profesional: datos, disponibilidad y especialidades (US 2)

**Purpose**: Construir la ficha de perfil propio del profesional, el diálogo accesible para quitar especialidades y el formulario de edición técnica y disponibilidad operativa.

**Checkpoint**: El profesional puede editar datos, conmutar disponibilidad (`active`), y quitar especialidades con confirmación obligatoria asegurando que quede al menos una.

- [X] T021 [P] [US2] Implementar `src/components/profile/ProfessionalProfileCard.tsx` y su prueba en `src/components/profile/ProfessionalProfileCard.test.tsx`.
  - **Detalle**: Renderizar datos del profesional autenticado: avatar, nombre, badges de oficios y especialidades, indicador visible de disponibilidad operativa ("Disponible para recibir solicitudes" o "No disponible"), teléfono (o "Sin completar" si falta o es null), bloque de credenciales con leyenda legal, acceso al portfolio y reseñas. Botón "Editar perfil" hacia `/mi-perfil/editar`.
  - **Tests**: Renderizado con `active: true` y `active: false`, renderizado tolerando `phone` ausente como "Sin completar", lista de especialidades y botón a edición.

- [X] T022 [P] [US2] Implementar `src/components/profile/edit/SpecialtyDeleteDialog.tsx` y su prueba en `src/components/profile/edit/SpecialtyDeleteDialog.test.tsx`.
  - **Detalle**: Modal accesible (`role="dialog"`, `aria-modal="true"`) que solicita confirmación explícita para quitar una especialidad técnica: *"¿Estás seguro de quitar la especialidad [nombre]? Al no contar con catálogo público de especialidades, no podrás volver a agregarla desde la plataforma."* Botones "Cancelar" (foco inicial) y "Quitar especialidad" (destructivo).
  - **Tests**: Renderizado del nombre de la especialidad, confirmación, cancelación y cierre con Escape.

- [X] T023 [US2] Implementar `src/components/profile/edit/ProfessionalProfileEditForm.tsx` y su prueba en `src/components/profile/edit/ProfessionalProfileEditForm.test.tsx`.
  - **Detalle**: Formulario de edición técnica: `full_name` obligatorio (máx. 150), `email` en solo lectura de `UserSession.email`, `phone` opcional (máx. 30), `profile_image_url` opcional (máx. 500), control interactivo de disponibilidad (`active: boolean`). Sección de especialidades: lista de especialidades actuales con botón "Quitar" que abre `SpecialtyDeleteDialog`; si solo queda 1 especialidad, deshabilitar el botón de quitar con aviso. Sección de Portfolio con botón "Mi Portfolio (X de 5 fotos)" que enlaza a `/mi-portfolio`. Botón de guardado con bloqueo contra doble submit (FR-005, FR-006, FR-008, FR-017, FR-021, FR-025).
  - **Tests**: Guardado de datos y disponibilidad, bloqueo de `full_name` vacío, eliminación de especialidad confirmada, botón deshabilitado cuando queda 1 sola especialidad, tolerancia a `phone` ausente, y enlace a `/mi-portfolio`.

---

## Phase 9: Credenciales y documentos (US 3)

**Purpose**: Implementar el registro de credenciales técnicas, gestión documental en edición con lista de credenciales propias, visor modal accesible y adaptación de `CredentialsCard` y `ProfessionalProfilePage` para clientes autenticados (regresión US 31 protegida).

**Checkpoint**: Credenciales se crean en PENDING; lista de credenciales en edición expone acciones de subir/reemplazar y ver comprobante; documentos se descargan como Blob con manejo de 404; `CredentialsCard` muestra "Ver documento" a clientes autenticados sin alterar tests de US 31.

- [X] T024 [P] [US3] Implementar `src/components/profile/edit/CredentialFormModal.tsx` y su prueba en `src/components/profile/edit/CredentialFormModal.test.tsx`.
  - **Detalle**: Modal accesible para registrar credencial autodeclarada: selector de tipo (`OFFICIAL_LICENSE`, `SWORN_STATEMENT`, `TECHNICAL_CERTIFICATION`), campo `title` obligatorio (máx. 150), `issuer` opcional (máx. 150) y `licenseNumber` opcional (máx. 100). Envía en camelCase a `addCredential`. Leyenda legal visible obligatoria: *"AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos"*.
  - **Tests**: Validación de título obligatorio, envío de payload camelCase, cierre y reseteo del formulario.

- [X] T025 [P] [US3] Implementar `src/components/profile/edit/DocumentUploadModal.tsx` y su prueba en `src/components/profile/edit/DocumentUploadModal.test.tsx`.
  - **Detalle**: Modal accesible para subir comprobante documental a una credencial: input file con `accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"`. Validación inmediata con `validateProfileDocument`: archivo no vacío, tipos permitidos y tamaño `<= 5 MB`. Indicador de carga durante la subida multipart (timeout 60s), botón deshabilitado mientras sube para prevenir doble envío, y mensaje de éxito tras confirmación (FR-012, FR-013, FR-025).
  - **Tests**: Validación de archivos > 5 MB, formatos no admitidos, archivo vacío, subida exitosa y bloqueo de botón durante carga.

- [X] T026 [P] [US3] Implementar `src/components/profile/DocumentViewerModal.tsx` y su prueba en `src/components/profile/DocumentViewerModal.test.tsx`.
  - **Detalle**: Modal accesible (`role="dialog"`, `aria-modal="true"`) para visualizar el documento descargado: si es PDF, renderiza `<iframe src={blobUrl} title="Documento respaldatorio" />` con botón de descarga accesible; si es imagen JPG/PNG, renderiza `<img src={blobUrl} alt="Comprobante de credencial" />`. Estado de carga, manejo de error 404 mostrando *"El documento no está disponible"*, y llamada a `onClose` que revoca la URL de objeto (FR-014, FR-026).
  - **Tests**: Visualización de PDF en iframe, visualización de imagen, estado de carga, renderizado de mensaje ante error 404, y revocación de URL al cerrar.

- [X] T027 [P] [US3] Implementar `src/components/profile/edit/CredentialsEditList.tsx` y su prueba en `src/components/profile/edit/CredentialsEditList.test.tsx`.
  - **Detalle**: Renderizar la lista de credenciales autodeclaradas del profesional en la vista de edición (FR-022, FR-026): mostrar título, emisor y número de matrícula/licencia; botón "Subir o reemplazar documento" (asociado a la credencial específica); botón "Ver documento" por credencial (activo si cuenta con comprobante disponible); y botón para abrir el modal de registro de credencial nueva (`CredentialFormModal`). Incluir leyenda legal visible y accesible: *"AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos"*. Nunca exhibir "Verificada" (FR-015, FR-016).
  - **Tests**: Renderizado de credenciales con datos completos o parciales (sin emisor ni número), renderizado de botones de subida/reemplazo y visualización de documento, apertura de modal para nueva credencial, y presencia obligatoria de la leyenda legal sin mostrar menciones de "Verificada".

- [X] T028 [P] [US3] Modificar `src/components/profile/CredentialsCard.tsx` y actualizar `src/components/profile/CredentialsCard.test.tsx`.
  - **Detalle**: Agregar props opcionales `professionalPublicId?: string` y `onViewDocument?: (credentialId: string) => void`. Si se proveen y existen credenciales, renderizar el botón interactivo "Ver documento" junto a cada credencial (FR-026). Conservar idéntica la estructura de badges y el texto legal exacto (*"AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos"*). Nunca mostrar "Verificada" (FR-015, FR-016).
  - **Tests**: Verificar que los tests existentes de US 31 pasen intactos; agregar nuevos tests comprobando renderizado del botón "Ver documento" y llamada al callback `onViewDocument(id)` al hacer clic.

- [X] T029 [US3] Modificar `src/pages/ProfessionalProfilePage.tsx` y actualizar `src/pages/ProfessionalProfilePage.test.tsx`.
  - **Detalle**: En la página pública del profesional (US 31), integrar el hook `useCredentialDocument` y el componente `DocumentViewerModal`. Inspeccionar `useAuth()`: pasar `professionalPublicId={profile.id}` y `onViewDocument` a `CredentialsCard` **únicamente cuando el usuario autenticado tiene `role === 'CLIENT'`**. Si el visitante es anónimo o un profesional, no pasar esas props para no renderizar la acción.
  - **Tests**: Ficha pública vista por cliente autenticado muestra botón "Ver documento" y abre visor modal; ficha vista por visitante anónimo u otro profesional no muestra el botón.

---

## Phase 10: Rutas, enlace a /mi-portfolio y estados de UI (US 4 y US 5)

**Purpose**: Implementar las páginas `/mi-perfil` y `/mi-perfil/editar`, ensamblar los formularios y la lista de credenciales, registrar las rutas en `src/App.tsx` bajo `ProtectedRoute`, y conectar la navegación con Header y Portfolio.

**Checkpoint**: La navegación completa entre Header, Mi perfil, Editar perfil y Mi Portfolio opera fluidamente con guardias y control de sesión.

- [ ] T030 [P] [US4] [US5] Implementar `src/pages/MyProfilePage.tsx` y su prueba en `src/pages/MyProfilePage.test.tsx`.
  - **Detalle**: Página de perfil propio (`/mi-perfil`): consulta el rol del usuario desde `useAuth()`. Si `user.role === 'CLIENT'`, renderiza `ClientProfileCard` con el hook `useMyClientProfile`; si `user.role === 'PROFESSIONAL'`, renderiza `ProfessionalProfileCard` con `useMyProfessionalProfile`. Maneja estados de carga (skeletons), banner de error con reintento, y aviso de reautenticación si `user.role` es `undefined`.
  - **Tests**: Renderizado de perfil de cliente, renderizado de perfil de profesional, estado cargando, reintento ante fallo, y aviso ante rol no definido.

- [ ] T031 [P] [US4] [US5] Implementar `src/pages/EditProfilePage.tsx` y su prueba en `src/pages/EditProfilePage.test.tsx`.
  - **Detalle**: Página de edición (`/mi-perfil/editar`): según `user.role`, renderiza `ClientProfileEditForm` o `ProfessionalProfileEditForm`. En el caso del profesional, integra `CredentialsEditList`, `CredentialFormModal`, `DocumentUploadModal` y `DocumentViewerModal`. Maneja estados cargando, guardando con bloqueo de botón, banner de éxito y error. Conecta el botón "Mi Portfolio" hacia `/mi-portfolio`.
  - **Tests**: Despacho de formulario según rol, integración y renderizado de la lista de credenciales (`CredentialsEditList`), apertura de modales de credencial y documento en profesional, feedback visual de guardado exitoso, y navegación hacia `/mi-portfolio`.

- [ ] T032 [US4] Actualizar `src/App.tsx` y su prueba `src/App.test.tsx`.
  - **Detalle**: Registrar las rutas protegidas:
    - `<Route path="/mi-perfil" element={<ProtectedRoute><MyProfilePage /></ProtectedRoute>} />`
    - `<Route path="/mi-perfil/editar" element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />`
    Mantener la ruta `/mi-portfolio` existente.
  - **Tests**: Navegación a `/mi-perfil` y `/mi-perfil/editar` con sesión autorizada renderiza la página correspondiente; navegación sin sesión redirige a `/login`.

---

## Phase 11: Verificación final y cierre

**Purpose**: Ejecutar la suite completa de verificación de calidad, linters, compilación y validación de escenarios de extremo a extremo.

**Checkpoint**: 100% de tests pasando, typecheck en modo estricto en verde, build de producción exitoso sin errores ni advertencias de lint.

- [ ] T033 Ejecutar verificación estricta de TypeScript y linters en todo el proyecto.
  - **Detalle**: Ejecutar `npm run typecheck` y verificar cero errores de tipos en TypeScript 5 modo estricto. Ejecutar `npm run lint` y corroborar que ningún archivo modificado o nuevo presente errores o advertencias de ESLint.

- [ ] T034 Ejecutar la suite completa de pruebas unitarias y de componentes.
  - **Detalle**: Ejecutar `npm test -- --run` asegurando que todos los archivos de test del repositorio (incluyendo tests existentes de US 00 a US 33 y los nuevos de US 29) finalicen con resultado exitoso (100% passed).

- [ ] T035 Ejecutar compilación de producción y validar escenarios manuales del quickstart.
  - **Detalle**: Ejecutar `npm run build` (`tsc && vite build`) validando que el empaquetado de producción finalice sin errores. Comprobar manualmente contra `quickstart.md` los 5 escenarios (edición cliente, edición profesional, subida y visor de documentos, guardias de ruta y sesión legada sin rol).

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    P1["Phase 1: Tipos y Rol en Sesión"] --> P2["Phase 2: Validaciones y Errores"]
    P2 --> P3["Phase 3: Servicios Reales"]
    P3 --> P4["Phase 4: Mocks y Entorno"]
    P1 --> P5["Phase 5: AuthContext, Guardias y Header"]
    P4 --> P6["Phase 6: Hooks de Perfil y Credenciales"]
    P5 --> P6
    P6 --> P7["Phase 7: Perfil y Edición Cliente (US 1)"]
    P6 --> P8["Phase 8: Edición Profesional y Disponibilidad (US 2)"]
    P6 --> P9["Phase 9: Credenciales y Documentos (US 3)"]
    P7 --> P10["Phase 10: Rutas y Páginas (US 4 y 5)"]
    P8 --> P10
    P9 --> P10
    P10 --> P11["Phase 11: Verificación Final"]
```

- **Fases 1 y 2**: Fundacionales. Establecen contratos de datos y reglas de validación.
- **Fases 3 y 4**: Capa de red y mocks en memoria.
- **Fase 5**: Contexto de sesión, persistencia de rol en registro y navegación global.
- **Fase 6**: Lógica de estado asíncrona.
- **Fases 7, 8 y 9**: Componentes de usuario por historia (US 1, US 2, US 3). Pueden desarrollarse en paralelo una vez completada la Fase 6.
- **Fase 10**: Ensamblado de páginas y rutas protegidas (US 4, US 5).
- **Fase 11**: Validación integral y cierre de calidad.

---

## User Story Mapping

| Requisito / Caso Borde | Descripción | Tarea(s) Asociada(s) |
| :--- | :--- | :--- |
| **FR-001** | Vistas dedicadas de perfil propio y edición. | T019, T021, T030, T031, T032 |
| **FR-002** | Consulta GET y actualización PATCH de perfil de cliente. | T007, T009, T016 |
| **FR-003** | Payload PATCH de cliente en snake_case (`full_name`, `phone`, etc.). | T003, T007, T020 |
| **FR-004** | Response DTO de cliente en camelCase reutilizando `ClientProfile`. | T003, T007, T019 |
| **FR-005** | Consulta GET y actualización PATCH de perfil profesional técnico. | T008, T010, T017 |
| **FR-006** | Payload PATCH de profesional en snake_case (`active`, `specialty_ids`, etc.). | T004, T008, T023 |
| **FR-007** | Response DTO de profesional en camelCase. | T004, T008, T021 |
| **FR-008** | Campo `full_name` obligatorio en ambos roles (validación cliente contra vacío). | T005, T020, T023 |
| **FR-009** | Campos opcionales envían `""` para limpiar el campo. | T005, T007, T020, T023 |
| **FR-010** | Email en solo lectura obtenido de `UserSession.email`. | T020, T023 |
| **FR-011** | Registro de credenciales vía POST en camelCase (`licenseNumber`). | T004, T008, T024, T027 |
| **FR-012** | Subida multipart de comprobante documental a credencial. | T008, T010, T025, T027 |
| **FR-013** | Validación cliente de comprobante (PDF/JPG/PNG, máx. 5 MB). | T005, T025 |
| **FR-014** | Descarga autenticada de comprobantes como Blob. | T008, T018, T026, T027 |
| **FR-015** | Nunca mostrar credenciales como "Verificada". | T021, T024, T027, T028 |
| **FR-016** | Leyenda legal visible obligatoria única. | T021, T024, T027, T028 |
| **FR-017** | Enlace hacia `/mi-portfolio` con contador "X de 5 fotos". | T023, T031 |
| **FR-018** | Reflejo inmediato de cambios tras guardar vía `updateSessionUser`. | T013, T016, T017, T020, T023 |
| **FR-019** | Captura y visualización amigable de errores HTTP (400, 413, 415, etc.). | T006, T016, T017, T020, T023 |
| **FR-020** | Rol en sesión (`role?: UserRole`) para derivar flujo cliente/profesional y preservación en registro. | T001, T002, T012, T013, T014, T030, T031 |
| **FR-021** | Quitar especialidades con confirmación y exigir al menos una. | T005, T017, T022, T023 |
| **FR-022** | Credenciales propias muestran título, emisor y número con subir/reemplazar y nueva credencial. | T004, T021, T023, T025, T027, T031 |
| **FR-023** | Menú desplegable de usuario en Header ("Mi perfil", "Editar perfil", "Cerrar sesión"). | T015 |
| **FR-024** | Control de acceso: redirección a `/login` sin sesión; 403 amigable ante rol ajeno. | T014, T032 |
| **FR-025** | Estados explícitos de UI: cargando, guardando (botón bloqueado), éxito y error. | T016, T017, T020, T023, T025, T030, T031 |
| **FR-026** | Acción "Ver documento" en edición (`CredentialsEditList`) y en CredentialsCard (US 31) con 404 amigable. | T018, T026, T027, T028, T029, T031 |
| **Caso Borde: Espacios en blanco** | Bloqueo en cliente de `full_name` con puros espacios. | T005, T020, T023 |
| **Caso Borde: Teléfono ausente** | `phone` ausente en JSON tratado como null/"Sin completar". | T004, T008, T017, T021, T023 |
| **Caso Borde: Lista vacía especialidades** | Bloqueo en cliente de desmarcar la última especialidad. | T005, T017, T023 |
| **Caso Borde: Profesional inactivo** | Acceso a documento de profesional inactivo responde 404 amigable. | T006, T018, T026 |
| **Caso Borde: Descarga autenticada** | Blob streaming con object URL y cleanup para prevenir memory leaks. | T008, T018, T026 |
| **Caso Borde: Discrepancia 403/404** | Tratamiento unificado como "Credencial no disponible". | T006, T008, T025, T027 |
| **Caso Borde: Sesión previa sin rol** | Sesión aceptada por `isUserSession`; vista de perfil solicita re-login amigable. | T002, T012, T013, T014, T030, T031 |

---

## Parallel Opportunities

- **Dentro de Fase 1**: T001 (`auth.ts` y `authRole.test.ts`), T003 (`clientProfile.ts` y `clientProfileTypes.test.ts`) y T004 (`professional.ts` y `professionalTypes.test.ts`) tocan archivos independientes con suites de pruebas colocalizadas separadas y pueden ejecutarse en paralelo. T002 (`authService.ts` y `authService.test.ts`) se ejecuta tras T001 ya que importa el tipo `UserRole`.
- **Dentro de Fase 2**: T005 (`profileValidation.ts`) y T006 (`profileErrorMessages.ts`) son utilitarios independientes y pueden desarrollarse en paralelo.
- **Dentro de Fase 4**: T009 (`clientProfile.mock.ts`) y T010 (`professionalService.mock.ts`) operan en dominios separados y pueden desarrollarse en paralelo.
- **Dentro de Fase 5**: T012 (`pendingRegistration.ts`), T014 (`ProtectedRoute.tsx`) y T015 (`Header.tsx`) son independientes y pueden ejecutarse concurrentemente una vez disponible T001. T013 (`AuthContext.tsx` y flujos de registro) integra el servicio de registro pendiente de T012.
- **Dentro de Fase 6**: T016, T017 y T018 son hooks desacoplados y pueden implementarse en paralelo.
- **Fases 7, 8 y 9**: Una vez completada la Fase 6, el desarrollo de la interfaz de Cliente (Fase 7), la interfaz de Profesional (Fase 8) y el módulo de Documentos y Credenciales (Fase 9) puede avanzar en paralelo por distintos desarrolladores. Dentro de Fase 9, T024 (`CredentialFormModal`), T025 (`DocumentUploadModal`), T026 (`DocumentViewerModal`), T027 (`CredentialsEditList`) y T028 (`CredentialsCard`) operan sobre archivos independientes colocalizados.

---

## Estrategia de Commits Atómicos

Cada fase se corresponde con un commit atómico y revisable con prefijo convencional:

| Fase | Mensaje de Commit Sugerido | Archivos Involucrados |
| :---: | :--- | :--- |
| **1** | `feat(auth): add optional user role to session and update profile types` | `src/types/auth.ts`, `src/types/authRole.test.ts`, `src/services/authService.ts`, `src/services/authService.test.ts`, `src/types/clientProfile.ts`, `src/types/clientProfileTypes.test.ts`, `src/types/professional.ts`, `src/types/professionalTypes.test.ts` |
| **2** | `feat(profile): add profile validation utilities and error messages mapping` | `src/utils/profileValidation.ts`, `src/utils/profileValidation.test.ts`, `src/utils/profileErrorMessages.ts`, `src/utils/profileErrorMessages.test.ts` |
| **3** | `feat(services): implement own profile and credentials network calls` | `src/services/clientProfile.ts`, `src/services/clientProfile.test.ts`, `src/services/professionalService.ts`, `src/services/professionalService.test.ts` |
| **4** | `feat(mocks): add in-memory mocks for client and professional services` | `src/services/clientProfile.mock.ts`, `src/services/clientProfile.mock.test.ts`, `src/services/professionalService.mock.ts`, `src/services/professionalService.mock.test.ts`, `src/services/clientProfile.ts`, `src/services/professionalService.ts`, `src/test/setup.ts` |
| **5** | `feat(navigation): add updateSessionUser, ProtectedRoute and Header dropdown menu` | `src/services/pendingRegistration.ts`, `src/services/pendingRegistration.test.ts`, `src/context/AuthContext.tsx`, `src/context/AuthContext.test.tsx`, `src/components/auth/ClientRegistrationFlow.tsx`, `src/components/auth/professional/ProfessionalRegistrationFlow.tsx`, `src/pages/VerifyAccountPage.tsx`, `src/pages/VerifyAccountPage.test.tsx`, `src/components/routing/ProtectedRoute.tsx`, `src/components/routing/ProtectedRoute.test.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/Header.test.tsx` |
| **6** | `feat(hooks): implement useMyClientProfile, useMyProfessionalProfile and useCredentialDocument` | `src/hooks/useMyClientProfile.ts`, `src/hooks/useMyClientProfile.test.ts`, `src/hooks/useMyProfessionalProfile.ts`, `src/hooks/useMyProfessionalProfile.test.ts`, `src/hooks/useCredentialDocument.ts`, `src/hooks/useCredentialDocument.test.ts` |
| **7** | `feat(client-ui): implement ClientProfileCard and ClientProfileEditForm` | `src/components/profile/ClientProfileCard.tsx`, `src/components/profile/ClientProfileCard.test.tsx`, `src/components/profile/edit/ClientProfileEditForm.tsx`, `src/components/profile/edit/ClientProfileEditForm.test.tsx` |
| **8** | `feat(pro-ui): implement ProfessionalProfileCard and ProfessionalProfileEditForm` | `src/components/profile/ProfessionalProfileCard.tsx`, `src/components/profile/ProfessionalProfileCard.test.tsx`, `src/components/profile/edit/SpecialtyDeleteDialog.tsx`, `src/components/profile/edit/SpecialtyDeleteDialog.test.tsx`, `src/components/profile/edit/ProfessionalProfileEditForm.tsx`, `src/components/profile/edit/ProfessionalProfileEditForm.test.tsx` |
| **9** | `feat(credentials-ui): implement credentials modals and update CredentialsCard with regression protection` | `src/components/profile/edit/CredentialFormModal.tsx`, `src/components/profile/edit/CredentialFormModal.test.tsx`, `src/components/profile/edit/DocumentUploadModal.tsx`, `src/components/profile/edit/DocumentUploadModal.test.tsx`, `src/components/profile/DocumentViewerModal.tsx`, `src/components/profile/DocumentViewerModal.test.tsx`, `src/components/profile/edit/CredentialsEditList.tsx`, `src/components/profile/edit/CredentialsEditList.test.tsx`, `src/components/profile/CredentialsCard.tsx`, `src/components/profile/CredentialsCard.test.tsx`, `src/pages/ProfessionalProfilePage.tsx`, `src/pages/ProfessionalProfilePage.test.tsx` |
| **10** | `feat(pages): register /mi-perfil and /mi-perfil/editar routes and assemble pages` | `src/pages/MyProfilePage.tsx`, `src/pages/MyProfilePage.test.tsx`, `src/pages/EditProfilePage.tsx`, `src/pages/EditProfilePage.test.tsx`, `src/App.tsx`, `src/App.test.tsx` |
| **11** | *(No genera commit: fase de verificación y testing final)* | Verificación estricta de TypeScript (`typecheck`), linter (`lint`), suite de tests (`npm test -- --run`) y compilación (`build`) |

---

## Notas Obligatorias

1. **Activación y Registro sin Rol**:
   - Si un usuario posee un registro pendiente almacenado en el navegador antes de este cambio (sin el campo `role`), al verificar la cuenta mediante `VerifyAccountPage` la sesión se crea sin rol (`role: undefined`). Esta condición es aceptada por `isUserSession` y queda amortiguada por la guardia de `/mi-perfil` y `/mi-perfil/editar`, que solicita amigablemente iniciar sesión nuevamente (*"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"*) sin provocar errores en tiempo de ejecución.
2. **Dependencias del Backend**:
   - **Rol en el Login**: El backend en `origin/dev` aún no devuelve `role` en la respuesta de login. La aplicación trata `role` como opcional en `UserSession`, de modo que no bloquea la navegación general. Las vistas de perfil propio (`/mi-perfil` y `/mi-perfil/editar`) detectan cuando `role` es `undefined` y solicitan amigablemente al usuario volver a iniciar sesión (*"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"*).
   - **Credenciales Propias**: El endpoint propio devuelve `CredentialDTO` público sin `status` ni `documentUrl`. Se expone la opción de subir o reemplazar documento de forma uniforme.
   - **Catálogo de Especialidades**: Sin endpoint de catálogo con UUIDs, la UI solo permite quitar especialidades preexistentes del profesional con confirmación obligatoria, bloqueando la acción si solo queda una.
   - **Nombres de Campo en YAML**: Los nombres de campo reales del backend verificados en código son los especificados en FR-003 a FR-011 (snake_case en requests, camelCase en credencial y en responses).
3. **Seguimiento de la Constitución**:
   - El principio VI cita `docs/ui-reference/base.html`, archivo inexistente. Toda la maquetación y diseño se realiza contra `docs/ui-reference/AlToque_flujo_completo_v2.html` (referencia base real). Se mantiene la recomendación de formalizar la enmienda en la gobernanza del repositorio.
4. **Manejo de Sesión Expirada (401)**:
   - La capa de hooks personalizados (`useMyClientProfile`, `useMyProfessionalProfile`, `useCredentialDocument`) captura las respuestas 401 y ejecuta `logout()` del `AuthContext`, garantizando una transición limpia y consistente.
