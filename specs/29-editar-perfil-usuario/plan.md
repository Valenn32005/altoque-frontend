# Implementation Plan: Edición del Perfil de Usuario (US 29)

**Branch**: `feature/us-29-editar-perfil-usuario` | **Date**: 2026-10-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/29-editar-perfil-usuario/spec.md`, contrato backend provisional `specs/29-editar-perfil-usuario/contracts/backend-profile-api.yaml` (con nombres de campo corregidos según FR-003 a FR-011), decisiones técnicas del usuario y lineamientos de arquitectura de AlToque.

---

## Summary

Implementar en el frontend de AlToque las vistas y flujos para la visualización y edición del perfil propio de usuario (Cliente y Profesional), control de disponibilidad operativa, gestión de especialidades preexistentes, y registro, almacenamiento y consulta segura de credenciales técnicas y documentación respaldatoria.

La solución se integra en el stack existente (**React 19, TypeScript estricto, Vite, Tailwind CSS 3.4, React Router DOM 7, Axios 1.x, Lucide React, Vitest 5 + React Testing Library y jsdom**) sin incorporar dependencias externas. Se implementa:
1. Soporte de rol opcional (`role?: 'CLIENT' | 'PROFESSIONAL'`) en la sesión de autenticación (`UserSession`, `AuthContext`), garantizando compatibilidad total con sesiones persistidas previas o inicios de sesión donde el backend aún no retorne rol.
2. Rutas protegidas (`/mi-perfil`, `/mi-perfil/editar`) con redirección a `/login` ante falta de sesión, pantalla de reautenticación si la sesión carece de rol, y aviso de permiso denegado ante rol incompatible.
3. Menú de usuario en `Header` con enlaces a "Mi perfil", "Editar perfil" y "Cerrar sesión".
4. Extensión de los servicios existentes (`clientProfile.ts` y `professionalService.ts`) junto con implementaciones mock en memoria intercambiables mediante `VITE_ENABLE_MOCK_API`.
5. Descarga autenticada de documentos respaldatorios como Blobs con visor modal accesible y control de error 404 ("El documento no está disponible").
6. Modificación protegida sobre `CredentialsCard` y `ProfessionalProfilePage` (US 31) para habilitar la visualización documental a clientes autenticados sin regresión de sus tests actuales.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022 / Node.js 18+ o 20+ LTS

**Primary Dependencies**:
- React 19.3
- React Router DOM 7.18
- Axios 1.20 (cliente centralizado en `src/services/apiClient.ts`)
- Tailwind CSS 3.4 (con tokens `brand-*` alineados a la referencia visual v2)
- Lucide React 1.59
- Vitest 5 + React Testing Library 16 + jsdom 29

**Build Tool / Bundler**: Vite 8

**Package Manager**: npm

**Storage**:
- `localStorage` para persistencia de sesión activa (`al_toque_session`).
- Mock en memoria para perfiles propios y credenciales cuando `VITE_ENABLE_MOCK_API=true`.
- Token Bearer inyectado automáticamente por `apiClient.interceptors.request` mediante `getAuthToken()`.

**Target Platform**: Navegadores web modernos, diseño responsive fluido desde 360 px.

**Project Type**: Single Page Application (SPA).

**Performance Goals**:
- Feedback visual inmediato en validaciones de formulario (< 100 ms).
- Cero requests duplicadas por doble submit mediante bloqueo reactivo del botón de guardado.
- Carga y visualización de documentos en visor Blob sin bloqueos de renderizado.

**Constraints**:
- **Sin dependencias adicionales**: sin librerías de formularios (Formik/React Hook Form), sin librerías de validación (Zod/Yup) y sin MSW. Validaciones y mocks artesanales en TypeScript.
- **Sin `any`**: tipado estricto en `src/types/` idéntico a los DTOs de backend.
- **Sin llamadas de red directas en componentes**: estricto desacoplamiento UI -> Hook -> Service -> API.
- **Soporte multipart seguro**: subida documental con `timeout: 60000` (60 s) para soportar hasta 5 MB sin fallos por el timeout global de 10 s de `apiClient`.
- **Descarga autenticada**: uso de `responseType: 'blob'` para enviar token Bearer, prohibiendo `<a href>` directos sin autorización.

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | PASSED | Toda llamada de red se encapsula en `src/services/clientProfile.ts` y `src/services/professionalService.ts`. El estado y lógica asíncrona se orquesta en `useMyClientProfile`, `useMyProfessionalProfile` y `useCredentialDocument`. Los componentes solo renderizan y capturan eventos. |
| **II. Strict Type Safety & Backend DTO Parity** | PASSED | Se definen tipos exactos en `src/types/clientProfile.ts`, `src/types/professional.ts` y `src/types/auth.ts`: requests en snake_case, responses en camelCase, credenciales con `licenseNumber`, `phone` opcional en profesional. Prohibido el uso de `any`. |
| **III. Client-Side Form & State Validation** | PASSED | `src/utils/profileValidation.ts` valida longitudes máximas (255, 150, 500, 30), campos obligatorios no vacíos, formato de archivo (PDF/JPG/PNG) y peso máximo de 5 MB antes de enviar solicitudes HTTP. |
| **IV. Environment-Driven Configuration** | PASSED | Las URLs se resuelven mediante `VITE_API_BASE_URL` a través de `apiClient`; selección de mock mediante `VITE_ENABLE_MOCK_API`. Sin URLs absolutas hardcodeadas en código fuente. |
| **V. Developer Experience & Local Readiness** | PASSED | `quickstart.md` documenta los comandos para levantar el backend en su rama `feature/us-29-editar-perfil-usuario`, la configuración del frontend y la suite de verificación con `npm test`, `npm run typecheck` y `npm run build`. |
| **VI. Visual Fidelity & UI Reference Compliance** | PASSED* | *Nota de auditoría: El Principio VI de la constitución cita `docs/ui-reference/base.html`, archivo que no existe en el repositorio. La evaluación se realiza tomando `docs/ui-reference/AlToque_flujo_completo_v2.html` como la referencia visual base real de maquetación, paleta (`brand-*`) y tipografía. Se propone formalizar la enmienda correspondiente a la constitución como tarea de seguimiento.* |

**Post-design re-check**: PASSED. No existen desvíos constitucionales ni dependencias no autorizadas.

---

## Project Structure

### Documentation (this feature)

```text
specs/29-editar-perfil-usuario/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── contracts/
    ├── backend-profile-api.yaml      # Existente (provisional, no modificar)
    └── ui-contracts.md               # Contratos TypeScript de UI y servicios
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── layout/
│   │   └── Header.tsx                       # MODIFICAR: incorporar menú desplegable de usuario (FR-023)
│   ├── routing/
│   │   └── ProtectedRoute.tsx               # NUEVO: guardia de ruta por sesión y rol (FR-024)
│   ├── profile/
│   │   ├── CredentialsCard.tsx              # MODIFICAR: botón "Ver documento" (US 31 / FR-026)
│   │   ├── ClientProfileCard.tsx            # NUEVO: ficha de perfil propio de cliente
│   │   ├── ProfessionalProfileCard.tsx      # NUEVO: ficha de perfil propio de profesional
│   │   └── DocumentViewerModal.tsx          # NUEVO: visor modal para PDF / imágenes con Blob
│   └── profile/edit/
│       ├── ClientProfileEditForm.tsx        # NUEVO: formulario de edición de cliente
│       ├── ProfessionalProfileEditForm.tsx  # NUEVO: formulario técnico y disponibilidad
│       ├── CredentialFormModal.tsx          # NUEVO: modal de creación de credencial
│       ├── DocumentUploadModal.tsx          # NUEVO: modal de subida de comprobante (hasta 5 MB)
│       └── SpecialtyDeleteDialog.tsx        # NUEVO: diálogo de confirmación para quitar especialidad
├── context/
│   └── AuthContext.tsx                      # MODIFICAR: rol en UserSession y método updateSessionUser
├── hooks/
│   ├── useMyClientProfile.ts                # NUEVO: hook de perfil propio de cliente
│   ├── useMyProfessionalProfile.ts          # NUEVO: hook de perfil propio de profesional y credenciales
│   └── useCredentialDocument.ts             # NUEVO: hook de descarga de documento como Blob
├── pages/
│   ├── MyProfilePage.tsx                    # NUEVO: vista de perfil propio (/mi-perfil)
│   ├── EditProfilePage.tsx                  # NUEVO: vista de edición de perfil (/mi-perfil/editar)
│   └── ProfessionalProfilePage.tsx          # MODIFICAR: pasar professionalPublicId y onViewDocument solo para role CLIENT, y alojar DocumentViewerModal con useCredentialDocument
├── services/
│   ├── apiClient.ts                         # Existente (se reutiliza getAuthToken y cliente Axios)
│   ├── clientProfile.ts                     # MODIFICAR: incorporar getMyProfile y updateMyProfile
│   ├── clientProfile.mock.ts                # NUEVO: implementación mock en memoria
│   ├── professionalService.ts               # MODIFICAR: getMyProfile, updateMyProfile y credenciales
│   └── professionalService.mock.ts          # NUEVO: implementación mock en memoria (cubre también getProfessionalProfile de US 31)
├── types/
│   ├── auth.ts                              # MODIFICAR: role?: UserRole en UserSession, LoginResponse
│   ├── clientProfile.ts                     # MODIFICAR: reutilizar ClientProfile incorporando phone opcional, UpdateClientProfileRequest
│   └── professional.ts                      # MODIFICAR: ProfessionalProfileOwnResponse, UpdateProfessionalProfileRequest, CreateCredentialRequest, CredentialResponseDTO
├── utils/
│   └── profileValidation.ts                 # NUEVO: validaciones de cliente y archivos documentales
├── App.tsx                                  # MODIFICAR: registrar rutas /mi-perfil y /mi-perfil/editar
└── test/
    └── setup.ts                             # MODIFICAR: asegurar stubs de URL.createObjectURL y revokeObjectURL
