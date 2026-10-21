# Data Model: Edición del Perfil de Usuario (US 29)

Este documento detalla el modelo de datos, estructuras DTO, contratos de validación y estados de UI para la funcionalidad de edición y consulta de perfiles propios y documentación respaldatoria.

---

## 1. Entidades de Dominio y Sesión

### 1.1 `UserSession` (Actualizado con Rol Opcional)
Almacenado en `localStorage` bajo la clave `al_toque_session`.

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | `number` | Sí | Identificador numérico del usuario. |
| `fullName` | `string` | Sí | Nombre completo del usuario. |
| `email` | `string` | Sí | Correo electrónico de acceso. |
| `role` | `'CLIENT' \| 'PROFESSIONAL' \| undefined` | **No (opcional)** | Rol del usuario en la plataforma. Opcional porque el backend en `origin/dev` no lo incluye aún en `LoginResponse`. Si es `undefined`, el resto de la app funciona pero las vistas de perfil piden re-login. El registro (`establishSession`) sí lo provee explícito. |
| `profilePhotoUrl` | `string \| null` | No | URL del avatar o foto de perfil. |
| `token` | `string` | Sí | Token JWT de autenticación para cabecera Bearer. |
| `authenticatedAt` | `number` | Sí | Timestamp en milisegundos de inicio de sesión. |

---

## 2. DTOs de Cliente (Fuente: Backend Real / FR-003, FR-004)

### 2.1 `UpdateClientProfileRequest` (Payload PATCH)
Nombres de campo en `snake_case`.

| Campo | Tipo | Max | Regla de Validación | Convención Backend |
| :--- | :--- | :---: | :--- | :--- |
| `full_name` | `string \| null` | 255 | Obligatorio si se envía. No puede quedar vacío ni con puros espacios. | `null` conserva el actual; texto actualiza; vacío (`""`) rechaza con 400. |
| `phone` | `string \| null` | 30 | Opcional. Formato telefónico básico. | `null` conserva; `""` limpia el campo (guarda null); texto actualiza. |
| `profile_photo_url` | `string \| null` | 512 | Opcional. URL HTTP/HTTPS válida. | `null` conserva; `""` limpia el campo; texto actualiza. |
| `location_zone` | `string \| null` | 150 | Opcional. Texto descriptivo de zona (ej. "Palermo, CABA"). | `null` conserva; `""` limpia el campo; texto actualiza. |

### 2.2 `ClientProfile` (Reutilizado de `src/types/clientProfile.ts` con `phone` opcional)
El backend devuelve el mismo DTO tanto para la consulta pública por profesionales (US 32) como para la consulta del perfil propio. Nombres de propiedad en `camelCase`.

| Propiedad | Tipo | Nullable | Descripción |
| :--- | :--- | :---: | :--- |
| `clientId` | `number` | No | Identificador numérico del cliente. |
| `fullName` | `string` | No | Nombre completo registrado. |
| `avatarUrl` | `string \| null` | Sí | URL del avatar del cliente. |
| `phone` | `string \| null` | Sí | Teléfono personal del cliente (incorporado como opcional/nullable). |
| `approximateZone` | `string \| null` | Sí | Zona geográfica aproximada declarada. |
| `memberSince` | `string` | No | Fecha de registro en formato ISO 8601. |
| `averageRating` | `number` | No | Promedio general de calificaciones recibidas (0 a 5). |
| `totalReviewsCount` | `number` | No | Total de opiniones recibidas. |
| `totalRequestsCount` | `number` | No | Cantidad de solicitudes publicadas. |
| `completedHiringsCount` | `number` | No | Cantidad de contrataciones finalizadas exitosamente. |
| `reviews` | `ClientReview[]` | No | Historial de reseñas de profesionales. |

---

## 3. DTOs de Profesional (Fuente: Backend Real / FR-006, FR-007, FR-011)

### 3.1 `UpdateProfessionalProfileRequest` (Payload PATCH)
Nombres de campo en `snake_case`.

| Campo | Tipo | Max | Regla de Validación | Convención Backend |
| :--- | :--- | :---: | :--- | :--- |
| `full_name` | `string \| null` | 150 | Obligatorio si se envía. No puede quedar vacío ni con espacios. | `null` conserva el actual; texto actualiza; vacío (`""`) rechaza con 400. |
| `phone` | `string \| null` | 30 | Opcional. Formato telefónico básico. | `null` conserva; `""` limpia el campo; texto actualiza. |
| `profile_image_url` | `string \| null` | 500 | Opcional. URL HTTP/HTTPS válida. | `null` conserva; `""` limpia el campo; texto actualiza. |
| `active` | `boolean \| null` | - | Booleano de disponibilidad operativa. | `null` conserva el estado actual. |
| `specialty_ids` | `string[] \| null` | - | Lista de UUIDs de especialidades seleccionadas. | `null` conserva; `[]` vacío rechaza con 400 (debe haber al menos 1). |

