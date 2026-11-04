# API Contracts: US 35 - Reporte de Usuarios y Moderación Administrativa

## 1. `POST /api/v1/reports`
Crea un nuevo reporte contra un usuario de la plataforma.

- **Autenticación**: Obligatoria (`ROLE_CLIENT` o `ROLE_PROFESSIONAL`).
- **Content-Type**: `multipart/form-data`
- **Parámetros**:
  - `reportedClientId` (Long, opcional): ID de usuario cliente.
  - `reportedProfessionalId` (UUID, opcional): PublicId de usuario profesional.
  - *Restricción*: Exactamente uno de los dos debe estar presente.
  - `reasons` (List<String> / múltiples valores): Lista de motivos (`COMPORTAMIENTO_INADECUADO`, `INCUMPLIMIENTO`, `FRAUDE`, `OTRO`). Al menos 1 requerido.
  - `description` (String, opcional, máx. 1000 caracteres): Obligatorio si `reasons` incluye `OTRO`.
  - `files` (MultipartFile[], opcional): Hasta 5 imágenes (`.jpg`, `.jpeg`, `.png`, máx. 5 MB c/u).

### Respuesta Exitosa (201 Created)
```json
{
  "id": 1,
  "reporterId": 12,
  "reportedUserId": 45,
  "status": "PENDIENTE",
  "reasons": ["FRAUDE", "COMPORTAMIENTO_INADECUADO"],
  "description": "El usuario solicitó transferencias por fuera de la plataforma.",
  "evidenceCount": 2,
  "createdAt": "2026-11-02T23:00:00Z"
}
```

### Respuestas de Error
- **400 Bad Request** (`INVALID_REPORT_TARGET`): Se omitieron ambos identificadores o se enviaron ambos.
- **400 Bad Request** (`CANNOT_REPORT_SELF`): El usuario autenticado intenta reportarse a sí mismo.
- **400 Bad Request** (`DESCRIPTION_REQUIRED_FOR_OTHER`): Se seleccionó la causa `OTRO` sin descripción.
- **400 Bad Request** (`INVALID_IMAGE_FORMAT` / `IMAGE_TOO_LARGE`): Archivo no es imagen JPG/PNG o excede 5 MB.
- **404 Not Found** (`USER_NOT_FOUND`): El usuario cliente o profesional no existe.
- **409 Conflict** (`REPORT_ALREADY_EXISTS`): Ya existe un reporte activo previo entre el reportante y el reportado.

---

## 2. `GET /api/v1/admin/dashboard/summary`
Retorna métricas operativas resumidas para el panel de administración.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).

### Respuesta Exitosa (200 OK)
```json
{
  "totalClients": 150,
  "totalProfessionals": 85,
  "pendingReports": 12
}
```

---

## 3. `GET /api/v1/admin/reports`
Retorna el listado paginado de reportes con filtro opcional por estado.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).
- **Query Params**:
  - `status` (String, opcional): `PENDIENTE`, `REVISADO`, `DESESTIMADO`.
  - `page` (Integer, default 0).
  - `size` (Integer, default 20).

### Respuesta Exitosa (200 OK)
```json
{
  "content": [
    {
      "id": 1,
      "reporter": {
        "id": 12,
        "fullName": "Juan Perez",
        "email": "juan@example.com"
      },
      "reportedUser": {
        "id": 45,
        "fullName": "Carlos Lopez",
        "email": "carlos@example.com",
        "role": "PROFESSIONAL",
        "professionalPublicId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"
      },
      "status": "PENDIENTE",
      "reasons": ["FRAUDE"],
      "createdAt": "2026-11-02T22:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1
}
```

---

## 4. `GET /api/v1/admin/reports/{id}`
Detalle completo de un reporte con URLs seguras para acceder a sus evidencias.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).

