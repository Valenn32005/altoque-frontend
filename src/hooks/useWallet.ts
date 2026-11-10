import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { walletService } from '../services/walletService';
import { PaymentApiError, PAYMENT_ERROR_MESSAGES, toPaymentUiError, type PaymentUiError } from '../types/payment';
import type { WalletResponse } from '../types/wallet';

export type WalletStatus = 'loading' | 'success' | 'error';
export function useWallet() {
  const { logout } = useAuth();
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [status, setStatus] = useState<WalletStatus>('loading');
  const [error, setError] = useState<PaymentUiError | null>(null);
  const [topUpError, setTopUpError] = useState<PaymentUiError | null>(null);
  const [isTopUpLoading, setTopUpLoading] = useState(false);
  const mounted = useRef(true);
  const activeTopUp = useRef(false);
  useEffect(() => { mounted.current = true; void reload(); return () => { mounted.current = false; }; }, []);
  const handleError = useCallback((e: unknown): PaymentUiError => {
    if (e instanceof PaymentApiError) {
      if (e.statusCode === 401) void logout();
      return toPaymentUiError(e);
    }
    return toPaymentUiError(new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN'));
  }, [logout]);
  const reload = useCallback(async () => {
    if (mounted.current) { setStatus('loading'); setError(null); }
    try { const result = await walletService.getWallet(); if (mounted.current) { setWallet(result); setStatus('success'); } }
    catch (e) { const next = handleError(e); if (mounted.current) { setError(next); setStatus('error'); } }
  }, [handleError]);
  const topUp = useCallback(async (amount: number) => {
    if (activeTopUp.current) return null;
    activeTopUp.current = true; if (mounted.current) { setTopUpLoading(true); setTopUpError(null); }
    try { const result = await walletService.topUp(amount); if (mounted.current) setWallet(result); return result; }
    catch (e) { const next = handleError(e); if (mounted.current) setTopUpError(next); return null; }
    finally { activeTopUp.current = false; if (mounted.current) setTopUpLoading(false); }
  }, [handleError]);
  const dismissTopUpError = useCallback(() => setTopUpError(null), []);
  return { wallet, status, error, reload, topUp, isTopUpLoading, topUpError, dismissTopUpError };
}