```

**Tests colocalizados**:

```text
src/
├── types/profile.test.ts
├── utils/profileValidation.test.ts
├── services/clientProfile.test.ts
├── services/clientProfile.mock.test.ts
├── services/professionalService.test.ts
├── services/professionalService.mock.test.ts
├── hooks/useMyClientProfile.test.ts
├── hooks/useMyProfessionalProfile.test.ts
├── hooks/useCredentialDocument.test.ts
├── components/layout/Header.test.tsx                # MODIFICAR
├── components/routing/ProtectedRoute.test.tsx
├── components/profile/CredentialsCard.test.tsx      # MODIFICAR (regresión US 31)
├── components/profile/DocumentViewerModal.test.tsx
├── components/profile/edit/ClientProfileEditForm.test.tsx
├── components/profile/edit/ProfessionalProfileEditForm.test.tsx
├── components/profile/edit/DocumentUploadModal.test.tsx
├── pages/MyProfilePage.test.tsx
├── pages/EditProfilePage.test.tsx
├── pages/ProfessionalProfilePage.test.tsx           # MODIFICAR (integración visor documental para rol cliente)
└── App.test.tsx                                     # MODIFICAR
```

---

## Design Decisions

### 1. Rol de Usuario y Manejo de Sesión (Decisión 1)
- **Modelado de Tipos**: Se incorpora `UserRole = 'CLIENT' | 'PROFESSIONAL'` en `src/types/auth.ts`. Se agrega la propiedad **opcional** `role?: UserRole` en `UserSession` y `LoginResponse`, ya que el endpoint real de autenticación del backend (`origin/dev`) aún no incluye este campo.
- **Adaptadores de Sesión**:
  - `toUserSession(response: LoginResponse)` asigna `role: response.role`.
  - `isUserSession(value: unknown)` acepta sesiones sin rol para garantizar retrocompatibilidad:
    ```ts
    typeof value.role === 'undefined' || value.role === 'CLIENT' || value.role === 'PROFESSIONAL'
    ```
    Esto previene que una recarga (`F5`) rompa la sesión activa de un usuario en el resto de la aplicación si el login no envió `role`.
- **Tratamiento de Sesiones sin Rol en Perfil**: Si un usuario con sesión iniciada pero sin `role` (`role === undefined`) intenta acceder a `/mi-perfil` o `/mi-perfil/editar` (o mediante las opciones correspondientes del menú del `Header`), la vista renderiza el aviso amigable:
  > *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"*
  acompañado de un botón de acción que ejecuta `logout()` y navega a `/login`.
- **Flujo de Registro**: `EstablishSessionInput` en `AuthContext.tsx` sí requiere y provee `role` explícito. El registro de cliente despacha `role: 'CLIENT'` y el de profesional `role: 'PROFESSIONAL'`.
- **Desarrollo y Testing**: No existe un mock de login. Para desarrollo local y pruebas manuales con `VITE_ENABLE_MOCK_API=true`, se documentan en `quickstart.md` dos snippets listos para inyectar en la consola del navegador (`al_toque_session` con `CLIENT` o `PROFESSIONAL`), permitiendo probar ambos flujos sin depender de la actualización del backend. Los tests unitarios y de integración simulan sesiones con ambos roles directamente en el contexto.

### 2. Extensión de Servicios Existentes (Decisión 2)
- En lugar de crear archivos paralelos, se extienden `src/services/clientProfile.ts` y `src/services/professionalService.ts`.
- `clientProfile.ts`:
  - El backend devuelve exactamente el mismo DTO para el perfil propio de cliente que para la consulta pública de la US 32. Por ende, se reutiliza el tipo `ClientProfile` de `src/types/clientProfile.ts` agregándole `phone?: string | null;` opcional.
  - `getMyProfile(): Promise<ClientProfile>` -> `GET /api/v1/clients/me/profile`.
  - `updateMyProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile>` -> `PATCH /api/v1/clients/me/profile`.
- `professionalService.ts`:
  - `getMyProfile(): Promise<ProfessionalProfileOwnResponse>` -> `GET /api/v1/professionals/me/profile`.
  - `updateMyProfile(payload: UpdateProfessionalProfileRequest): Promise<ProfessionalProfileOwnResponse>` -> `PATCH /api/v1/professionals/me/profile`.
  - `createCredential(payload: CreateCredentialRequest): Promise<CredentialResponseDTO>` -> `POST /api/v1/professionals/me/credentials`.
  - `uploadCredentialDocument(credentialId: string, file: File): Promise<CredentialResponseDTO>` -> `POST /api/v1/professionals/me/credentials/${id}/document` (multipart con timeout 60s).
  - `getCredentialDocument(publicId: string, credentialId: string): Promise<Blob>` -> `GET /api/v1/professionals/${publicId}/credentials/${credentialId}/document` (con `responseType: 'blob'`).
- No se crea un servicio de credenciales aparte para mantener la cohesión del dominio profesional.
- Implementaciones en memoria `clientProfile.mock.ts` y `professionalService.mock.ts` emulan la persistencia y validaciones sin backend.
  - **Compatibilidad con US 31**: `professionalService.mock.ts` implementa toda la interfaz `IProfessionalService`, cubriendo también el método `getProfessionalProfile(id)` utilizado por la ficha pública de la US 31 (devolviendo un perfil mock o delegando) para garantizar que la US 31 funcione sin errores en modo mock.

### 3. Tipos y DTOs Exactos al Backend (Decisión 3)
- Requests en `snake_case`:
  - `UpdateClientProfileRequest`: `full_name`, `phone`, `profile_photo_url`, `location_zone`.
  - `UpdateProfessionalProfileRequest`: `full_name`, `phone`, `profile_image_url`, `active`, `specialty_ids`.
  - Excepción backend: `CreateCredentialRequest` en `camelCase`: `type`, `title`, `issuer`, `licenseNumber`.
- Responses en `camelCase`:
  - `ClientProfile`: `clientId`, `fullName`, `phone` (opcional/nullable), `avatarUrl`, `approximateZone`, `memberSince`, etc. (reutilizado de `src/types/clientProfile.ts`).
  - `ProfessionalProfileOwnResponse`: `id`, `fullName`, `profileImageUrl`, `phone` (opcional/nullable), `active`, `trades`, `specialties`, `credentials`, `ratingSummary`, `recentReviews`, `portfolio`.
- `phone` en el perfil del profesional puede venir omitido o ausente en el JSON: la UI y los adaptadores mapean `response.phone ?? null` tratando la ausencia como "Sin completar".

### 4. Sincronización Inmediata de Sesión tras Guardar (Decisión 4)
- `AuthContext` expone `updateSessionUser(updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>)`.
- Tras un guardado exitoso en el formulario:
  - Cliente: mapea `response.fullName` a `fullName` y `response.avatarUrl` a `profilePhotoUrl`.
  - Profesional: mapea `response.fullName` a `fullName` y `response.profileImageUrl` a `profilePhotoUrl`.
- La función actualiza el estado de React y persiste la sesión en `localStorage` bajo `al_toque_session`. El `Header` y cualquier recarga de página reflejan los datos actualizados de inmediato.

### 5. Rutas, Guardias y Menú de Navegación (Decisión 5)
- **Rutas Nuevas**:
  - `/mi-perfil`: vista de perfil propio (renderiza la ficha de cliente o profesional según `user.role`).
  - `/mi-perfil/editar`: formulario de edición de datos (renderiza el formulario de cliente o profesional según `user.role`).
- **Guardias de Acceso (`ProtectedRoute`)**:
  - Sin sesión activa: redirige a `/login` (`replace: true`).
  - Con sesión pero `user.role` es `undefined`: renderiza la vista informativa *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"* con botón para cerrar sesión e ir a `/login`.
  - Con sesión pero rol no autorizado para la acción solicitada: presenta pantalla informativa con mensaje *"No tenés permiso para ver esta página"* sin exponer datos ajenos.
- **Menú de Usuario en `Header`**:
  - Al hacer clic sobre el avatar o nombre del usuario autenticado, despliega un menú flotante con:
    1. `"Mi perfil"` (`/mi-perfil`).
    2. `"Editar perfil"` (`/mi-perfil/editar`).
    3. `"Cerrar sesión"` (ejecuta `logout()`).
- **Nota sobre `/mi-portfolio`**: la ruta `/mi-portfolio` permanece intacta; su protección por guardia corresponde a una tarea posterior de la US 33 (ver Out of Scope).

### 6. Visor de Documentos Respaldatorios (Decisión 6)
- La descarga se ejecuta mediante `apiClient.get(url, { responseType: 'blob' })` transmitiendo el token Bearer del usuario autenticado.
- Se crea la URL de objeto con `URL.createObjectURL(blob)` y se almacena en el estado del visor modal (`DocumentViewerModal`).
- Se revoca obligatoriamente con `URL.revokeObjectURL` al desmontar el modal o cerrarlo para prevenir fugas de memoria.
- **Visualización accesible**:
  - PDFs: embebidos en `<iframe src={blobUrl} title="Documento respaldatorio" />` con opción de descarga accesible.
  - Imágenes (JPG/PNG): renderizadas en `<img src={blobUrl} alt="Comprobante de credencial" />`.
- **Mapeo de Error 404**: si el backend retorna 404 (documento inexistente o profesional inactivo), el visor captura el error y despliega *"El documento no está disponible"*.
- **Alerta de Testing**: jsdom no implementa `createObjectURL` ni `revokeObjectURL`. Se configuran stubs en `src/test/setup.ts` (`global.URL.createObjectURL = vi.fn(() => 'blob:mock-url')`).

### 7. Subida Multipart y Timeout Extendido (Decisión 7)
- `apiClient` tiene un timeout general de 10.000 ms. Para la carga de documentos de hasta 5 MB en conexiones estándar, `uploadCredentialDocument` fija un timeout específico de 60.000 ms (60 s).
- Se utiliza `FormData` fijando explícitamente el encabezado `Content-Type: multipart/form-data`, reutilizando el patrón validado en la US 33 para evitar que Axios serialice el payload como JSON.

### 8. Gestión Centralizada de Errores y Sesión Expirada (Decisión 8)
- El mapeo centralizado de errores y traducción a mensajes amigables reside en `src/utils/profileErrorMessages.ts`.
- Los errores devueltos por el servidor se procesan unificadamente:
  - 400: errores de validación (extrae `message`).
  - 401: sesión expirada o inválida; la capa de hooks/UI (`useMyClientProfile`, `useMyProfessionalProfile`, `useCredentialDocument`) captura el error, presenta *"Tu sesión ha expirado. Por favor, iniciá sesión nuevamente"* y llama a `logout()` de `AuthContext` para limpiar la sesión en memoria y `localStorage`.
  - 403: permisos denegados (*"No tenés permiso para ver esta página o gestionar este recurso"*).
  - 404: recurso no encontrado (*"El documento no está disponible"* en visor).
  - 413: archivo excedido (*"El archivo supera el tamaño máximo permitido de 5 MB"*).
  - 415: formato inválido (*"Formato no permitido. Solo se aceptan archivos PDF, JPG, JPEG o PNG"*).
  - 5xx / Fallo de red: *"No fue posible conectar con el servidor. Revisá tu conexión a internet"*.

### 9. Validaciones de Cliente con Límites de Contrato (Decisión 9)
En `src/utils/profileValidation.ts`:
- `full_name`: obligatorio, no blanco; máx. 255 (cliente) / máx. 150 (profesional).
- `phone`: opcional; máx. 30 caracteres.
- `profile_photo_url` / `profile_image_url`: opcional; máx. 512 (cliente) / máx. 500 (profesional); validación de URL válida.
- `location_zone`: opcional; máx. 150 caracteres.
- Credenciales:
  - `type`: obligatorio (`OFFICIAL_LICENSE`, `SWORN_STATEMENT`, `TECHNICAL_CERTIFICATION`).
  - `title`: obligatorio, no blanco; máx. 150 caracteres.
  - `issuer`: opcional; máx. 150 caracteres.
  - `licenseNumber`: opcional; máx. 100 caracteres.
- Comprobante documental: tamaño `<= 5 MB` (`5 * 1024 * 1024` bytes), formatos PDF, JPG, JPEG, PNG. Reutiliza la constante `MAX_FILE_SIZE_BYTES` de `portfolioValidation.ts`.
- Especialidades del profesional: mínimo 1 requerida. Confirmación previa antes de quitar una especialidad.

### 10. Fidelidad Visual y Sistema de Diseño (Decisión 10)
- Reutilización de `src/components/ui/Button.tsx`, estilos y tokens `--blue`, `--cyan`, `--ice`, `--ink`, `--muted`, `--line` definidos en `src/index.css` y clases Tailwind `brand-*`.
- Estructura y tarjetas basadas estrictamente en la referencia visual real `docs/ui-reference/AlToque_flujo_completo_v2.html`.
- Texto legal obligatorio idéntico en todos los bloques de credenciales: *"AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos"*.

### 11. Modificación de Pantallas Existentes y Regresión Protegida en US 31 (Decisión 11)
- `src/components/profile/CredentialsCard.tsx` se modifica para recibir opcionalmente `professionalPublicId?: string` y `onViewDocument?: (credentialId: string) => void`.
- `src/pages/ProfessionalProfilePage.tsx` se modifica para:
  - Alojar el componente `DocumentViewerModal` conectado con el hook `useCredentialDocument`.
  - Inspeccionar el rol de la sesión activa (`useAuth()`): pasa `professionalPublicId={profile.id}` y `onViewDocument` a `CredentialsCard` **únicamente cuando el usuario autenticado tiene `role === 'CLIENT'`**. Si no hay sesión o el usuario es profesional, no se pasan esas props.
- Si no se proveen (como en los tests preexistentes de `CredentialsCard.test.tsx`), el botón no se dibuja y el componente continúa pasando el 100% de las aserciones de la US 31 sin regresiones.

### 12. Estrategia de Tests y Verificación (Decisión 12)
- Tests unitarios y de componentes distribuidos colocalizadamente por dominio.
- Guía de verificación documentada en `quickstart.md` con escenarios manuales y comandos de CI.

---

## Risks & Mitigations

| Riesgo | Impacto | Mitigación |
| :--- | :--- | :--- |
| El backend en dev aún no devuelve `role` en login. | Ninguno para el resto de la app (no bloqueante); solo las vistas de perfil propio requieren rol. | `role` es opcional en `UserSession` y `LoginResponse`; `isUserSession` admite sesiones sin rol. En desarrollo y pruebas se inyectan sesiones mediante los snippets de consola o registro con `establishSession`. |
| Sesión previa en `localStorage` sin `role`. | Ningún fallo en el resto de la app; en vistas de perfil se solicita re-login. | La UI de perfil y edición detecta `role === undefined` y muestra *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"* con botón a `/login`. |
| Timeout de 10 s al subir archivos de 5 MB. | Aborto de subida en redes lentas. | Fijar `timeout: 60000` en la petición multipart de subida documental. |
| Fuga de memoria por Object URLs de Blob. | Degradación del rendimiento del navegador. | Revocación garantizada con `URL.revokeObjectURL(url)` en el `useEffect` de limpieza del visor. |
| Falta de soporte de `createObjectURL` en jsdom. | Suite de tests de visor rota. | Stubs globales configurados en `src/test/setup.ts`. |
| Regresión en tests existentes de US 31. | Fallo en build y pipeline. | Mantener props opcionales y el texto de disclaimer legal intacto en `CredentialsCard`. |

---

## Out of Scope

- Subida directa de archivo de foto de perfil (el backend actual solo acepta URL string).
- Consulta o agregado de nuevas especialidades desde un catálogo con IDs (el backend no expone catálogo de especialidades con UUIDs).
- Protección de la ruta existente `/mi-portfolio` (requiere refactor de la US 33; se registra como tarea de seguimiento).
- Almacenamiento de tokens en cookies HTTP-only (riesgo conocido de `localStorage`, fuera del alcance de la US 29).
- Volver a la ruta de origen tras el inicio de sesión (actualmente `LoginPage` siempre navega a `"/"` tras loguearse).
- Modificaciones en el repositorio backend.

---

## Complexity Tracking

> **Evaluación Constitucional**:
> 1. Se registra una nota respecto al Principio VI: la constitución cita `docs/ui-reference/base.html`, el cual no existe. Se audita contra `docs/ui-reference/AlToque_flujo_completo_v2.html` como la referencia visual base real. Se propone elevar una enmienda a la constitución en la gobernanza del proyecto.
> 2. No se incorporan dependencias externas ni librerías adicionales. Todas las decisiones técnicas adoptadas se apegan estrictamente a los Principios I a V de la Constitución AlToque.
