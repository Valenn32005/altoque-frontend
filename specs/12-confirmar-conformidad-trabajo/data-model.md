# Data Model: US 12 — Confirmar Conformidad del Trabajo

**Branch**: `feature/us-12-conformidad-trabajo` | **Date**: 2026-11-09 | **Spec**: [specs/12-confirmar-conformidad-trabajo/spec.md](spec.md)

---

## 1. Entities & Interfaces

### 1.1 ServiceRequest (Actualización con campos US 12)
Extensión del modelo existente en `src/types/solicitud.ts`:

```typescript
export interface ServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly availability: string | null;
  readonly status: ServiceRequestStatus;
  readonly photos: readonly ServiceRequestPhoto[];
  readonly createdAt: string;
  readonly cancelReason: ServiceRequestCancelReason | null;
  readonly cancelReasonOther?: string | null;
  readonly cancelledAt: string | null;
  readonly serviceAddressNormalized?: string | null;
  readonly servicePublicLocation?: string | null;
  readonly serviceLocationNotes?: string | null;
  readonly locationSource?: ServiceRequestLocationSource | null;
  readonly serviceLatitude?: number | null;
  readonly serviceLongitude?: number | null;
  readonly preferredDate?: string | null;
  readonly preferredTimeSlot?: ServiceRequestTimeSlot | null;
  readonly preferredTimeSlots?: readonly ServiceRequestTimeSlot[] | null;
  readonly preferredDaysOfWeek?: readonly (ScheduleDay | string)[] | null;
  readonly preferredHours?: readonly number[] | null;

  // --- US 12: Campos de conformidad y reclamo ---
  /** Código único de 6 dígitos para confirmar la conformidad (solo visible para el cliente). */
  readonly confirmationCode?: string | null;
  /** Instante ISO 8601 en que se confirmó la conformidad del servicio. */
  readonly confirmedAt?: string | null;
  /** Indica si el cliente inició un reclamo o disconformidad preliminar. */
  readonly claimInitiated?: boolean | null;
  /** Instante ISO 8601 en que se inició el reclamo tentativo. */
  readonly claimInitiatedAt?: string | null;
  /** Motivo u observaciones descriptivas del reclamo registrado. */
  readonly claimReason?: string | null;
}
```

### 1.2 DTOs de Reclamo y Código de Confirmación (Paridad Backend)

```typescript
/**
 * DTO para consultar el código de confirmación (GET /api/v1/clients/me/service-requests/:id/confirmation-code).
 */
export interface ServiceConfirmationCodeResponse {
  readonly requestId: number;
  readonly confirmationCode: string;
  readonly status: string;
}

/**
 * Payload para iniciar disconformidad o reclamo preliminar (POST /api/v1/clients/me/service-requests/:id/initiate-claim).
 */
export interface InitiateClaimRequest {
  /** Motivo u observaciones del reclamo (máx. 500 caracteres). */
  readonly reason?: string;
}

/**
 * Respuesta ante el inicio tentativo de reclamo por parte del cliente.
 */
export interface InitiateClaimResponse {
  readonly requestId: number;
  readonly claimInitiated: boolean;
  readonly message: string;
}
```

### 1.3 AcceptedQuotationDetail (Información de la cotización contratada)

```typescript
export interface AcceptedQuotationDetail {
  readonly quotationId: number;
  readonly professionalId: string;
  readonly professionalName: string;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly conversationId?: number | null;
}
```

---

## 2. Validation Rules & Constraints

| Entidad / Campo | Regla / Restricción | Mensaje de Error / Feedback |
| :--- | :--- | :--- |
| `InitiateClaimRequest.reason` | Opcional, longitud máxima de 500 caracteres | "El motivo del reclamo no puede superar los 500 caracteres" |
| `confirmationCode` | Exactamente 6 caracteres numéricos (`^\d{6}$`) | Formateado con espaciado amplio en UI |
| `solicitud.status` | Debe ser `HIRED` o `COMPLETED` para visualizar código | No se muestra el panel si el estado es `OPEN`, `IN_QUOTATION` o `CANCELLED` |
| `claimInitiated` | Si es `true`, bloquea inmediatamente la visualización del código numérico | Muestra caja "Código de confirmación no disponible" |

---

## 3. State Transitions

```mermaid
stateDiagram-v2
    [*] --> HIRED: Cotización Aceptada
    
    state HIRED {
        [*] --> CodigoActivo: claimInitiated == false
        CodigoActivo: Código 6 dígitos visible
        CodigoActivo: Botón "Iniciar reclamo" activo
        
        CodigoActivo --> ReclamoIniciado: POST initiate-claim
        
        ReclamoIniciado: claimInitiated == true
        ReclamoIniciado: Badge "En disputa"
        ReclamoIniciado: Código deshabilitado ("Confirmación no disponible")
        ReclamoIniciado: Botón "Ver reclamo" visible
    }
    
    CodigoActivo --> COMPLETED: Profesional ingresa código válido
    COMPLETED: confirmedAt registrado
    COMPLETED: Trabajo finalizado con conformidad
```
