import { useCallback, useRef, useState } from 'react';
import {
  SUBSCRIPTION_ERROR_MESSAGES,
  subscriptionService,
} from '../services/subscriptionService';
import { getSubscriptionErrorMessage } from '../utils/subscriptionErrorMessages';
import type {
  BillingCycle,
  CancelRenewalResponse,
  FriendlyPaymentMethod,
  SubscriptionCheckoutResponse,
} from '../types/subscription';

/** Mapeo amigable → código técnico simulado; el usuario nunca ve los códigos. */
export function paymentMethodCodeFor(method: FriendlyPaymentMethod): 'APRO' | 'WALLET' {
  return method === 'wallet' ? 'WALLET' : 'APRO';
}

export interface UseCheckoutSubscriptionResult {
  checkout: (options: {
    planCode: 'PRO' | 'MAX';
    billingCycle: BillingCycle;
    paymentMethod?: FriendlyPaymentMethod;
    /** Código técnico del medio de pago (tarjeta de prueba APRO/OTHE/FUND o WALLET). */
    paymentMethodCode?: 'APRO' | 'OTHE' | 'FUND' | 'WALLET';
  }) => Promise<SubscriptionCheckoutResponse | null>;
  cancelRenewal: () => Promise<CancelRenewalResponse | null>;
  isSubmitting: boolean;
  error: string | null;
  clearError: () => void;
}

/** Checkout y cancelación con guard contra doble submit. */
export function useCheckoutSubscription(): UseCheckoutSubscriptionResult {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const run = useCallback(async <T,>(operation: () => Promise<T>, fallback: string): Promise<T | null> => {
    if (inFlightRef.current) return null;
    inFlightRef.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      return await operation();
    } catch (err: unknown) {
      setError(getSubscriptionErrorMessage(err, fallback));
      return null;
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  }, []);

  const checkout = useCallback(
    (options: {
      planCode: 'PRO' | 'MAX';
      billingCycle: BillingCycle;
      paymentMethod?: FriendlyPaymentMethod;
      paymentMethodCode?: 'APRO' | 'OTHE' | 'FUND' | 'WALLET';
    }) =>
      run(
        () =>
          subscriptionService.checkout({
            planCode: options.planCode,
            billingCycle: options.billingCycle,
            paymentMethodCode:
              options.paymentMethodCode ?? paymentMethodCodeFor(options.paymentMethod ?? 'card'),
          }),
        SUBSCRIPTION_ERROR_MESSAGES.CHECKOUT,
      ),
    [run],
  );

  const cancelRenewal = useCallback(
    () => run(() => subscriptionService.cancelRenewal(), SUBSCRIPTION_ERROR_MESSAGES.CANCEL),
    [run],
  );

  return {
    checkout,
    cancelRenewal,
    isSubmitting,
    error,
    clearError: () => setError(null),
  };
}
