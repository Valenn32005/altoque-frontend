# UI & Service Contracts: Cancelar Solicitud (US 18)

Contratos de TypeScript de la capa de servicios, hooks, componentes y página para la baja de solicitudes activas del cliente.

---

## 1. Types (`src/types/solicitud.ts`)

```typescript
export type ServiceRequestCancelReason =
  | 'NO_LONGER_NEEDED'
  | 'FOUND_OTHER_PROFESSIONAL'
  | 'DELAYED_QUOTES'
  | 'BUDGET_TOO_HIGH'
  | 'OTHER';

export const CANCEL_REASON_OPTIONS: readonly {
  readonly value: ServiceRequestCancelReason;
  readonly label: string;
}[];

export interface ServiceRequest {
  // ...campos de US 5
  readonly status: ServiceRequestStatus;
  readonly cancelReason: ServiceRequestCancelReason | null;
  readonly cancelledAt: string | null;
}
```

---

## 2. Service Layer Contract (`src/services/solicitudService.ts`)

```typescript
export interface ISolicitudService {
  /** POST /api/v1/clients/me/service-requests/{id}/cancel (JSON). */
  cancel(id: number, reason: ServiceRequestCancelReason): Promise<ServiceRequest>;
}
```

- Envía `{ cancel_reason: reason }` con `Content-Type: application/json`.
- Devuelve el `ServiceRequestDTO` completo (estado `CANCELLED`, `cancelReason` y `cancelledAt`).
- Reutiliza `mapError`: 400/401/403/404/409/413/415/red/5xx → `ServiceRequestApiError`, con prioridad del `message` del backend.

---

## 3. Hook Contract (`src/hooks/useCancelSolicitud.ts`)

```typescript
export type CancelSolicitudStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseCancelSolicitudResult {
  readonly status: CancelSolicitudStatus;
  readonly error: ServiceRequestUiError | null;
  readonly cancelled: ServiceRequest | null;
  /** Devuelve true si la baja se confirmó correctamente. */
  readonly cancel: (
    requestId: number,
    reason: ServiceRequestCancelReason,
  ) => Promise<boolean>;
}

export function useCancelSolicitud(): UseCancelSolicitudResult;
```

- `isSubmittingRef` ignora llamadas concurrentes mientras hay una petición en curso.
- En error conserva `cancelled: null` y expone `error.code/message/statusCode`.

---

## 4. Componente (`src/components/solicitudes/CancelSolicitudDialog.tsx`)

```typescript
export interface CancelSolicitudDialogProps {
  readonly requestTitle: string;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  readonly onCancel: () => void;
  readonly onConfirm: (reason: ServiceRequestCancelReason) => Promise<void>;
}
```

- `role="dialog"` + `aria-modal="true"` + `aria-labelledby="cancel-solicitud-title"`.
- `fieldset` con 5 radios (`name="cancel-reason"`, ids `cancel-reason-0..4`), deshabilitado durante el envío.
- Foco inicial en el primer radio; Escape cierra solo si `!isSubmitting`; al desmontar restaura el foco previo.
- Confirmación deshabilitada mientras no haya motivo; muestra spinner y "Cancelando..." durante el envío.
- Error del backend dentro de un contenedor `role="alert"`.

---

## 5. Página (`src/pages/MisSolicitudesPage.tsx`)

- Estado local `targetToCancel: ServiceRequest | null` para abrir/cerrar el diálogo.
- `isCancelableStatus(status)` decide si el botón Cancelar está habilitado; en estados no cancelables se muestra deshabilitado con `title` explicativo.
- Al confirmar: `cancel(id, reason)`; si devuelve `true`, cierra el diálogo y llama a `reload()` del listado.
- Éxito: `cancelled?.id === request.id` habilita el alert "Solicitud cancelada"; `cancelReason` se muestra como "Cancelada por: {label}" (`data-testid="cancel-reason-info"`).
- El botón tiene `aria-label="Cancelar solicitud {título}"` para las pruebas y accesibilidad.

---

## 6. Tests (Vitest + React Testing Library)

- `src/components/solicitudes/CancelSolicitudDialog.test.tsx`: motivos, sin selección no confirma, motivo enviado, "Volver", error y bloqueo.
- `src/hooks/useCancelSolicitud.test.ts`: éxito, 409 y anti-doble-click.
- `src/pages/MisSolicitudesPage.test.tsx`: apertura, confirmación + recarga, badge/motivo, alert, "Volver" y botón deshabilitado.
- `src/services/solicitudService.test.ts`: sin caso directo de `cancel` (brecha T010); el mapeo de errores se comparte con US 5/17.
