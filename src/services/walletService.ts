/**
 * Servicio de la billetera virtual del cliente (US 13): saldo y recarga simulada.
 * El saldo siempre lo informa el servidor; nunca se calcula en el cliente.
 */
import apiClient from './apiClient';
import { PaymentApiError, PAYMENT_ERROR_MESSAGES, type PaymentErrorCode } from '../types/payment';
import { isWalletResponse, type WalletResponse } from '../types/wallet';
import { parseApiError } from '../utils/apiErrorBody';
import { isValidMoneyAmount } from '../utils/moneyAmount';

export const CLIENT_WALLET_PATH = '/api/v1/clients/me/wallet';

const KNOWN_CODES = new Set<string>(Object.keys(PAYMENT_ERROR_MESSAGES));

function codeFor(parsedCode: string | undefined, statusCode: number | undefined): PaymentErrorCode {
  if (parsedCode && KNOWN_CODES.has(parsedCode)) return parsedCode as PaymentErrorCode;
  if (statusCode === 401) return 'UNAUTHORIZED';
  if (statusCode === 403) return 'FORBIDDEN';
  if (statusCode !== undefined && statusCode >= 500) return 'SERVER_ERROR';
  return 'UNKNOWN';
}

async function mapError(error: unknown): Promise<PaymentApiError> {
  if (error instanceof PaymentApiError) return error;
  const parsed = await parseApiError(error);
  if (!parsed) return new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
  if (parsed.isNetworkError) {
    return new PaymentApiError(PAYMENT_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR', undefined, true);
  }
  const code = codeFor(parsed.code, parsed.statusCode);
  return new PaymentApiError(
    parsed.message ?? PAYMENT_ERROR_MESSAGES[code],
    code,
    parsed.statusCode,
    false,
    parsed.fields,
  );
}

function ensureWallet(data: unknown): WalletResponse {
  if (!isWalletResponse(data)) {
    throw new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
  }
  return data;
}

export const walletService = {
  async getWallet(): Promise<WalletResponse> {
    try {
      const response = await apiClient.get<WalletResponse>(CLIENT_WALLET_PATH);
      return ensureWallet(response.data);
    } catch (error) {
      throw await mapError(error);
    }
  },

  /** Recarga la billetera; solo viaja el monto. Devuelve el saldo nuevo que informa el servidor. */
  async topUp(amount: number): Promise<WalletResponse> {
    if (!isValidMoneyAmount(amount)) {
      throw new PaymentApiError(PAYMENT_ERROR_MESSAGES.VALIDATION_ERROR, 'VALIDATION_ERROR', 400);
    }
    try {
      const response = await apiClient.post<WalletResponse>(`${CLIENT_WALLET_PATH}/topups`, { amount });
      return ensureWallet(response.data);
    } catch (error) {
      throw await mapError(error);
    }
  },
};

export const walletRealService = walletService;
