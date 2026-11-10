import apiClient from './apiClient';
import { PaymentApiError, PAYMENT_ERROR_MESSAGES, type PaymentErrorCode } from '../types/payment';
import { isWalletResponse, type WalletResponse } from '../types/wallet';
import { parseApiError } from '../utils/apiErrorBody';

export const CLIENT_WALLET_PATH = '/api/v1/clients/me/wallet';
const knownCodes = new Set<string>(Object.keys(PAYMENT_ERROR_MESSAGES));

async function mapError(error: unknown): Promise<PaymentApiError> {
  if (error instanceof PaymentApiError) return error;
  const parsed = await parseApiError(error);
  if (!parsed) return new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
  if (parsed.isNetworkError) return new PaymentApiError(PAYMENT_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR', undefined, true);
  const code = parsed.code && knownCodes.has(parsed.code) ? parsed.code as PaymentErrorCode :
    parsed.statusCode === 401 ? 'UNAUTHORIZED' : parsed.statusCode === 403 ? 'FORBIDDEN' :
    parsed.statusCode && parsed.statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  return new PaymentApiError(parsed.message ?? PAYMENT_ERROR_MESSAGES[code], code, parsed.statusCode, false, parsed.fields);
}

export const walletService = {
  async getWallet(): Promise<WalletResponse> {
    try {
      const response = await apiClient.get<WalletResponse>(CLIENT_WALLET_PATH);
      if (!isWalletResponse(response.data)) throw new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
      return response.data;
    } catch (error) { throw await mapError(error); }
  },
  async topUp(amount: number): Promise<WalletResponse> {
    if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) !== amount * 100) {
      throw new PaymentApiError(PAYMENT_ERROR_MESSAGES.VALIDATION_ERROR, 'VALIDATION_ERROR', 400);
    }
    try {
      const response = await apiClient.post<WalletResponse>(`${CLIENT_WALLET_PATH}/topups`, { amount });
      if (!isWalletResponse(response.data)) throw new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
      return response.data;
    } catch (error) { throw await mapError(error); }
  },
};
export const walletRealService = walletService;
