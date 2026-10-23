# Data Model & Interfaces: US 18 - Cancelar Solicitud

## 1. Tipos (`src/types/solicitud.ts`)

```typescript
export type ServiceRequestStatus =
  | 'OPEN'
  | 'IN_QUOTATION'
  | 'HIRED'
  | 'COMPLETED'
  | 'CANCELLED';

export type ServiceRequestCancelReason =
  | 'NO_LONGER_NEEDED'
  | 'FOUND_OTHER_PROFESSIONAL'
  | 'DELAYED_QUOTES'
  | 'BUDGET_TOO_HIGH'
  | 'OTHER';

export const CANCEL_REASON_OPTIONS: readonly {
  readonly value: ServiceRequestCancelReason;
  readonly label: string;
}[] = [
  { value: 'NO_LONGER_NEEDED', label: 'Ya no necesito el servicio' },
  { value: 'FOUND_OTHER_PROFESSIONAL', label: 'Encontré un profesional por otro medio' },
  { value: 'DELAYED_QUOTES', label: 'Demora en recibir cotizaciones' },
  { value: 'BUDGET_TOO_HIGH', label: 'El presupuesto fue muy alto' },
  { value: 'OTHER', label: 'Otro motivo' },
];

export interface ServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly status: ServiceRequestStatus;
  readonly photos: readonly ServiceRequestPhoto[];
  readonly createdAt: string;
  /** US 18: motivo de la cancelación; null si no está cancelada. */
  readonly cancelReason: ServiceRequestCancelReason | null;
  /** US 18: instante de la cancelación; null si no está cancelada. */
  readonly cancelledAt: string | null;
}
```

## 2. Modelo de estados cancelables

| Estado | ¿Cancelable? | Comportamiento del listado |
|---|---|---|
| `OPEN` | Sí | Botón Cancelar habilitado |
| `IN_QUOTATION` | Sí | Botón Cancelar habilitado |
| `HIRED` | No | Botón deshabilitado + `title` explicativo |
| `COMPLETED` | No | Botón deshabilitado + `title` explicativo |
| `CANCELLED` | No | Botón deshabilitado + `title` explicativo |

```typescript
// src/utils/solicitudStatus.ts — espejo de ServiceRequestServiceImpl.NON_EDITABLE_STATUSES
export const NON_CANCELABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'HIRED',
  'COMPLETED',
  'CANCELLED',
];

export function isCancelableStatus(status: ServiceRequestStatus): boolean {
  return !NON_CANCELABLE_STATUSES.includes(status);
}
```

## 3. Estado reactivo del diálogo y del hook

```typescript
// CancelSolicitudDialog
type SelectedReason = ServiceRequestCancelReason | null;

// useCancelSolicitud
type CancelSolicitudStatus = 'idle' | 'submitting' | 'success' | 'error';

interface UseCancelSolicitudResult {
  readonly status: CancelSolicitudStatus;
  readonly error: ServiceRequestUiError | null;
  readonly cancelled: ServiceRequest | null;
  readonly cancel: (
    requestId: number,
    reason: ServiceRequestCancelReason,
  ) => Promise<boolean>;
}

// MisSolicitudesPage
const [targetToCancel, setTargetToCancel] = useState<ServiceRequest | null>(null);
```

## 4. Modelo de error

`ServiceRequestApiError` con el catálogo compartido con US 5/17:

```typescript
export type ServiceRequestErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT'
  | 'FILE_TOO_LARGE' | 'INVALID_FORMAT' | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR' | 'SERVER_ERROR' | 'UNKNOWN';
```

Mapeo por HTTP: 400 → `VALIDATION_ERROR`, 401 → `UNAUTHORIZED`, 403 → `FORBIDDEN`, 404 → `NOT_FOUND`, 409 → `CONFLICT`, 413 → `FILE_TOO_LARGE`, 415 → `INVALID_FORMAT`, red → `NETWORK_ERROR`, ≥500 → `SERVER_ERROR`. El `message` del cuerpo de error del backend tiene prioridad sobre los mensajes por defecto.

## 5. Flujo de datos

```
MisSolicitudesPage (targetToCancel)
  → CancelSolicitudDialog (motivo seleccionado)
  → useCancelSolicitud.cancel(id, reason)      [isSubmittingRef: anti-doble-envío]
  → solicitudService.cancel(id, reason)        [JSON: { cancel_reason }]
  → POST /api/v1/clients/me/service-requests/{id}/cancel
  → ServiceRequest (status CANCELLED + cancelReason + cancelledAt)
  → cierre del diálogo + reload() de useMisSolicitudes
  → badge Cancelada + "Cancelada por: ..." + alert "Solicitud cancelada"
```
