# Data Model: Notificaciones dentro de la app para Cliente (US-26)

**Feature**: `26-notificaciones-cliente` | **Date**: 2026-11-09

## Entities

### 1. AppNotification
Representa un aviso o notificación individual generada por un evento de la plataforma para el usuario cliente.

```typescript
export type NotificationType =
  | 'QUOTATION_RECEIVED'
  | 'QUOTATION_ACCEPTED'
  | 'QUOTATION_REJECTED'
  | 'CHAT_MESSAGE'
  | 'SERVICE_REQUEST_OFFER'
  | 'REQUEST_STATUS_CHANGED'
  | 'SERVICE_REQUEST_COMPLETED'
  | 'PAYMENT_RELEASED';

export type NotificationCategory =
  | 'ALL'
  | 'MESSAGES'
  | 'QUOTES'
  | 'REQUEST_STATUS'
  | 'PAYMENTS';

export interface AppNotification {
  readonly id: number;
  readonly type: NotificationType | string;
  readonly title: string;
  readonly message: string;
  readonly quotationId: number | null;
  readonly serviceRequestId: number | null;
  readonly conversationId: number | null;
  readonly readAt: string | null;
  readonly createdAt: string;
  /** Metadatos contextuales extendidos para US-26 */
  readonly requestTitle?: string | null;
  readonly professionalName?: string | null;
  readonly amount?: number | null;
}
```

### 2. NotificationCategoryFilter
Define los estados de los filtros y contadores de notificaciones no leídas en la interfaz.

```typescript
export interface NotificationCategoryCount {
  readonly category: NotificationCategory;
  readonly label: string;
  readonly unreadCount: number;
}
```

### 3. NotificationStateTransitions (Máquina de estados de lectura)

```
[ Estado Inicial: No leída (readAt === null) ]
        │
        ├─ Evento: "Click en notificación" ──────> [ Sincroniza API markRead(id) ] ─> [ Estado: Leída (readAt !== null) ]
        │
        └─ Evento: "Marcar todas como leídas" ───> [ Sincroniza API markAllRead() ] ─> [ Todas las notificaciones: Leídas ]
```

### 4. Categorization Mapping (Reglas de clasificación)

| NotificationType | NotificationCategory | Icono Representativo |
|---|---|---|
| `CHAT_MESSAGE` | `MESSAGES` | `MessageCircle` (verde) |
| `QUOTATION_RECEIVED`, `QUOTATION_ACCEPTED`, `QUOTATION_REJECTED` | `QUOTES` | `FileText` (verde bosque / esmeralda) |
| `REQUEST_STATUS_CHANGED`, `SERVICE_REQUEST_COMPLETED` | `REQUEST_STATUS` | `CheckCircle2` (verde) |
| `PAYMENT_RELEASED` | `PAYMENTS` | `CreditCard` o `Coins` |
| `SERVICE_REQUEST_OFFER` | `QUOTES` | `Briefcase` |
