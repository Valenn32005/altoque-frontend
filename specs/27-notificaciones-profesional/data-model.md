# Data Model: Notificaciones dentro de la app para Profesional (US-27)

## Entidades y Tipos TypeScript

### 1. Extensión de Tipos de Notificación (`src/types/notification.ts`)

```typescript
export type NotificationType =
  | 'QUOTATION_RECEIVED'
  | 'QUOTATION_ACCEPTED'
  | 'QUOTATION_REJECTED'
  | 'CHAT_MESSAGE'
  | 'SERVICE_REQUEST_OFFER'
  | 'REQUEST_STATUS_CHANGED'
  | 'SERVICE_REQUEST_COMPLETED'
  | 'PAYMENT_RELEASED'
  | 'URGENT_REQUEST_ALERT'; // US-27: Avisos urgentes en zona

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
  readonly requestTitle?: string | null;
  readonly professionalName?: string | null;
  readonly clientName?: string | null;
  readonly amount?: number | null;
  /** US-27: Marca y atributos de urgencia */
  readonly isUrgent?: boolean;
  readonly urgencyDistanceKm?: number | null;
  readonly targetUrl?: string | null;
}
```

### 2. Configuración de Filtros por Rol (`src/utils/notificationUtils.ts`)

Para clientes (US-26):
- Categorías: `['ALL', 'MESSAGES', 'QUOTES', 'REQUEST_STATUS', 'PAYMENTS']`

Para profesionales (US-27, según `docs/ui-reference/Us27.png`):
- Categorías: `['ALL', 'QUOTES', 'REQUEST_STATUS', 'PAYMENTS']`

### 3. Estados de Visualización en Tarjeta (`NotificationCard`)

| Tipo | Fondo | Icono | Etiqueta | Color de Punto |
| :--- | :--- | :--- | :--- | :--- |
| **Urgente (No leída)** | `bg-red-50/70` | `AlertTriangle` en círculo rojo (`bg-red-100 text-red-600`) | `URGENTE` (`bg-rose-100 text-rose-600`) | Rojo (`bg-red-500`) |
| **Cotización Aceptada (No leída)** | `bg-blue-50/70` | `CheckCircle2` en círculo azul (`bg-blue-100 text-blue-600`) | - | Azul (`bg-blue-600`) |
| **Pago Liberado (Leída)** | `bg-white` | `DollarSign` en círculo azul suave (`bg-blue-50 text-blue-600`) | - | Ninguno |
| **Estándar Leída** | `bg-white` | Según categoría | - | Ninguno |
