# Phase 0 Research: Edición del Perfil de Usuario (US 29)

Este documento consolida las decisiones de arquitectura, investigación técnica y análisis de alternativas para la implementación frontend de la **US 29: Edición del Perfil de Usuario**.

---

## 1. Resolución del Rol de Usuario y Manejo de Sesión

### Contexto y Problema
Actualmente, `UserSession` en `src/types/auth.ts` contiene `{ id, fullName, email, profilePhotoUrl, token, authenticatedAt }`, omitiendo el rol (`CLIENT` vs `PROFESSIONAL`). El token JWT tampoco se decodifica en el cliente. Sin el rol, el frontend no puede determinar a qué endpoint consultar (`/api/v1/clients/me/profile` o `/api/v1/professionals/me/profile`), qué vistas renderizar ni cómo aplicar guardias de ruta.

### Alternativas Evaluadas

| Alternativa | Descripción | Pros | Contras |
| :--- | :--- | :--- | :--- |
| **A. Detección por Sondeo (Optimistic probe)** | Intentar `GET /api/v1/clients/me/profile`; si devuelve 403, probar con `/api/v1/professionals/me/profile`. | No requiere cambios inmediatos de backend. | Genera requests 403 fallidas sistemáticas en consola, latencia innecesaria en carga inicial y fragilidad ante errores de red. |
| **B. Decodificación de JWT en el front** | Instalar `jwt-decode` o decodificar Base64 de la segunda sección del token. | No espera cambios en la firma JSON del login. | Viola la política de no agregar dependencias; el backend no garantiza reclamos de rol en el JWT actual; riesgo de desfasaje de seguridad. |
| **C. Rol explícito en LoginResponse y UserSession (Recomendada)** | El backend incluye `role: 'CLIENT' \| 'PROFESSIONAL'` en la respuesta de login tradicional y Google. `UserSession` y `EstablishSessionInput` lo almacenan. | Limpio, tipado estricto, sin dependencias externas, alineado con la arquitectura de sesión existente. | Requiere que la rama backend de autenticación incorpore dicho campo. |

### Decisión Técnica
Se adopta la **Alternativa C adaptada a compatibilidad retroactiva**:
1. Modificar `src/types/auth.ts` para agregar `role?: 'CLIENT' | 'PROFESSIONAL'` (opcional) en `UserSession` y `LoginResponse`, ya que el backend actual en `origin/dev` aún no devuelve `role` en la respuesta de login.
2. Actualizar `toUserSession(response)` para asignar `role: response.role`.
3. Actualizar `isUserSession(value)` permitiendo que `role` sea opcional para no invalidar sesiones existentes al recargar:
   ```ts
   typeof value.role === 'undefined' || value.role === 'CLIENT' || value.role === 'PROFESSIONAL'
   ```
   De este modo, el resto de la aplicación continúa funcionando normalmente con sesiones persistidas sin rol.
4. **Tratamiento de sesiones sin rol en las pantallas de perfil**: Cuando un usuario autenticado intenta acceder a "Mi perfil" o "Editar perfil" (o interactúa con dichas opciones en el menú del `Header`) y su `user.role` es `undefined`, la interfaz muestra el mensaje informativo:
   > *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"*
   junto con un botón de acción que ejecuta el cierre de sesión (`logout()`) y navega a `/login`.
5. **Flujo de Registro**: `EstablishSessionInput` en `AuthContext.tsx` sí requiere y provee `role` explícito. `ClientRegistrationFlow` / `VerifyAccountPage` para cliente proveerán `role: 'CLIENT'`, y el flujo profesional proveerá `role: 'PROFESSIONAL'`.
6. **Estrategia durante desarrollo y testing (Mock / Inyección en consola)**: No existe un mock de login. Para probar en desarrollo y testing sin backend con rol devuelto, se proveen snippets listos para pegar en la consola del navegador que inyectan una sesión completa en `localStorage` con clave `al_toque_session` (uno con `role: 'CLIENT'` y otro con `role: 'PROFESSIONAL'`). Con `VITE_ENABLE_MOCK_API=true`, los servicios de perfil operan en memoria sin requerir backend ni token válido.

---

## 2. Organización y Extensión de Servicios

### Contexto y Problema
Ya existen en el repositorio:
- `src/services/clientProfile.ts` (`clientProfileService` con `getClientProfile(clientId, token)` para la ficha de cliente vista por profesionales - US 32).
- `src/services/professionalService.ts` (`professionalService` con `getProfessionalProfile(id)` para la ficha pública - US 31).

### Alternativas Evaluadas

| Alternativa | Descripción | Pros | Contras |
| :--- | :--- | :--- | :--- |
| **A. Crear nuevos archivos paralelos (`myProfileService.ts`, etc.)** | Crear archivos separados para perfil propio. | Aislamiento inicial rápido. | Duplica lógica de endpoints, fragmenta la responsabilidad de dominio y confunde las importaciones. |
| **B. Extender los servicios existentes (Recomendada)** | Agregar `getMyProfile`, `updateMyProfile` y métodos de credenciales en `clientProfile.ts` y `professionalService.ts`. | Máxima cohesión, respeta la estructura del proyecto y evita archivos redundantes. | Requiere mantener interfaces compatibles con las US 31 y 32. |

