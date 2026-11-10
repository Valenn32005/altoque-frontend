/**
 * Tipos de la cuenta bancaria vinculada del profesional (US 13).
 * Paridad con `contracts/professional-settlement-api.md` (secciones 1 y 2).
 */

export type BankAccountType = 'CBU' | 'ALIAS';

/** Cuenta vinculada. El CUIT llega SIEMPRE enmascarado (por ejemplo `20-******45-3`). */
export interface ProfessionalBankAccount {
  readonly accountType: BankAccountType;
  readonly accountIdentifier: string;
  readonly holderName: string;
  readonly holderCuit: string;
  readonly isVerified: boolean;
  readonly updatedAt: string;
}

/** Cuerpo del PUT: el CUIT admite 11 dígitos o el formato `XX-XXXXXXXX-X`. */
export interface SaveBankAccountRequest {
  readonly accountType: BankAccountType;
  readonly accountIdentifier: string;
  readonly holderName: string;
  readonly holderCuit: string;
}

/** Respuesta del PUT: incluye cuántas liquidaciones pendientes se transfirieron en la llamada. */
export interface SaveBankAccountResponse extends ProfessionalBankAccount {
  readonly transferredPendingCount: number;
}

export type BankAccountErrorCode =
  | 'INVALID_CUIT_FORMAT'
  | 'INVALID_BANK_ACCOUNT_FORMAT'
  | 'VALIDATION_ERROR'
  | 'PROFESSIONAL_PROFILE_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

/** Error por campo del formato uniforme `{code, message, fields}`. */
export interface BankAccountFieldError {
  readonly field: string;
  readonly message: string;
}

export class BankAccountApiError extends Error {
  readonly code: BankAccountErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly fields: readonly BankAccountFieldError[];

  constructor(
    message: string,
    code: BankAccountErrorCode,
    statusCode?: number,
    isNetworkError = false,
    fields: readonly BankAccountFieldError[] = [],
  ) {
    super(message);
    this.name = 'BankAccountApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    this.fields = fields;
  }
}