### 3.2 `ProfessionalProfileOwnResponse` (Response GET / PATCH)
Nombres de propiedad en `camelCase`.

| Propiedad | Tipo | Nullable / Ausente | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | `string` | No | UUID del profesional. |
| `fullName` | `string` | No | Nombre completo. |
| `profileImageUrl` | `string \| null` | Sí | URL de fotografía de perfil. |
| `phone` | `string \| null` | **Puede venir ausente** | Teléfono de contacto (solo en perfil propio). Si falta, se trata como sin completar. |
| `active` | `boolean` | No | Disponibilidad operativa para recibir pedidos. |
| `trades` | `Trade[]` | No | Oficios asignados (`{ id, name, iconUrl }`). |
| `specialties` | `Specialty[]` | No | Especialidades técnicas del profesional (`{ id, tradeName, name }`). |
| `credentials` | `Credential[]` | No | Credenciales declaradas (`{ id, type, title, issuer, licenseNumber, isVerified }`). |
| `ratingSummary` | `RatingSummary` | No | Resumen de reputación (promedio y total de opiniones). |
| `recentReviews` | `Review[]` | No | Listado cronológico de opiniones recibidas. |
| `portfolio` | `PortfolioItem[]` | No | Galería de proyectos anteriores (`title` nullable). |

### 3.3 Credenciales Técnicas
- **`CreateCredentialRequest`** (Payload `POST /api/v1/professionals/me/credentials`):
  - `type`: `'OFFICIAL_LICENSE' | 'SWORN_STATEMENT' | 'TECHNICAL_CERTIFICATION'` (requerido).
  - `title`: `string` (requerido, máx. 150 caracteres, no vacío).
  - `issuer`: `string | null` (opcional, máx. 150 caracteres).
  - `licenseNumber`: `string | null` (opcional, máx. 100 caracteres; nota: en camelCase en backend).
- **`CredentialResponseDTO`** (Response `POST credentials` y `POST document`):
  - `id`: `string` (UUID).
  - `type`: `string`.
  - `title`: `string`.
  - `issuer`: `string | null`.
  - `licenseNumber`: `string | null`.
  - `status`: `string` (inicialmente `'PENDING'`).
  - `documentUrl`: `string | null`.

---

## 4. Validación de Archivos Documentales (FR-012, FR-013)

| Parámetro | Regla | Mensaje de Error en Cliente |
| :--- | :--- | :--- |
| **Tamaño Máximo** | `<= 5.242.880` bytes (5 MB). | *"El archivo supera el tamaño máximo permitido de 5 MB."* |
| **Extensiones Permitidas** | `.pdf`, `.jpg`, `.jpeg`, `.png` (case-insensitive). | *"Formato no válido. Solo se admiten archivos PDF, JPG, JPEG o PNG."* |
| **MIME Types Permitidos** | `application/pdf`, `image/jpeg`, `image/png`. | *"Formato no válido. Solo se admiten archivos PDF, JPG, JPEG o PNG."* |
| **Archivo Vacío** | `size > 0`. | *"Seleccioná un archivo no vacío."* |

---

## 5. Mapeo de Errores HTTP a Códigos de Dominio

| HTTP Status | Código de Error Interno | Mensaje Visual al Usuario |
| :---: | :--- | :--- |
| **400** | `VALIDATION_ERROR` | `message` provisto por backend o *"Revisá los datos ingresados."* |
| **401** | `UNAUTHORIZED` | *"Tu sesión ha expirado. Por favor, iniciá sesión nuevamente."* |
| **403** | `FORBIDDEN` | *"No tenés permiso para ver esta página o gestionar este recurso."* |
| **404** | `NOT_FOUND` | En visor de documentos: *"El documento no está disponible."* En perfil: *"Perfil no encontrado."* |
| **413** | `FILE_TOO_LARGE` | *"El archivo supera el límite máximo de 5 MB."* |
| **415** | `INVALID_FORMAT` | *"Formato no permitido. Solo se aceptan archivos PDF, JPG, JPEG o PNG."* |
| **5xx / Red** | `NETWORK_ERROR` | *"No fue posible conectar con el servidor. Revisá tu conexión o intentá más tarde."* |

---

## 6. Estados de UI (FR-025)

```ts
export interface FormUIState<T> {
  readonly isFetching: boolean;      // Obteniendo datos iniciales
  readonly isSubmitting: boolean;    // Guardando datos (botón bloqueado)
  readonly data: T | null;           // Datos actuales
  readonly successMessage: string | null; // Notificación temporal de éxito
  readonly errorMessage: string | null;   // Mensaje de error visible
}

export interface DocumentViewerState {
  readonly isOpen: boolean;
  readonly isLoading: boolean;
  readonly blobUrl: string | null;
  readonly mimeType: string | null;
  readonly errorMessage: string | null;
}
```
