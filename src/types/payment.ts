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
  | 'WALLET_BALANCE_LIMIT_EXCEEDED'
  | 'WALLET_TOPUP_DISABLED'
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

/** Mensajes en español rioplatense para cada código de error de pago. */
export const PAYMENT_ERROR_MESSAGES: Readonly<Record<PaymentErrorCode, string>> = {
  VALIDATION_ERROR: 'Revisá los datos del pago e intentá nuevamente.',
  PAYMENT_INSUFFICIENT_FUNDS:
    'El medio de pago no tiene fondos suficientes. Elegí otro medio e intentá de nuevo.',
  PAYMENT_DECLINED_BY_ISSUER:
    'La entidad emisora rechazó la operación. Elegí otro medio de pago e intentá de nuevo.',
  PAYMENT_IN_PROGRESS:
    'Tu pago anterior todavía se está procesando. Esperá unos segundos y reintentá.',
  PAYMENT_ALREADY_IN_PROGRESS:
    'Ya hay un pago en curso para esta cotización. Puede demorar hasta unos 5 minutos; intentá más tarde.',
  IDEMPOTENCY_KEY_PAYLOAD_MISMATCH:
    'No pudimos procesar el pago. Intentá nuevamente.',
  PAYMENT_ATTEMPT_EXPIRED:
    'El intento de pago anterior no se completó. Volvé a intentarlo.',
  PAYMENT_ATTEMPT_COMPENSATED:
    'El intento de pago anterior fue revertido y no se te cobró. Volvé a intentarlo.',
  QUOTATION_CONFLICT:
    'La cotización o la solicitud ya no están disponibles. Actualizá la pantalla.',
  PAYMENT_REQUIRED_USE_ACCEPT_AND_PAY:
    'La contratación requiere pago inmediato. Volvé a intentarlo desde la cotización.',
  PAYMENT_PERSISTENCE_ERROR:
    'No se concretó el pago y no se te cobró. Podés volver a intentarlo.',
  WALLET_BALANCE_LIMIT_EXCEEDED: 'La recarga superaría el saldo máximo permitido.',
  WALLET_TOPUP_DISABLED: 'Las recargas están temporalmente deshabilitadas.',
  RESOURCE_NOT_FOUND: 'No encontramos el recurso solicitado.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para realizar esta operación.',
  NETWORK_ERROR: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.',
  SERVER_ERROR: 'Ocurrió un error en el servidor. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado. Intentá nuevamente.',
};

const PAYMENT_STATUSES: readonly string[] = ['RETAINED', 'PENDING_RELEASE', 'CREDITED', 'REFUNDED'];
const PAYMENT_METHODS: readonly string[] = ['APRO', 'FUND', 'OTHE', 'WALLET'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return typeof value === 'string' && PAYMENT_STATUSES.includes(value);
}

export function isAcceptAndPayResponse(value: unknown): value is AcceptAndPayResponse {
  return (
    isRecord(value) &&
    isNumber(value.paymentId) &&
    isNumber(value.serviceRequestId) &&
    isNumber(value.quotationId) &&
    isPaymentStatus(value.status) &&
    isNumber(value.grossAmount) &&
    isNumber(value.commissionAmount) &&
    isNumber(value.netAmount) &&
    typeof value.receiptNumber === 'string' &&
    isNumber(value.conversationId) &&
    typeof value.retainedAt === 'string'
  );
}

export function isClientPaymentSummary(value: unknown): value is ClientPaymentSummary {
  return (
    isRecord(value) &&
    isNumber(value.id) &&
    isNumber(value.serviceRequestId) &&
    typeof value.serviceRequestTitle === 'string' &&
    isNumber(value.professionalId) &&
    typeof value.professionalName === 'string' &&
    isNumber(value.grossAmount) &&
    isPaymentStatus(value.status) &&
    typeof value.receiptNumber === 'string' &&
    typeof value.retainedAt === 'string'
  );
}

export function isPagedClientPayments(value: unknown): value is PagedClientPaymentsResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.content) &&
    value.content.every(isClientPaymentSummary) &&
    isNumber(value.page) &&
    isNumber(value.size) &&
    isNumber(value.totalElements) &&
    isNumber(value.totalPages)
  );
}

export function isClientPaymentDetail(value: unknown): value is ClientPaymentDetail {
  return (
    isRecord(value) &&
    isNumber(value.id) &&
    isNumber(value.serviceRequestId) &&
    typeof value.serviceRequestTitle === 'string' &&
    isNumber(value.quotationId) &&
    isNumber(value.professionalId) &&
    typeof value.professionalName === 'string' &&
    isNumber(value.grossAmount) &&
    isNumber(value.commissionAmount) &&
    isNumber(value.netAmount) &&
    isPaymentStatus(value.status) &&
    typeof value.paymentMethodCode === 'string' &&
    PAYMENT_METHODS.includes(value.paymentMethodCode) &&
    typeof value.receiptNumber === 'string' &&
    typeof value.hasOpenDispute === 'boolean' &&
    typeof value.retainedAt === 'string' &&
    isNullableString(value.serviceCompletedAt) &&
    isNullableString(value.releaseDueAt) &&
    isNullableString(value.creditedAt)
  );
}

/** Error de pago listo para mostrar en la interfaz. */
export interface PaymentUiError {
  readonly code: PaymentErrorCode;
  readonly message: string;
  readonly isNetworkError: boolean;
  readonly fields: readonly PaymentFieldError[];
}

export function toPaymentUiError(error: unknown): PaymentUiError {
  if (error instanceof PaymentApiError) {
    return {
      code: error.code,
      message: error.message,
      isNetworkError: error.isNetworkError,
      fields: error.fields,
    };
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message, isNetworkError: false, fields: [] };
  }
  return { code: 'UNKNOWN', message: PAYMENT_ERROR_MESSAGES.UNKNOWN, isNetworkError: false, fields: [] };
}

/** Medios de la pasarela simulada con su descripción para el selector. */
export const PAYMENT_METHOD_OPTIONS: readonly {
  readonly code: PaymentMethodCode;
  readonly label: string;
  readonly description: string;
}[] = [
  { code: 'APRO', label: 'Tarjeta aprobada', description: 'Simula una tarjeta de crédito o débito con pago aprobado.' },
  { code: 'FUND', label: 'Tarjeta sin fondos', description: 'Simula un rechazo por fondos insuficientes.' },
  { code: 'OTHE', label: 'Tarjeta rechazada por el emisor', description: 'Simula un rechazo de la entidad emisora.' },
  { code: 'WALLET', label: 'Billetera virtual', description: 'Simula un pago aprobado con billetera virtual.' },
];

/** Errores tras los que el resultado del intento es incierto: se reintenta con la MISMA clave. */
const KEEP_IDEMPOTENCY_KEY_CODES: ReadonlySet<PaymentErrorCode> = new Set<PaymentErrorCode>([
  'NETWORK_ERROR',
  'PAYMENT_IN_PROGRESS',
  'SERVER_ERROR',
  'UNKNOWN',
]);

/**
 * true si el siguiente intento debe usar la misma clave de idempotencia (así un
 * reintento nunca cobra dos veces); false si debe usar una clave nueva.
 */
export function shouldReuseIdempotencyKey(error: Pick<PaymentUiError, 'code' | 'isNetworkError'>): boolean {
  return error.isNetworkError || KEEP_IDEMPOTENCY_KEY_CODES.has(error.code);
}
