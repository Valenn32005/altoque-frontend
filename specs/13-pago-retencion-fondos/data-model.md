# Data Model: US 13 — Pago y Retención de Fondos (Frontend)

Este documento describe el modelo de datos, interfaces TypeScript, enumeraciones y máquinas de estado en el frontend para el circuito financiero de pagos, comprobantes y liquidaciones.

---

## 1. Diagrama de Relación de Tipos y DTOs

```mermaid
classDiagram
    class ServiceRequest {
        +number id
        +string title
        +ServiceRequestStatus status
        +number paymentId
    }

    class ClientPaymentSummary {
        +number id
        +number serviceRequestId
        +string serviceRequestTitle
        +number professionalId
        +string professionalName
        +number grossAmount
        +PaymentStatus status
        +string receiptNumber
        +string retainedAt
    }

    class ClientPaymentDetail {
        +number id
        +number serviceRequestId
        +string serviceRequestTitle
        +number quotationId
        +number professionalId
        +string professionalName
        +number grossAmount
        +number commissionAmount
        +number netAmount
        +PaymentStatus status
        +PaymentMethodCode paymentMethodCode
        +string receiptNumber
        +boolean hasOpenDispute
        +string retainedAt
        +string serviceCompletedAt
        +string releaseDueAt
        +string creditedAt
    }

    class ProfessionalBankAccount {
        +BankAccountType accountType
        +string accountIdentifier
        +string holderName
        +string holderCuit
        +boolean isVerified
        +string updatedAt
    }

    class ProfessionalSettlementItem {
        +number id
        +number paymentId
        +number serviceRequestId
        +string serviceRequestTitle
        +number grossAmount
        +number commissionRate
        +number commissionAmount
        +number netAmount
        +SettlementStatus status
        +BankAccountType destinationAccountType
        +string destinationAccountIdentifier
        +string transferReference
        +string transferredAt
        +string createdAt
    }

    ServiceRequest --> ClientPaymentDetail : referenced by paymentId
    ClientPaymentSummary <|-- ClientPaymentDetail : extends
    ClientPaymentDetail --> ProfessionalSettlementItem : settles into
    ProfessionalSettlementItem --> ProfessionalBankAccount : transfers to
```

---

## 2. Tipos de Dominio y DTOs (`src/types/`)

### 2.1. Tipos de Pago (`src/types/payment.ts`)

```typescript
/**
 * Estados posibles del pago en el backend.
 */
export type PaymentStatus =
  | 'RETAINED'
  | 'PENDING_RELEASE'
  | 'CREDITED'
  | 'REFUNDED';

/**
 * Códigos simulados de medio de pago para pruebas.
 */
export type PaymentMethodCode =
  | 'APRO'   // Cobro aprobado
  | 'FUND'   // Fondos insuficientes
  | 'OTHE'   // Rechazado por entidad emisora
  | 'WALLET'; // Billetera virtual simulada

/**
 * Request payload para contratar y pagar atómicamente.
 */
export interface AcceptAndPayRequest {
  readonly idempotencyKey: string;
  readonly paymentMethodCode: PaymentMethodCode;
}

/**
 * DTO de respuesta 200 OK del endpoint accept-and-pay.
 */
export interface AcceptAndPayResponse {
  readonly paymentId: number;
  readonly serviceRequestId: number;
  readonly quotationId: number;
  readonly status: PaymentStatus;
  readonly grossAmount: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
  readonly receiptNumber: string;
  readonly conversationId: number;
  readonly retainedAt: string;
}

/**
 * Resumen de pago para la tabla paginada de Mis Pagos del cliente.
 */
export interface ClientPaymentSummary {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly professionalId: number;
  readonly professionalName: string;
  readonly grossAmount: number;
  readonly status: PaymentStatus;
  readonly receiptNumber: string;
  readonly retainedAt: string;
}

/**
 * Detalle completo de un pago propio del cliente.
 */
export interface ClientPaymentDetail {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly quotationId: number;
  readonly professionalId: number;
  readonly professionalName: string;
  readonly grossAmount: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
  readonly status: PaymentStatus;
  readonly paymentMethodCode: PaymentMethodCode;
  readonly receiptNumber: string;
  readonly hasOpenDispute: boolean;
  readonly retainedAt: string;
  readonly serviceCompletedAt: string | null;
  readonly releaseDueAt: string | null;
  readonly creditedAt: string | null;
}

/**
 * Paginación genérica de pagos.
 */
export interface PagedClientPaymentsResponse {
  readonly content: readonly ClientPaymentSummary[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}
```

### 2.2. Tipos de Cuenta Bancaria y Liquidaciones (`src/types/bankAccount.ts` y `src/types/settlement.ts`)

```typescript
export type BankAccountType = 'CBU' | 'ALIAS';

export interface ProfessionalBankAccount {
  readonly accountType: BankAccountType;
  readonly accountIdentifier: string;
  readonly holderName: string;
  readonly holderCuit: string; // Siempre enmascarado: 20-******45-3
  readonly isVerified: boolean;
  readonly updatedAt: string;
}

export interface SaveBankAccountRequest {
  readonly accountType: BankAccountType;
  readonly accountIdentifier: string;
  readonly holderName: string;
  readonly holderCuit: string; // 11 dígitos o formato XX-XXXXXXXX-X
}

export interface SaveBankAccountResponse extends ProfessionalBankAccount {
  readonly transferredPendingCount: number;
}

export type SettlementStatus = 'TRANSFERRED' | 'PENDING_TRANSFER';

export interface ProfessionalSettlementItem {
  readonly id: number;
  readonly paymentId: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly grossAmount: number;
  readonly commissionRate: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
  readonly status: SettlementStatus;
  readonly destinationAccountType: BankAccountType | null;
  readonly destinationAccountIdentifier: string | null;
  readonly transferReference: string | null;
  readonly transferredAt: string | null;
  readonly createdAt: string;
}

export interface PagedProfessionalSettlementsResponse {
  readonly content: readonly ProfessionalSettlementItem[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}
```

### 2.3. Ampliación de Estados de la Solicitud (`src/types/solicitud.ts`)

```typescript
export type ServiceRequestStatus =
  | 'OPEN'
  | 'IN_QUOTATION'
  | 'HIRED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CLOSED'; // US 13: servicio finalizado y liquidado

export interface ServiceRequest {
  // campos existentes...
  readonly status: ServiceRequestStatus;
  readonly paymentId?: number | null; // US 13: enlace al pago (null si no tiene pago)
}
```

---

## 3. Máquinas de Estados y Transiciones

### 3.1. Ciclo de Vida del Pago (`PaymentStatus`)
```mermaid
stateDiagram-v2
    [*] --> RETAINED: Cobro exitoso vía pasarela simulada (accept-and-pay)
    RETAINED --> PENDING_RELEASE: Servicio pasa a COMPLETED (entrega de código conformidad US 12)
    PENDING_RELEASE --> CREDITED: Vence ventana de 48 hs sin reclamo
    PENDING_RELEASE --> CREDITED: Disputa resuelta a favor del profesional (US 15)
    PENDING_RELEASE --> REFUNDED: Disputa resuelta a favor del cliente (US 15)
```

### 3.2. Ciclo de Vida de la Liquidación (`SettlementStatus`)
```mermaid
stateDiagram-v2
    [*] --> TRANSFERRED: Se libera el pago y el profesional ya posee CBU/Alias registrado
    [*] --> PENDING_TRANSFER: Se libera el pago pero el profesional no vinculó su cuenta
    PENDING_TRANSFER --> TRANSFERRED: Profesional vincula su cuenta bancaria (PUT /bank-account)
```
