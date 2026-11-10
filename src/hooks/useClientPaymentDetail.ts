/**
 * Hook del detalle de un pago propio (US 13). Un id inválido, ajeno o inexistente
 * termina como RESOURCE_NOT_FOUND ("no encontrado") sin revelar si el pago existe.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { paymentService } from '../services/paymentService';
import {
  PAYMENT_ERROR_MESSAGES,
  toPaymentUiError,
  type ClientPaymentDetail,
  type PaymentUiError,
} from '../types/payment';

export type ClientPaymentDetailStatus = 'loading' | 'success' | 'error';

export interface UseClientPaymentDetailResult {
  readonly status: ClientPaymentDetailStatus;
  readonly payment: ClientPaymentDetail | null;
  readonly error: PaymentUiError | null;
  readonly reload: () => void;
}

const NOT_FOUND_ERROR: PaymentUiError = {
  code: 'RESOURCE_NOT_FOUND',
  message: PAYMENT_ERROR_MESSAGES.RESOURCE_NOT_FOUND,
  isNetworkError: false,
  fields: [],
};

export function useClientPaymentDetail(paymentId: number | null): UseClientPaymentDetailResult {
  const [status, setStatus] = useState<ClientPaymentDetailStatus>(paymentId === null ? 'error' : 'loading');
  const [payment, setPayment] = useState<ClientPaymentDetail | null>(null);
  const [error, setError] = useState<PaymentUiError | null>(paymentId === null ? NOT_FOUND_ERROR : null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (paymentId === null) {
      setPayment(null);
      setError(NOT_FOUND_ERROR);
      setStatus('error');
      return undefined;
    }

    setStatus('loading');
    setError(null);

    paymentService
      .getClientPaymentDetail(paymentId)
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setPayment(response);
        setStatus('success');
      })
      .catch((cause: unknown) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setPayment(null);
        setError(toPaymentUiError(cause));
        setStatus('error');
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [paymentId, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  return { status, payment, error, reload };
}
