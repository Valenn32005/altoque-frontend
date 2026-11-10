/**
 * Tipos de las liquidaciones del profesional (US 13).
 * Paridad con `contracts/professional-settlement-api.md` (sección 3).
 * El frontend muestra los importes y la comisión que informa el backend: nunca los calcula.
 */
import type { BankAccountType } from './bankAccount';

/** TRANSFERRED: transferida; PENDING_TRANSFER: sin transferir (falta vincular la cuenta). */
export type SettlementStatus = 'TRANSFERRED' | 'PENDING_TRANSFER';

export interface ProfessionalSettlementItem {
  readonly id: number;
  readonly paymentId: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly grossAmount: number;
  /** Fracción decimal (por ejemplo 0.1000 = 10 %). */
  readonly commissionRate: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
  readonly status: SettlementStatus;
  readonly destinationAccountType: BankAccountType | null;
  readonly destinationAccountIdentifier: string | null;
  readonly transferReference: string | null;
  /** null si la liquidación todavía no se transfirió. */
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

export type SettlementErrorCode =
  | 'VALIDATION_ERROR'
  | 'PROFESSIONAL_PROFILE_NOT_FOUND'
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
