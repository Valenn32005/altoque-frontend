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
  | 'CUIT_DNI_MISMATCH'
  | 'PROFESSIONAL_DNI_REQUIRED'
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

/** Mensajes en español rioplatense para cada código de error de la cuenta bancaria. */
export const BANK_ACCOUNT_ERROR_MESSAGES: Readonly<Record<BankAccountErrorCode, string>> = {
  INVALID_CUIT_FORMAT: 'El CUIT ingresado no es válido.',
  CUIT_DNI_MISMATCH: 'El CUIT ingresado no corresponde al DNI del titular de la cuenta',
  PROFESSIONAL_DNI_REQUIRED: 'Registrá tu DNI en tu perfil antes de vincular una cuenta bancaria.',
  INVALID_BANK_ACCOUNT_FORMAT: 'El CBU o alias ingresado no tiene un formato válido.',
  VALIDATION_ERROR: 'Revisá los datos ingresados e intentá nuevamente.',
  PROFESSIONAL_PROFILE_NOT_FOUND:
    'Necesitás completar tu perfil profesional antes de vincular una cuenta bancaria.',
  UNAUTHORIZED: 'Tu sesión expiró. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para realizar esta operación.',
  NETWORK_ERROR: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.',
  SERVER_ERROR: 'Ocurrió un error en el servidor. Intentá nuevamente en unos minutos.',
  UNKNOWN: 'Ocurrió un error inesperado. Intentá nuevamente.',
};

export function isProfessionalBankAccount(value: unknown): value is ProfessionalBankAccount {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    (v.accountType === 'CBU' || v.accountType === 'ALIAS') &&
    typeof v.accountIdentifier === 'string' &&
    typeof v.holderName === 'string' &&
    typeof v.holderCuit === 'string' &&
    typeof v.isVerified === 'boolean' &&
    typeof v.updatedAt === 'string'
  );
}

export function isSaveBankAccountResponse(value: unknown): value is SaveBankAccountResponse {
  return (
    isProfessionalBankAccount(value) &&
    typeof (value as unknown as Record<string, unknown>).transferredPendingCount === 'number'
  );
}

/** Error de cuenta bancaria listo para mostrar en la interfaz. */
export interface BankAccountUiError {
  readonly code: BankAccountErrorCode;
  readonly message: string;
  readonly isNetworkError: boolean;
  readonly fields: readonly BankAccountFieldError[];
}

export function toBankAccountUiError(error: unknown): BankAccountUiError {
  if (error instanceof BankAccountApiError) {
    return {
      code: error.code,
      message: error.message,
      isNetworkError: error.isNetworkError,
      fields: error.fields,
    };
  }
  return {
    code: 'UNKNOWN',
    message:
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : BANK_ACCOUNT_ERROR_MESSAGES.UNKNOWN,
    isNetworkError: false,
    fields: [],
  };
}
