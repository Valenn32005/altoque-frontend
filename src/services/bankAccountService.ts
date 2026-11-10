import apiClient from './apiClient';
import { bankAccountMockService } from './bankAccountService.mock';
import {
  BANK_ACCOUNT_ERROR_MESSAGES,
  BankAccountApiError,
  isProfessionalBankAccount,
  isSaveBankAccountResponse,
  type BankAccountErrorCode,
  type ProfessionalBankAccount,
  type SaveBankAccountRequest,
  type SaveBankAccountResponse,
} from '../types/bankAccount';
import { parseApiError } from '../utils/apiErrorBody';

export const PROFESSIONAL_BANK_ACCOUNT_PATH = '/api/v1/professionals/me/bank-account';

export interface IBankAccountService {
  /**
   * Cuenta vinculada del profesional autenticado, con el CUIT siempre enmascarado.
   * Devuelve null cuando todavía no registró una cuenta (204 sin contenido).
   * @throws BankAccountApiError
   */
  getBankAccount(): Promise<ProfessionalBankAccount | null>;

  /**
   * Registra o actualiza la cuenta. La validación definitiva es la del backend;
   * `transferredPendingCount` informa cuántas liquidaciones pendientes se transfirieron.
   * @throws BankAccountApiError con `fields` si hay errores por campo
   */
  updateBankAccount(request: SaveBankAccountRequest): Promise<SaveBankAccountResponse>;
}

const KNOWN_CODES: ReadonlySet<string> = new Set<BankAccountErrorCode>(
  Object.keys(BANK_ACCOUNT_ERROR_MESSAGES) as BankAccountErrorCode[],
);

function codeFromStatus(statusCode: number | undefined): BankAccountErrorCode {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    default:
      return statusCode !== undefined && statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

async function mapError(error: unknown): Promise<BankAccountApiError> {
  if (error instanceof BankAccountApiError) {
    return error;
  }

  const parsed = await parseApiError(error);
  if (parsed === null) {
    return new BankAccountApiError(
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : BANK_ACCOUNT_ERROR_MESSAGES.UNKNOWN,
      'UNKNOWN',
    );
  }

  if (parsed.isNetworkError) {
    return new BankAccountApiError(
      BANK_ACCOUNT_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  const code: BankAccountErrorCode =
    parsed.code !== undefined && KNOWN_CODES.has(parsed.code)
      ? (parsed.code as BankAccountErrorCode)
      : codeFromStatus(parsed.statusCode);

  return new BankAccountApiError(
    BANK_ACCOUNT_ERROR_MESSAGES[code],
    code,
    parsed.statusCode,
    false,
    parsed.fields,
  );
}

function unexpectedResponse(): BankAccountApiError {
  return new BankAccountApiError(BANK_ACCOUNT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

export const bankAccountRealService: IBankAccountService = {
  async getBankAccount() {
    try {
      const response = await apiClient.get<ProfessionalBankAccount | ''>(PROFESSIONAL_BANK_ACCOUNT_PATH);
      if (response.status === 204) {
        return null;
      }
      if (!isProfessionalBankAccount(response.data)) {
        throw unexpectedResponse();
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },

  async updateBankAccount(request) {
    try {
      const response = await apiClient.put<SaveBankAccountResponse>(PROFESSIONAL_BANK_ACCOUNT_PATH, {
        accountType: request.accountType,
        accountIdentifier: request.accountIdentifier,
        holderName: request.holderName,
        holderCuit: request.holderCuit,
      });
      if (!isSaveBankAccountResponse(response.data)) {
        throw unexpectedResponse();
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },
};

export const bankAccountService: IBankAccountService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true' ? bankAccountMockService : bankAccountRealService;
