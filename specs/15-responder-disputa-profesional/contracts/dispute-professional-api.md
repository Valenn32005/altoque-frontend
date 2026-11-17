# Contract: API de Respuesta a Disputas por el Profesional

**Version**: 1.0.0
**Context**: Endpoints consumidos por `disputeService.real.ts`

---

## 1. Obtener Detalle de Disputa para el Profesional

- **Método**: `GET`
- **Ruta**: `/api/v1/professional/disputes/{disputeId}`
- **Headers**:
  - `Authorization: Bearer <token>`
- **Response 200 OK**:
```json
{
  "id": 87,
  "serviceRequestId": 2048,
  "serviceTitle": "Reparación de pérdida en cocina",
  "clientName": "Valentina Acosta",
  "clientReasonLabel": "El problema continúa",
  "clientDescription": "El problema continúa. La conexión vuelve a perder agua debajo de la pileta.",
  "clientPhotos": [
    {
      "id": 1,
      "fileUrl": "https://altoque.com/media/disputes/client_1.jpg",
      "fileName": "perdida_pileta.jpg",
      "contentType": "image/jpeg",
      "fileSizeBytes": 1500000,
      "createdAt": "2026-11-13T09:41:00Z"
    }
  ],
  "retainedAmount": 45000,
  "status": "OPEN",
  "createdAt": "2026-11-13T09:41:00Z",
  "deadlineAt": "2026-11-16T09:41:00Z",
  "isExpired": false,
  "professionalResponse": null
}
```

- **Response 403 Forbidden**: Si el usuario autenticado no es el profesional titular del servicio.
- **Response 404 Not Found**: Si la disputa no existe.

---

## 2. Presentar Evidencias y Descargo

- **Método**: `POST`
- **Ruta**: `/api/v1/professional/disputes/{disputeId}/evidence`
- **Headers**:
  - `Authorization: Bearer <token>`
  - `Content-Type: multipart/form-data`
- **Request Body (FormData)**:
  - `descargo`: `string` (texto de hasta 500 caracteres).
  - `photos`: `File[]` (de 1 a 10 archivos de imagen, máx. 5 MB c/u).
  - `chatLog`: `string` (opcional, hasta 1000 caracteres).
- **Response 201 Created / 200 OK**:
```json
{
  "id": 87,
  "serviceRequestId": 2048,
  "serviceTitle": "Reparación de pérdida en cocina",
  "clientName": "Valentina Acosta",
  "clientReasonLabel": "El problema continúa",
  "clientDescription": "El problema continúa. La conexión vuelve a perder agua debajo de la pileta.",
  "clientPhotos": [...],
  "retainedAmount": 45000,
  "status": "UNDER_MEDIATION",
  "createdAt": "2026-11-13T09:41:00Z",
  "deadlineAt": "2026-11-16T09:41:00Z",
  "isExpired": false,
  "professionalResponse": {
    "descargo": "Reemplacé el flexible y sellé la conexión. Antes de retirarme probé la instalación junto a la clienta y no había pérdidas. Adjunto fotos del antes y del después.",
    "photos": [
      {
        "id": 101,
        "fileUrl": "https://altoque.com/media/disputes/prof_1.jpg",
        "fileName": "antes_conexion.jpg",
        "contentType": "image/jpeg",
        "fileSizeBytes": 1677721,
        "label": "Foto previa",
        "createdAt": "2026-11-13T09:42:00Z"
      },
      {
        "id": 102,
        "fileUrl": "https://altoque.com/media/disputes/prof_2.jpg",
        "fileName": "despues_conexion.jpg",
        "contentType": "image/jpeg",
        "fileSizeBytes": 2202009,
        "label": "Foto posterior",
        "createdAt": "2026-11-13T09:42:00Z"
      }
    ],
    "chatLog": "12/11 · 11:15 · Nicolás: Probamos la conexión y quedó sin pérdidas.\n12/11 · 11:18 · Valentina: Gracias, voy a revisar que siga bien.",
    "submittedAt": "2026-11-13T09:42:00Z",
    "submittedOnTime": true
  }
}
```

- **Response 400 Bad Request**: Validación fallida (sin fotos, archivos muy pesados, texto que supera el límite).
- **Response 409 Conflict / 422 Unprocessable Entity**: Si el plazo de 72 horas ya venció (`isExpired === true`).
