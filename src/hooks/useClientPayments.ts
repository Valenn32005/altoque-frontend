/**
 * Hook del historial de pagos del cliente (US 13): carga paginada con estado y recarga.
 * Ignora respuestas de pedidos anteriores si el usuario cambia de página rápido.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { paymentService } from '../services/paymentService';
import {
  toPaymentUiError,
  type PagedClientPaymentsResponse,
  type PaymentUiError,
} from '../types/payment';

export const CLIENT_PAYMENTS_PAGE_SIZE = 10;

export type ClientPaymentsStatus = 'loading' | 'success' | 'error';

export interface UseClientPaymentsResult {
  readonly status: ClientPaymentsStatus;
  readonly data: PagedClientPaymentsResponse | null;
  readonly error: PaymentUiError | null;
  /** Página actual (base 0). */
  readonly page: number;
  readonly setPage: (page: number) => void;
  readonly reload: () => void;
}

export function useClientPayments(): UseClientPaymentsResult {
  const [status, setStatus] = useState<ClientPaymentsStatus>('loading');
  const [data, setData] = useState<PagedClientPaymentsResponse | null>(null);
  const [error, setError] = useState<PaymentUiError | null>(null);
  const [page, setPageState] = useState(0);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setStatus('loading');
    setError(null);

    paymentService
      .listClientPayments({ page, size: CLIENT_PAYMENTS_PAGE_SIZE })
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setData(response);
        setStatus('success');
      })
      .catch((cause: unknown) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setError(toPaymentUiError(cause));
        setStatus('error');
      });

    return () => {
      // Invalida la respuesta pendiente al desmontar o cambiar de página.
      requestIdRef.current += 1;
    };
  }, [page, reloadToken]);

  const setPage = useCallback((next: number) => {
    setPageState(Math.max(0, next));
  }, []);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  return { status, data, error, page, setPage, reload };
}
