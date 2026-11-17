/**
 * Hook de la billetera virtual (US 13): Componente UI -> hook -> service.
 * - El saldo es siempre el que informa el servidor.
 * - Un 401 cierra la sesión.
 * - No actualiza estado tras desmontar y ignora un segundo clic mientras hay una recarga en curso.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { walletService } from '../services/walletService';
import {
  PAYMENT_ERROR_MESSAGES,
  PaymentApiError,
  toPaymentUiError,
  type PaymentUiError,
} from '../types/payment';
import type { WalletResponse } from '../types/wallet';

export type WalletStatus = 'loading' | 'success' | 'error';

export function useWallet() {
  const { logout, user } = useAuth();
  // El profesional usa su propia billetera; el cliente, la suya (sin argumento extra).
  const ownerArgs = user?.role === 'PROFESSIONAL' ? (['PROFESSIONAL'] as const) : ([] as const);
  const isProfessional = ownerArgs.length > 0;
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [status, setStatus] = useState<WalletStatus>('loading');
  const [error, setError] = useState<PaymentUiError | null>(null);
  const [topUpError, setTopUpError] = useState<PaymentUiError | null>(null);
  const [isTopUpLoading, setIsTopUpLoading] = useState(false);
  const mountedRef = useRef(true);
  const topUpInFlightRef = useRef(false);

  const handleError = useCallback(
    (cause: unknown): PaymentUiError => {
      if (cause instanceof PaymentApiError) {
        if (cause.statusCode === 401) void logout();
        return toPaymentUiError(cause);
      }
      return toPaymentUiError(new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN'));
    },
    [logout],
  );

  const reload = useCallback(async (): Promise<void> => {
    if (mountedRef.current) {
      setStatus('loading');
      setError(null);
    }
    try {
      const result = await walletService.getWallet(...ownerArgs);
      if (mountedRef.current) {
        setWallet(result);
        setStatus('success');
      }
    } catch (cause: unknown) {
      const uiError = handleError(cause);
      if (mountedRef.current) {
        setError(uiError);
        setStatus('error');
      }
    }
  }, [handleError, isProfessional]);

  useEffect(() => {
    mountedRef.current = true;
    void reload();
    return () => {
      mountedRef.current = false;
    };
  }, [reload]);

  /** Devuelve la billetera con el saldo nuevo, o `null` si falló o ya había una recarga en curso. */
  const topUp = useCallback(
    async (amount: number): Promise<WalletResponse | null> => {
      if (topUpInFlightRef.current) return null;
      topUpInFlightRef.current = true;
      if (mountedRef.current) {
        setIsTopUpLoading(true);
        setTopUpError(null);
      }
      try {
        const result = await walletService.topUp(amount, ...ownerArgs);
        if (mountedRef.current) setWallet(result);
        return result;
      } catch (cause: unknown) {
        const uiError = handleError(cause);
        if (mountedRef.current) setTopUpError(uiError);
        return null;
      } finally {
        topUpInFlightRef.current = false;
        if (mountedRef.current) setIsTopUpLoading(false);
      }
    },
    [handleError, isProfessional],
  );

  const dismissTopUpError = useCallback(() => setTopUpError(null), []);

  return { wallet, status, error, reload, topUp, isTopUpLoading, topUpError, dismissTopUpError };
}
