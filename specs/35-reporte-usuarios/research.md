# Technical Research & Architecture Decisions: US 35 - Reporte de Usuarios y Moderación

**Feature**: `specs/35-reporte-usuarios`  
**Date**: 2026-11-03  
**Status**: Resolved  

---

## 1. Decisiones Técnicas Fundamentales

### D-01: Detección de Perfil Propio (Ocultamiento del Botón de Reporte)
- **Problema**: Actualmente, `isOwnProfile` en `ProfessionalProfilePage.tsx` está condicionado a `user?.role === 'PROFESSIONAL' && (id === 'me' || user.professionalId === id)`. Si un usuario con cuenta dual (Cliente y Profesional) tiene su sesión activa en modo Cliente (`user.role === 'CLIENT'`), la condición evalúa a `false`, permitiéndole ver su propia ficha profesional como si fuera ajena y mostrando el botón de reporte. En `ClientProfilePage.tsx`, la condición es `effectiveClientId === 'me' || (user?.role === 'CLIENT' && effectiveClientId === String(user.id))`, con la misma limitación si el usuario está en modo profesional.
- **Decisión**: Para determinar si se debe mostrar el botón "Reportar usuario", se implementará una regla agnóstica del rol activo:
  - En la ficha de Cliente (`/clientes/:clientId`, `/clients/:clientId`): Ocultar el botón si `!user`, `user.role === 'ADMIN'`, `clientId === 'me'`, o `String(user.id) === String(clientId)`.
  - En la ficha de Profesional (`/profesionales/:id`): Ocultar el botón si `!user`, `user.role === 'ADMIN'`, `id === 'me'`, o `Boolean(user.professionalId) && user.professionalId === id`. Además, si la llamada al perfil devuelve el `userId` subyacente y coincide con `user.id`, también se oculta.
- **Alternativas consideradas**:
  - *Confiar en el backend*: El backend devuelve `400 CANNOT_REPORT_SELF`. Sin embargo, la Constitución de AlToque exige validación del lado del cliente y ocultamiento en UI de acciones no permitidas para evitar frustración de usuario.
  - *Reutilizar el `isOwnProfile` existente*: No es viable sin romper los componentes de edición/visualización del perfil propio.

### D-02: Manejo de Error 403 de Sanción en Interceptor de API (`apiClient.ts`)
- **Problema**: Un interceptor de Axios se ejecuta fuera del ciclo de vida de React y no puede invocar hooks (`useAuth()`, `useNavigate()`). Además, múltiples llamadas concurrentes en vuelo (ej. solicitudes paralelas en un dashboard) que reciban 403 simultáneamente podrían disparar bucles de eventos, alertas repetidas o desajustes de estado.
- **Decisión**:
  1. **Filtro de URLs**: El interceptor de respuesta en `src/services/apiClient.ts` solo inspecciona errores con `status === 403` cuyo URL NO incluya `/api/v1/login` (el formulario de login maneja sus propios errores directamente).
  2. **Detección de payload**: Verifica estrictamente que `error.response?.data?.code === 'ACCOUNT_BANNED' || error.response?.data?.code === 'ACCOUNT_RESTRICTED'`.
  3. **Idempotencia / Semáforo**: Se define una variable en módulo `let isHandlingSanction = false`. Solo la primera petición con sanción activa ejecuta el procedimiento de desalojo y notificación; las peticiones concurrentes subsiguientes son rechazadas normalmente sin re-notificar.
  4. **Emisión de Evento Global**: Se despacha un evento desacoplado `window.dispatchEvent(new CustomEvent('al_toque:account_sanctioned', { detail: payload }))`.
  5. **Manejo en AuthProvider / Almacenamiento Flash**:
     - `AuthProvider` escucha `al_toque:account_sanctioned`. Al recibirlo, ejecuta `logout()`, guarda el payload en `sessionStorage` (`al_toque_sanction_notice`) y utiliza su `navigate('/login', { replace: true })`.
     - Si por alguna razón el contexto no responde, el interceptor tiene como salvaguarda limpiar `localStorage` (`al_toque_session` y `setAuthToken(null)`) y redirigir vía `window.location.assign('/login')`.
  6. **Ciclo de vida del mensaje en `/login`**: Al montar `LoginPage`, se lee `sessionStorage.getItem('al_toque_sanction_notice')`. Si existe, se muestra en el banner de estado y se remueve inmediatamente de `sessionStorage` (one-shot flash message). Cualquier acción posterior del usuario (escribir credenciales, submit) limpia el mensaje.
