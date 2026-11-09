# Contract: Notifications API & Frontend Interface (US-26)

**Feature**: `26-notificaciones-cliente` | **Date**: 2026-11-09

## REST API Endpoints

### 1. List Notifications
`GET /api/v1/notifications`

**Response `200 OK`**:
```json
[
  {
    "id": 101,
    "type": "QUOTATION_RECEIVED",
    "title": "Paula B. te envió una cotización de $80.000",
    "message": "Presupuesto detallado para reparación",
    "quotationId": 45,
    "serviceRequestId": 12,
    "conversationId": 7,
    "requestTitle": "Cerradura rota",
    "professionalName": "Paula B.",
    "amount": 80000,
    "readAt": null,
    "createdAt": "2026-11-09T00:20:00.000Z"
  },
  {
    "id": 102,
    "type": "CHAT_MESSAGE",
    "title": "Paula B.: ¿Puedo pasar mañana a la mañana?",
    "message": "¿Puedo pasar mañana a la mañana?",
    "quotationId": null,
    "serviceRequestId": 12,
    "conversationId": 7,
    "requestTitle": "Cerradura rota",
    "professionalName": "Paula B.",
    "readAt": null,
    "createdAt": "2026-11-08T22:30:00.000Z"
  },
  {
    "id": 103,
    "type": "SERVICE_REQUEST_COMPLETED",
    "title": "Paula B. marcó el trabajo como finalizado",
    "message": "El trabajo fue completado satisfactoriamente.",
    "quotationId": null,
    "serviceRequestId": 9,
    "conversationId": null,
    "requestTitle": "Cambio de cerradura",
    "professionalName": "Paula B.",
    "readAt": "2026-11-08T00:00:00.000Z",
    "createdAt": "2026-11-07T18:00:00.000Z"
  }
]
```

### 2. Mark Single Notification as Read
`POST /api/v1/notifications/{id}/read`

**Response `200 OK`**:
```json
{
  "id": 101,
  "type": "QUOTATION_RECEIVED",
  "title": "Paula B. te envió una cotización de $80.000",
  "message": "Presupuesto detallado para reparación",
  "quotationId": 45,
  "serviceRequestId": 12,
  "conversationId": 7,
  "requestTitle": "Cerradura rota",
  "professionalName": "Paula B.",
  "amount": 80000,
  "readAt": "2026-11-09T00:46:00.000Z",
  "createdAt": "2026-11-09T00:20:00.000Z"
}
```

### 3. Mark All Notifications as Read
`POST /api/v1/notifications/read-all`

**Response `200 OK`**:
```json
{
  "unreadCount": 0
}
```

---

## Realtime SSE Events (US 16 / US 26)

### Event: `notification`
Stream: `GET /api/v1/chat/stream` (SSE)
```json
{
  "type": "notification",
  "payload": {
    "id": 104,
    "type": "QUOTATION_RECEIVED",
    "title": "Paula B. te envió una cotización de $80.000",
    "message": "Presupuesto recibido",
    "quotationId": 46,
    "serviceRequestId": 12,
    "conversationId": 7,
    "requestTitle": "Cerradura rota",
    "professionalName": "Paula B.",
    "amount": 80000,
    "readAt": null,
    "createdAt": "2026-11-09T00:46:00.000Z"
  }
}
```

---

## UI Component Contract

### `NotificationPopoverProps`
```typescript
export interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: readonly AppNotification[];
  unreadCount: number;
  onMarkRead: (id: number) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onNavigateToAll: () => void;
}
```

### `NotificationDemoBarProps`
```typescript
export interface NotificationDemoBarProps {
  onSimulate: (type: 'quote' | 'completed' | 'chat' | 'payment') => void;
  onReset: () => void;
}
```
