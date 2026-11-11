/**
 * Tipos de las liquidaciones del profesional (US 13).
 * Paridad con `contracts/professional-settlement-api.md` (sección 3).
 * El frontend muestra los importes y la comisión que informa el backend: nunca los calcula.
 */
import type { BankAccountType } from './bankAccount';

/**
 * TRANSFERRED: transferida; PENDING_TRANSFER: sin transferir (falta vincular la cuenta);
 * PENDING: el cliente ya pagó el trabajo y todavía no hay liquidación (el pago sigue sin liberarse).
 */
export type SettlementStatus = 'TRANSFERRED' | 'PENDING_TRANSFER' | 'PENDING';

export interface ProfessionalSettlementItem {
  /** Id de la liquidación; `null` mientras el pago está `PENDING` (todavía no existe). */
  readonly id: number | null;
  readonly paymentId: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly grossAmount: number;
  /** Fracción decimal (por ejemplo 0.1000 = 10 %). */
  readonly commissionRate: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
  /** Monto que el profesional declaró haber cobrado por fuera de la plataforma; null si no cargó ninguno. */
  readonly directChargeAmount: number | null;
  /** Suma total cobrada por el trabajo (neto de la plataforma + cobrado por fuera): la informa el backend. */
  readonly totalCollectedAmount: number;
  readonly status: SettlementStatus;
  readonly destinationAccountType: BankAccountType | null;
  readonly destinationAccountIdentifier: string | null;
  readonly transferReference: string | null;
  /** null si la liquidación todavía no se transfirió. */
  readonly transferredAt: string | null;
  /** Fecha de la liquidación o, si está `PENDING`, la del pago del cliente. */
  readonly createdAt: string;
}

/** Respuesta de registrar el monto cobrado por fuera de la plataforma por un trabajo. */
export interface DirectChargeResult {
  readonly serviceRequestId: number;
  readonly directChargeAmount: number;
  /** Neto que el profesional recibe por la plataforma (ya descontada la comisión). */
  readonly platformNetAmount: number;
  readonly totalCollectedAmount: number;
  readonly updatedAt: string;
}

export interface PagedProfessionalSettlementsResponse {
  readonly content: readonly ProfessionalSettlementItem[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

export type SettlementErrorCode =
  | 'VALIDATION_ERROR'
  | 'PROFESSIONAL_PROFILE_NOT_FOUND'
  | 'INVALID_AMOUNT'
  | 'SERVICE_NOT_FINISHED'
  | 'RESOURCE_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class SettlementApiError extends Error {
  readonly code: SettlementErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    code: SettlementErrorCode,
    statusCode?: number,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'SettlementApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

/** Mensajes en español rioplatense para cada código de error de liquidaciones. */
export const SETTLEMENT_ERROR_MESSAGES: Readonly<Record<SettlementErrorCode, string>> = {
  VALIDATION_ERROR: 'Los parámetros de paginación no son válidos.',
  PROFESSIONAL_PROFILE_NOT_FOUND:
    'Necesitás completar tu perfil profesional para ver tus liquidaciones.',
  INVALID_AMOUNT: 'Ingresá un monto válido: cero o más, con hasta 2 decimales.',
  SERVICE_NOT_FINISHED: 'Solo podés registrar el monto cobrado cuando el trabajo está finalizado.',
  RESOURCE_NOT_FOUND: 'No encontramos ese trabajo entre tus liquidaciones.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para ver tus liquidaciones.',
  NETWORK_ERROR: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.',
  SERVER_ERROR: 'Ocurrió un error en el servidor. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado. Intentá nuevamente.',
};

function isNumberValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNullableText(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function isProfessionalSettlementItem(value: unknown): value is ProfessionalSettlementItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    (isNumberValue(v.id) || (v.status === 'PENDING' && v.id === null)) &&
    isNumberValue(v.paymentId) &&
    isNumberValue(v.serviceRequestId) &&
    typeof v.serviceRequestTitle === 'string' &&
    isNumberValue(v.grossAmount) &&
    isNumberValue(v.commissionRate) &&
    isNumberValue(v.commissionAmount) &&
    isNumberValue(v.netAmount) &&
    (v.directChargeAmount === null || v.directChargeAmount === undefined || isNumberValue(v.directChargeAmount)) &&
    (v.totalCollectedAmount === undefined || isNumberValue(v.totalCollectedAmount)) &&
    (v.status === 'TRANSFERRED' || v.status === 'PENDING_TRANSFER' || v.status === 'PENDING') &&
    isNullableText(v.destinationAccountType) &&
    isNullableText(v.destinationAccountIdentifier) &&
    isNullableText(v.transferReference) &&
    isNullableText(v.transferredAt) &&
    typeof v.createdAt === 'string'
  );
}

export function isPagedProfessionalSettlements(
  value: unknown,
): value is PagedProfessionalSettlementsResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.content) &&
    v.content.every(isProfessionalSettlementItem) &&
    isNumberValue(v.page) &&
    isNumberValue(v.size) &&
    isNumberValue(v.totalElements) &&
    isNumberValue(v.totalPages)
  );
}

/** Error de liquidaciones listo para mostrar en la interfaz. */
export interface SettlementUiError {
  readonly code: SettlementErrorCode;
  readonly message: string;
  readonly isNetworkError: boolean;
}

export function toSettlementUiError(error: unknown): SettlementUiError {
  if (error instanceof SettlementApiError) {
    return { code: error.code, message: error.message, isNetworkError: error.isNetworkError };
  }
  return {
    code: 'UNKNOWN',
    message:
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : SETTLEMENT_ERROR_MESSAGES.UNKNOWN,
    isNetworkError: false,
  };
}

export function isDirectChargeResult(value: unknown): value is DirectChargeResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    isNumberValue(v.serviceRequestId) &&
    isNumberValue(v.directChargeAmount) &&
    isNumberValue(v.platformNetAmount) &&
    isNumberValue(v.totalCollectedAmount) &&
    typeof v.updatedAt === 'string'
  );
}