### Decisión Técnica
Se adopta la **Alternativa B**:
1. En `src/services/clientProfile.ts`:
   - El backend devuelve exactamente el mismo DTO para el perfil propio de cliente que para la US 32. Por ende, se reutiliza el tipo `ClientProfile` existente en `src/types/clientProfile.ts` añadiéndole `phone?: string | null;` opcional, evitando crear tipos redundantes.
   - `getMyProfile(): Promise<ClientProfile>` -> `GET /api/v1/clients/me/profile`.
   - `updateMyProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile>` -> `PATCH /api/v1/clients/me/profile`.
2. En `src/services/professionalService.ts`:
   - `getMyProfile(): Promise<ProfessionalProfileOwnResponse>` -> `GET /api/v1/professionals/me/profile`.
   - `updateMyProfile(payload: UpdateProfessionalProfileRequest): Promise<ProfessionalProfileOwnResponse>` -> `PATCH /api/v1/professionals/me/profile`.
   - `createCredential(payload: CreateCredentialRequest): Promise<CredentialResponseDTO>` -> `POST /api/v1/professionals/me/credentials`.
   - `uploadCredentialDocument(credentialId: string, file: File): Promise<CredentialResponseDTO>` -> `POST /api/v1/professionals/me/credentials/{credentialId}/document` (multipart con timeout 60s).
   - `getCredentialDocument(publicId: string, credentialId: string): Promise<Blob>` -> `GET /api/v1/professionals/{publicId}/credentials/{credentialId}/document` (responseType: 'blob').
3. No se requiere un `credentialService.ts` separado: las credenciales son inherentes al dominio del perfil profesional y sus endpoints se estructuran bajo `/api/v1/professionals/...`.
4. Se proveen implementaciones mock (`clientProfile.mock.ts` y `professionalService.mock.ts`) activadas con `VITE_ENABLE_MOCK_API === 'true'`.
   - **Compatibilidad con US 31**: `professionalService.mock.ts` implementa la interfaz completa `IProfessionalService`, cubriendo también el método público `getProfessionalProfile(id)` que utiliza la ficha pública (US 31), retornando un perfil profesional mock coherente o delegando según corresponda para que la US 31 no se rompa al activar el modo mock.

---

## 3. Descarga y Visualización Segura de Documentos Respaldatorios

### Contexto y Problema
El endpoint `GET /api/v1/professionals/{publicId}/credentials/{credentialId}/document` exige cabecera `Authorization: Bearer`. Un tag directo `<a href="..." target="_blank">` o `<img src="...">` emitido por el navegador no incluye cabeceras HTTP de autorización, resultando en un error 401.

### Alternativas Evaluadas

| Alternativa | Descripción | Pros | Contras |
| :--- | :--- | :--- | :--- |
| **A. Token en Query Param (`?token=...`)** | Enviar el JWT en la URL del enlace. | Simple en HTML. | El backend no soporta autenticación por query param; expone el token en logs y referrers (vulnerabilidad OWASP). |
| **B. Descarga autenticada como Blob con Object URL (Recomendada)** | Solicitar el recurso binario mediante `apiClient` con `responseType: 'blob'`, crear URL con `URL.createObjectURL(blob)` y revocar con `URL.revokeObjectURL`. | 100% compatible con JWT Bearer, seguro, permite presentar PDFs en `iframe` o imágenes en modal accesible. | Requiere gestión de ciclo de vida del blob (cleanup en `useEffect`) y stubs en jsdom para tests. |

### Decisión Técnica
Se adopta la **Alternativa B**:
1. `apiClient.get<Blob>(url, { responseType: 'blob' })` descarga el archivo.
2. El visor (`DocumentViewerModal`) crea la URL con `URL.createObjectURL(blob)` y la revoca en el desmontaje o cierre.
3. Si el backend responde 404, la UI captura el error y despliega el mensaje amigable: `"El documento no está disponible"` (FR-026).
4. **Alerta de Testing (jsdom)**: jsdom no implementa `URL.createObjectURL` ni `URL.revokeObjectURL`. Se reutilizan o definen stubs globales en `src/test/setup.ts` para evitar fallos en suite de tests.

---

## 4. Timeout y Manejo de Subida Multipart

### Contexto y Problema
El cliente `apiClient` posee un timeout predeterminado de 10.000 ms (10 segundos). La subida de documentos admite archivos de hasta 5 MB (5.242.880 bytes). En conexiones móviles o residenciales estándar (ej. subida de 1 Mbps), 5 MB demoran aproximadamente 40 segundos, por lo que el timeout por defecto provocaría fallos prematuros. Asimismo, `apiClient` tiene fijado `Content-Type: application/json` por defecto.

### Decisión Técnica
1. Siguiendo el patrón probado en la US 33, la subida documental en `uploadCredentialDocument` fija un timeout específico extendido:
   ```ts
   apiClient.post(url, formData, {
     headers: { 'Content-Type': 'multipart/form-data' },
     timeout: 60000, // 60 segundos
   })
   ```
