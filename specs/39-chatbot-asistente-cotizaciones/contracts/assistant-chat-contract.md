# Contract: Assistant Chat API

## Endpoint

`POST /api/v1/clients/me/service-requests/{requestId}/assistant/chat`

### Request Headers
- `Content-Type: application/json`
- `Authorization: Bearer <jwt-token>`

### Path Parameters
- `requestId` (number, required): ID de la solicitud de servicio perteneciente al cliente autenticado.

### Request Body (JSON)
```json
{
  "message": "Recomendame la opción más económica con documentación verificada",
  "conversationHistory": [
    {
      "role": "user",
      "content": "Hola, ¿cuántas cotizaciones tengo?"
    },
    {
      "role": "assistant",
      "content": "Tenés 3 cotizaciones recibidas para tu solicitud."
    }
  ]
}
```

### Response 200 OK
```json
{
  "reply": "Te recomiendo la propuesta de Juan Pérez. Es la opción más accesible que cuenta con toda su documentación y seguro de accidentes al día.",
  "quotationCards": [
    {
      "quotationId": 142,
      "professionalName": "Juan Pérez",
      "amount": 45000.00,
      "estimatedDays": 2,
      "rating": 4.8,
      "hasDocumentation": true
    }
  ]
}
```

### Response 200 OK (Sin tarjetas de cotización)
```json
{
  "reply": "Entendido. Si querés evaluar propuestas por urgencia o por zona de cobertura avisame y filtramos.",
  "quotationCards": []
}
```

### Response 400 Bad Request
```json
{
  "timestamp": "2026-11-14T02:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "El mensaje no puede estar vacío",
  "path": "/api/v1/clients/me/service-requests/10/assistant/chat"
}
```

### Response 401 / 403 Forbidden
```json
{
  "timestamp": "2026-11-14T02:00:00Z",
  "status": 403,
  "error": "Forbidden",
  "message": "Acceso restringido a clientes dueños de la solicitud",
  "path": "/api/v1/clients/me/service-requests/10/assistant/chat"
}
```

### Response 503 Service Unavailable
```json
{
  "timestamp": "2026-11-14T02:00:00Z",
  "status": 503,
  "error": "Service Unavailable",
  "message": "El modelo de asistencia no está disponible temporalmente",
  "path": "/api/v1/clients/me/service-requests/10/assistant/chat"
}
```
