/**
 * Hook de liquidaciones del profesional (US 13): lista paginada y detección de fondos sin
 * transferir. Hay fondos pendientes si la página cargada trae liquidaciones PENDING_TRANSFER
 * o si el profesional todavía no vinculó una cuenta y ya tiene liquidaciones (las pendientes
 * pueden estar en otra página). La consulta de la cuenta no bloquea la lista si falla.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { bankAccountService } from '../services/bankAccountService';
import { settlementService } from '../services/settlementService';
import {
  toSettlementUiError,
  type PagedProfessionalSettlementsResponse,
  type SettlementUiError,
} from '../types/settlement';

export const SETTLEMENTS_PAGE_SIZE = 10;

export type ProfessionalSettlementsStatus = 'loading' | 'success' | 'error';

export interface UseProfessionalSettlementsResult {
  readonly status: ProfessionalSettlementsStatus;
  readonly data: PagedProfessionalSettlementsResponse | null;
  readonly error: SettlementUiError | null;
  /** Página actual (base 0). */
  readonly page: number;
  readonly setPage: (page: number) => void;
  readonly reload: () => void;
  /** Cantidad de liquidaciones PENDING_TRANSFER en la página cargada. */
  readonly pendingOnPage: number;
  /** true si hay fondos pendientes de transferir por falta de cuenta vinculada. */
  readonly hasPendingTransfer: boolean;
}

export function useProfessionalSettlements(): UseProfessionalSettlementsResult {
  const [status, setStatus] = useState<ProfessionalSettlementsStatus>('loading');
  const [data, setData] = useState<PagedProfessionalSettlementsResponse | null>(null);
  const [error, setError] = useState<SettlementUiError | null>(null);
  const [page, setPageState] = useState(0);
  const [reloadToken, setReloadToken] = useState(0);
  const [hasAccount, setHasAccount] = useState<boolean | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setStatus('loading');
    setError(null);

    settlementService
      .listSettlements({ page, size: SETTLEMENTS_PAGE_SIZE })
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
        setError(toSettlementUiError(cause));
        setStatus('error');
      });

    bankAccountService
      .getBankAccount()
      .then((account) => {
        if (requestIdRef.current === requestId) {
          setHasAccount(account !== null);
        }
      })
      .catch(() => {
        // No bloquea la lista: se decide solo por las liquidaciones de la página.
        if (requestIdRef.current === requestId) {
          setHasAccount(null);
        }
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [page, reloadToken]);

  const setPage = useCallback((next: number) => setPageState(Math.max(0, next)), []);
  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  const pendingOnPage = data?.content.filter((item) => item.status === 'PENDING_TRANSFER').length ?? 0;
  const noAccountWithSettlements = hasAccount === false && (data?.totalElements ?? 0) > 0;

  return {
    status,
    data,
    error,
    page,
    setPage,
    reload,
    pendingOnPage,
    hasPendingTransfer: status === 'success' && (pendingOnPage > 0 || noAccountWithSettlements),
  };
}