- **Alternativas consideradas**:
  - *Modificar cada llamada en los servicios/hooks*: Invidiable por acoplamiento y propenso a omisiones en futuros endpoints.
  - *Redirección dura directa desde Axios*: Funciona, pero pierde la fluidez de navegación de React Router y no permite limpiar el estado de React en memoria de manera ordenada.

### D-03: Mapeo de Sanciones en `authService` y `LoginForm`
- **Problema**: Hoy `toAuthServiceError` traduce todo status 403 a `feedbackType: 'unverified_account'`, lo cual despliega un mensaje confuso y el botón para reenviar el correo de activación.
- **Decisión**:
  - Extender `AuthFeedbackType` con `'account_banned'` y `'account_restricted'`.
  - Extender `AuthServiceError` y `StatusFeedback` con `endsAt?: string`.
  - En `toAuthServiceError` y `toGoogleLoginError`, evaluar el payload `code`:
    - Si `code === 'ACCOUNT_BANNED'`: feedback `account_banned`, mensaje: *"Tu cuenta ha sido suspendida permanentemente por un administrador."*.
    - Si `code === 'ACCOUNT_RESTRICTED'`: feedback `account_restricted`, mensaje: *"Tu cuenta se encuentra temporalmente restringida hasta el {formattedDate}."*.
    - Si es otro 403 sin código de sanción: se mantiene `unverified_account`.
  - En `LoginForm`:
    - No renderizar `canResendVerification` cuando el feedback es de sanción.
    - Helper `formatSanctionDate(endsAt: string)` que formatea en español neutro legible (`"17 de diciembre de 2026 a las 20:15"`).

### D-04: Redirección del Administrador en `LoginPage` y Rutas Protegidas
- **Problema**: `LoginPage.tsx` tiene hardcodeado `navigate(DASHBOARD_PATH)` en `onSuccess` del formulario, en el botón de Google y en el `useEffect` que verifica si ya existe una sesión activa. Si un admin inicia sesión, terminaría en `/dashboard`, que es una ruta de clientes/profesionales.
- **Decisión**:
  - Centralizar la ruta de destino según el rol:
    `const targetPath = user?.role === 'ADMIN' ? '/admin' : DASHBOARD_PATH;`
  - En `LoginPage`, utilizar `targetPath` para todas las redirecciones post-login y de sesión activa.
  - En `ProtectedRoute`: Si un usuario con `user.role === 'ADMIN'` intenta acceder a una ruta que no admite `'ADMIN'` (como `/dashboard`, `/mi-perfil`, `/buscar`), se lo redirige inmediatamente a `/admin` con `{ replace: true }`, previniendo bucles infinitos.
  - En `RootRoute` (`App.tsx`): Si `isAuthenticated` es verdadero, redirigir a `/admin` si `user.role === 'ADMIN'`, o a `DASHBOARD_PATH` en caso contrario.

### D-05: Hidratación de Sesión en `AuthContext` para `ADMIN`
- **Problema**: La hidratación de sesión sin rol en `AuthContext.tsx` consulta `/api/v1/professionals/me` y luego `/api/v1/clients/me`. Para un admin, ambas solicitudes devuelven 403 (un admin no tiene perfil en ninguna de esas tablas).
- **Decisión**:
  - Si `stored.role === 'ADMIN'`, omitir cualquier consulta de perfiles de cliente o profesional.
  - Los admins no cuentan con perfil ni foto independiente; el avatar en Header/AdminLayout se basa en sus iniciales o avatar genérico.

### D-06: Gestión Segura de Evidencias en Panel de Administración
- **Problema**: Las evidencias no son archivos estáticos públicos; requieren la cabecera `Authorization: Bearer <token>`. Múltiples evidencias deben cargarse en paralelo sin bloquear la interfaz y sin fugas de memoria por Object URLs no liberadas.
- **Decisión**:
  - Hook dedicado `useAdminEvidence(reportId: number, evidences: AdminEvidence[])`:
    - Realiza llamadas concurrentes a `adminService.getEvidenceBlob(reportId, evidenceId)`.
    - Genera un `Map<number, { blobUrl: string | null; isLoading: boolean; error: boolean }>`.
    - Almacena las URLs creadas en `activeUrlsRef = useRef<string[]>([])`.
    - En el `return () => { ... }` del efecto de limpieza, invoca `URL.revokeObjectURL(url)` para cada URL creada.
  - Visor ampliado (Lightbox): Componente modal que muestra la evidencia seleccionada a tamaño completo, con navegación o cierre mediante Escape y botón accesible, cerrando y revocando cualquier recurso temporal.

