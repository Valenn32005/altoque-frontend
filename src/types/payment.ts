/**
 * Tipos del módulo de pagos del cliente (US 13).
 * Paridad con los DTOs del backend (`contracts/client-payment-api.md`).
 * Los importes llegan como números JSON (BigDecimal en el backend) y las
 * fechas como ISO-8601 (UTC); el formato de presentación se resuelve en la UI.
 */

/** Estados del pago en el backend. */
export type PaymentStatus = 'RETAINED' | 'PENDING_RELEASE' | 'CREDITED' | 'REFUNDED';

/** Medios de pago de la pasarela simulada (entorno de pruebas). */
export type PaymentMethodCode = 'APRO' | 'FUND' | 'OTHE' | 'WALLET';

/** Cuerpo de accept-and-pay: el monto y el pagador nunca se envían. */
export interface AcceptAndPayRequest {
  /** UUID v4 generado por el frontend para cada intento de pago (máx. 100 caracteres). */
  readonly idempotencyKey: string;
  readonly paymentMethodCode: PaymentMethodCode;
}

/** Respuesta 200 de accept-and-pay. */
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

/** Ítem del historial de pagos del cliente. */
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

/** Detalle de un pago propio del cliente. */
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
  /** Vencimiento de la ventana de liberación; lo informa el backend, nunca se fija a mano. */
  readonly releaseDueAt: string | null;
  readonly creditedAt: string | null;
}

/** Página del historial de pagos (page desde 0, size máximo 50). */
export interface PagedClientPaymentsResponse {
  readonly content: readonly ClientPaymentSummary[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

/** Comprobante PDF descargado con petición autenticada. */
export interface PaymentReceiptFile {
  readonly blob: Blob;
  readonly filename: string;
}

/** Códigos de error del módulo de pagos (backend y condiciones del cliente HTTP). */
export type PaymentErrorCode =
  | 'VALIDATION_ERROR'
  | 'PAYMENT_INSUFFICIENT_FUNDS'
  | 'PAYMENT_DECLINED_BY_ISSUER'
  | 'PAYMENT_IN_PROGRESS'
  | 'PAYMENT_ALREADY_IN_PROGRESS'
  | 'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH'
  | 'PAYMENT_ATTEMPT_EXPIRED'
  | 'PAYMENT_ATTEMPT_COMPENSATED'
  | 'QUOTATION_CONFLICT'
  | 'PAYMENT_REQUIRED_USE_ACCEPT_AND_PAY'
  | 'PAYMENT_PERSISTENCE_ERROR'
  | 'RESOURCE_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

/** Error por campo del formato uniforme `{code, message, fields}`. */
export interface PaymentFieldError {
  readonly field: string;
  readonly message: string;
}

export class PaymentApiError extends Error {
  readonly code: PaymentErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly fields: readonly PaymentFieldError[];

  constructor(
    message: string,
    code: PaymentErrorCode,
    statusCode?: number,
    isNetworkError = false,
    fields: readonly PaymentFieldError[] = [],
  ) {
    super(message);
    this.name = 'PaymentApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    this.fields = fields;
  }
}
