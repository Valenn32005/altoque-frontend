# Contracts: Notificaciones para Profesional (US-27)

## API Endpoints (Backend REST)

### 1. Listar notificaciones
- **Endpoint**: `GET /api/v1/notifications`
- **Headers**: `Authorization: Bearer <jwt_token>`
- **Response Status**: `200 OK`
- **Response Body**:
```json
[
  {
    "id": 1,
    "type": "URGENT_REQUEST_ALERT",
    "title": "Urgencia: persona bloqueada fuera de su casa, a 2 km",
    "message": "Solicitud urgente en tu zona de cobertura.",
    "quotationId": null,
    "serviceRequestId": 701,
    "conversationId": null,
    "requestTitle": "Apertura de puerta",
    "professionalName": null,
    "clientName": null,
    "amount": null,
    "isUrgent": true,
    "urgencyDistanceKm": 2.0,
    "readAt": null,
    "createdAt": "2026-11-09T03:16:00Z"
  },
  {
    "id": 2,
    "type": "QUOTATION_ACCEPTED",
    "title": "José Carlos S. aceptó tu cotización de $80.000",
    "message": "El cliente ha aceptado el presupuesto propuesto.",
    "quotationId": 305,
    "serviceRequestId": 702,
    "conversationId": null,
    "requestTitle": "Cerradura rota",
    "professionalName": null,
    "clientName": "José Carlos S.",
    "amount": 80000,
    "isUrgent": false,
    "urgencyDistanceKm": null,
    "readAt": null,
    "createdAt": "2026-11-09T01:23:00Z"
  },
  {
    "id": 3,
    "type": "PAYMENT_RELEASED",
    "title": "Se liberó tu pago de $45.000",
    "message": "El pago por el servicio finalizado ya está acreditado.",
    "quotationId": 298,
    "serviceRequestId": 650,
    "conversationId": null,
    "requestTitle": "Cambio de cerradura",
    "professionalName": null,
    "clientName": null,
    "amount": 45000,
    "isUrgent": false,
    "urgencyDistanceKm": null,
    "readAt": "2026-11-08T03:23:00Z",
    "createdAt": "2026-11-08T03:23:00Z"
  }
]
```

### 2. Marcar una notificación como leída
- **Endpoint**: `POST /api/v1/notifications/{id}/read`
- **Headers**: `Authorization: Bearer <jwt_token>`
- **Response Status**: `200 OK`

### 3. Marcar todas como leídas
- **Endpoint**: `POST /api/v1/notifications/read-all`
- **Headers**: `Authorization: Bearer <jwt_token>`
- **Response Status**: `200 OK`