### Respuesta Exitosa (200 OK)
```json
{
  "id": 1,
  "reporter": {
    "id": 12,
    "fullName": "Juan Perez",
    "email": "juan@example.com"
  },
  "reportedUser": {
    "id": 45,
    "fullName": "Carlos Lopez",
    "email": "carlos@example.com",
    "role": "PROFESSIONAL",
    "professionalPublicId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"
  },
  "activeSanction": {
    "id": 5,
    "sanctionType": "RESTRICCION",
    "endsAt": "2026-12-17T23:15:00Z"
  },
  "status": "PENDIENTE",
  "reasons": ["FRAUDE"],
  "description": "Detalle explicativo...",
  "evidences": [
    {
      "id": 10,
      "originalFilename": "captura_chat.png",
      "mimeType": "image/png",
      "fileSize": 154200,
      "downloadUrl": "/api/v1/admin/reports/1/evidences/10"
    }
  ],
  "createdAt": "2026-11-02T22:00:00Z"
}
```
*(Nota: `reportedUser.professionalPublicId` es el UUID público del perfil profesional asociado, o `null` si la cuenta no tiene perfil profesional)*

---

## 5. `GET /api/v1/admin/reports/{reportId}/evidences/{evidenceId}`
Descarga segura de una imagen de evidencia.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).
- **Respuesta Exitosa (200 OK)**: Archivo binario con encabezados `Content-Type: image/jpeg` o `image/png`.
- **403 Forbidden**: Si el usuario no es `ADMIN`.
- **404 Not Found**: Si el reporte o la evidencia no existen.

---

## 6. `PATCH /api/v1/admin/reports/{id}/status`
Actualiza el estado de un reporte.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).
- **Body**:
```json
{
  "status": "REVISADO"
}
```
*(Valores válidos: `REVISADO`, `DESESTIMADO`)*

### Respuesta Exitosa (200 OK)
```json
{
  "id": 1,
  "status": "REVISADO",
  "updatedAt": "2026-11-02T23:15:00Z"
}
```

---

## 7. `POST /api/v1/admin/users/{userId}/sanctions`
Aplica una sanción a la cuenta de un usuario.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).
- **Body**:
```json
{
  "sanctionType": "RESTRICCION",
  "reason": "Comportamiento abusivo recurrente",
  "originReportId": 1,
  "durationYears": 0,
  "durationMonths": 1,
  "durationDays": 15
}
```
*(Para `sanctionType = "BAN"`, los campos de duración se omiten; para `"RESTRICCION"`, al menos uno debe ser mayor a 0)*

### Respuesta Exitosa (201 Created)
```json
{
  "id": 5,
  "userId": 45,
  "adminId": 2,
  "originReportId": 1,
  "sanctionType": "RESTRICCION",
  "reason": "Comportamiento abusivo recurrente",
  "endsAt": "2026-12-17T23:15:00Z",
  "createdAt": "2026-11-02T23:15:00Z",
  "revokedAt": null
}
```

### Respuestas de Error
- **400 Bad Request** (`CANNOT_SANCTION_SELF`): Si el admin intenta sancionarse a sí mismo.
- **400 Bad Request** (`INVALID_SANCTION_DURATION`): Si en una restricción la duración es 0 o negativa.
- **403 Forbidden** (`CANNOT_SANCTION_ADMIN`): Si se intenta sancionar a otra cuenta con rol `ADMIN`.
- **404 Not Found** (`USER_NOT_FOUND`): Si el usuario no existe.

---

## 8. `POST /api/v1/admin/sanctions/{id}/revoke`
Revoca anticipadamente una sanción activa.

- **Autenticación**: Obligatoria (`ROLE_ADMIN`).

### Respuesta Exitosa (200 OK)
```json
{
  "id": 5,
  "userId": 45,
  "sanctionType": "RESTRICCION",
  "revokedAt": "2026-11-02T23:20:00Z",
  "revokedBy": 2
}
```

---

## 9. Contratos de Error de Sanción (403 Forbidden)
Emitidos en `POST /api/v1/login`, `POST /api/v1/login/google` y en cualquier request autenticado interceptado por el filtro:

### Para cuenta con `BAN` activo:
```json
{
  "code": "ACCOUNT_BANNED",
  "message": "Tu cuenta ha sido suspendida permanentemente por un administrador."
}
```

### Para cuenta con `RESTRICCION` activa:
```json
{
  "code": "ACCOUNT_RESTRICTED",
  "message": "Tu cuenta se encuentra temporalmente restringida.",
  "endsAt": "2026-12-17T23:15:00Z"
}
```