### D-07: Modal de Reporte (`ReportUserModal`) y Construcción de FormData
- **Problema**: El contrato backend de `POST /api/v1/reports` utiliza `multipart/form-data` con claves específicas: `reportedClientId` (Long) o `reportedProfessionalId` (UUID), `reasons` (múltiples entradas con el mismo nombre), `description` (opcional salvo si se elige `OTRO`), y `files` (hasta 5 imágenes).
- **Decisión**:
  - Construcción estricta de `FormData`:
    ```ts
    const formData = new FormData();
    if (target.type === 'client') {
      formData.append('reportedClientId', String(target.clientId));
    } else {
      formData.append('reportedProfessionalId', target.professionalId);
    }
    reasons.forEach((reason) => formData.append('reasons', reason));
    if (description.trim()) {
      formData.append('description', description.trim());
    }
    files.forEach((file) => formData.append('files', file));
    ```
  - Reutilizar constantes de `portfolioValidation.ts`: formatos `.jpg`, `.jpeg`, `.png`, tamaño 5 MB (`5 * 1024 * 1024`).
  - Previsualización: Cada imagen seleccionada genera un Object URL temporal que se almacena en el estado local y se revoca limpiamente al quitar la foto o cerrar el modal.
  - Focus Trap: Gestión accesible del foco atrapado en el diálogo modal (teclas Tab y Shift+Tab ciclan entre elementos interactivos; Escape cierra el modal).
  - Estado de éxito: Pantalla intermedia dentro del modal con checkmark verde, mensaje explicativo y temporizador de autocierre a los 2.5 segundos, permitiendo también cierre manual inmediato.

### D-08: Modal de Sanciones (`ApplySanctionModal`)
- **Problema**: El administrador puede sancionar con `BAN` o `RESTRICCION`. Cada una tiene reglas de validación y confirmación distintas.
- **Decisión**:
  - Si es `BAN`: Requiere motivo obligatorio y confirmación explícita mediante checkbox de seguridad antes de habilitar el botón de confirmación.
  - Si es `RESTRICCION`: Inputs numéricos para años (0-10), meses (0-11) y días (0-30). Validación cliente: al menos uno de los tres campos debe ser estrictamente mayor a 0. Motivo obligatorio.
  - Parámetro `originReportId`: Se envía automáticamente si la sanción se abre desde el detalle de un reporte, vinculando la acción disciplinaria al expediente de denuncia.

---

## 2. Matriz de Mapeo de Errores del Backend a Español

| Endpoint | Código HTTP | Código Backend (`code`) | Mensaje en Frontend |
|---|---|---|---|
| `POST /api/v1/reports` | 400 | `CANNOT_REPORT_SELF` | "No podés reportar tu propia cuenta." |
| `POST /api/v1/reports` | 400 | `CANNOT_REPORT_ADMIN` | "No es posible reportar a un administrador." |
| `POST /api/v1/reports` | 400 | `INVALID_REPORT_TARGET` | "No se pudo identificar el usuario a reportar." |
| `POST /api/v1/reports` | 400 | `DESCRIPTION_REQUIRED_FOR_OTHER` | "La descripción es obligatoria cuando se selecciona 'Otro motivo'." |
| `POST /api/v1/reports` | 400 | `INVALID_IMAGE_FORMAT` | "Formato no válido. Solo se admiten archivos JPG o PNG." |
| `POST /api/v1/reports` | 400 | `IMAGE_TOO_LARGE` | "Una de las imágenes supera el tamaño máximo permitido de 5 MB." |
| `POST /api/v1/reports` | 404 | `USER_NOT_FOUND` | "El usuario reportado no existe o fue dado de baja." |
| `POST /api/v1/reports` | 409 | `REPORT_ALREADY_EXISTS` | "Ya reportaste a este usuario." |
| `POST /api/v1/admin/users/{userId}/sanctions` | 400 | `CANNOT_SANCTION_SELF` | "No podés sancionar tu propia cuenta." |
| `POST /api/v1/admin/users/{userId}/sanctions` | 400 | `INVALID_SANCTION_DURATION` | "La duración de la restricción debe ser mayor a 0." |
| `POST /api/v1/admin/users/{userId}/sanctions` | 403 | `CANNOT_SANCTION_ADMIN` | "No se puede sancionar a una cuenta con rol Administrador." |
| `POST /api/v1/admin/users/{userId}/sanctions` | 404 | `USER_NOT_FOUND` | "El usuario no fue encontrado." |
| `POST /api/v1/admin/sanctions/{id}/revoke` | 404 | `SANCTION_NOT_FOUND` | "La sanción no existe o ya fue revocada." |
| `PATCH /api/v1/admin/reports/{id}/status` | 400 | `INVALID_STATUS_TRANSITION` | "El reporte ya fue procesado y no puede modificarse." |