2. El header explícito `multipart/form-data` evita que Axios intente serializar el objeto `FormData` a JSON, y permite que el navegador agregue el `boundary` adecuado.

---

## 5. Mapeo Centralizado de Errores HTTP y Sesión Expirada

### Decisión Técnica
El mapeo de errores del backend y construcción de mensajes visuales se centraliza en el archivo `src/utils/profileErrorMessages.ts`.
- **400 Bad Request**: Validación sintáctica fallida. Se extrae `response.data.message` (ej. "El nombre no puede quedar vacío" o "Debe conservar al menos una especialidad").
- **401 Unauthorized**: Sesión no válida o expirada. La capa de UI y hooks personalizados (`useMyClientProfile`, `useMyProfessionalProfile`, `useCredentialDocument`) captura el 401, presenta el mensaje amigable *"Tu sesión ha expirado. Por favor, iniciá sesión nuevamente"* y llama explícitamente a `logout()` del `AuthContext` para limpiar la sesión en memoria y `localStorage`.
- **403 Forbidden**: Permiso denegado. En vistas protegidas muestra *"No tenés permiso para ver esta página"*. En operaciones de credencial muestra *"No tenés permiso para gestionar esta credencial"*.
- **404 Not Found**: Perfil o credencial no encontrada. En visor de documentos muestra *"El documento no está disponible"*.
- **413 Payload Too Large**: *"El archivo supera el tamaño máximo permitido de 5 MB."*
- **415 Unsupported Media Type**: *"Formato no permitido. Solo se aceptan archivos PDF, JPG, JPEG o PNG."*
- **5xx / Network Error**: *"No fue posible conectar con el servidor. Revisá tu conexión a internet o intentá más tarde."*

---

## 6. Sincronización Inmediata de Sesión tras Guardar

### Contexto y Problema
Cuando el usuario modifica su nombre o foto de perfil en la edición, estos datos deben verse reflejados inmediatamente en el `Header` y en recargas posteriores sin requerir re-login.

### Decisión Técnica
1. Se expone un método en `AuthContext`:
   ```ts
   updateSessionUser: (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>) => void;
   ```
2. Este método actualiza el estado en memoria `user` y ejecuta `authService.saveSession(updatedSession)`.
3. Mapeo de asimetrías de backend:
   - Para cliente: `response.fullName` -> `fullName`, `response.avatarUrl` -> `profilePhotoUrl`.
   - Para profesional: `response.fullName` -> `fullName`, `response.profileImageUrl` -> `profilePhotoUrl`.

---

## 7. Alcance de Edición de Especialidades sin Catálogo

### Decisión Técnica
Al no existir catálogo de especialidades con IDs (`specialty_ids`), el profesional solo puede:
1. Visualizar las especialidades que ya posee su perfil.
2. Quitar una especialidad mediante botón explícito de eliminación.
3. Se despliega un diálogo de confirmación que advierte: *"¿Estás seguro de quitar esta especialidad? Al no contar con catálogo público de especialidades, no podrás volver a agregarla desde la plataforma."*
4. Si solo queda 1 especialidad, el botón para quitarla se deshabilita con un aviso indicando que debe conservar al menos una especialidad técnica.

---

## 8. Modificación de Pantallas Existentes y Regresión Protegida en US 31

### Decisión Técnica
Para cumplir **FR-026** y garantizar la consulta documental desde la ficha pública sin romper la suite existente de `CredentialsCard.test.tsx` ni `ProfessionalProfilePage.test.tsx`:
1. El componente `CredentialsCard` recibe las props:
   ```ts
   export interface CredentialsCardProps {
     credentials: readonly Credential[];
     professionalPublicId?: string;
     onViewDocument?: (credentialId: string) => void;
   }
   ```
2. Se mantiene la estructura semántica y el texto legal exacto.
3. La página pública del profesional (`src/pages/ProfessionalProfilePage.tsx`) se modifica para:
   - Alojar el componente `DocumentViewerModal` conectado con el hook `useCredentialDocument`.
   - Inspeccionar el rol del usuario autenticado vía `useAuth()`: pasa `professionalPublicId` y `onViewDocument` a `CredentialsCard` **únicamente cuando el usuario autenticado tiene `role === 'CLIENT'`**. Si no hay sesión o el usuario es profesional, no se pasan dichas props y el botón no se dibuja.
4. Los tests unitarios existentes de `CredentialsCard.test.tsx` no pasan `professionalPublicId` ni `onViewDocument`, por lo que continúan testeando la presentación original sin roturas.
5. **Redirección de Acceso a `/login`**: En cumplimiento de FR-024, cuando un usuario no autenticado intenta acceder a rutas de perfil, el sistema redirige a `/login`. Dado que `LoginPage` actualmente navega a `"/"` tras el inicio de sesión exitoso, el retorno a la ruta de origen previa al login queda formalmente clasificado como fuera de alcance (*Out of Scope*).
