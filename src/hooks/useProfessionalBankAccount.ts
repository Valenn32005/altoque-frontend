/**
 * Hook de la cuenta bancaria vinculada del profesional (US 13): carga (con el caso "sin cuenta"),
 * guardado con anti-doble-envío y errores por campo del backend.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { bankAccountService } from '../services/bankAccountService';
import {
  toBankAccountUiError,
  type BankAccountUiError,
  type ProfessionalBankAccount,
  type SaveBankAccountRequest,
  type SaveBankAccountResponse,
} from '../types/bankAccount';

export type BankAccountLoadStatus = 'loading' | 'ready' | 'error';
export type BankAccountSaveStatus = 'idle' | 'saving' | 'success' | 'error';

export interface UseProfessionalBankAccountResult {
  readonly loadStatus: BankAccountLoadStatus;
  /** Cuenta vinculada; null si el profesional todavía no registró una (204). */
  readonly account: ProfessionalBankAccount | null;
  readonly loadError: BankAccountUiError | null;
  readonly saveStatus: BankAccountSaveStatus;
  readonly saveError: BankAccountUiError | null;
  /** Liquidaciones pendientes que se transfirieron en el último guardado; null si no hubo guardado. */
  readonly transferredPendingCount: number | null;
  readonly reload: () => void;
  /** Devuelve la respuesta o null si falló o se ignoró un segundo envío concurrente. */
  readonly save: (request: SaveBankAccountRequest) => Promise<SaveBankAccountResponse | null>;
  /** Limpia el resultado del último guardado (mensaje de éxito o error). */
  readonly resetSave: () => void;
}

export function useProfessionalBankAccount(): UseProfessionalBankAccountResult {
  const [loadStatus, setLoadStatus] = useState<BankAccountLoadStatus>('loading');
  const [account, setAccount] = useState<ProfessionalBankAccount | null>(null);
  const [loadError, setLoadError] = useState<BankAccountUiError | null>(null);
  const [saveStatus, setSaveStatus] = useState<BankAccountSaveStatus>('idle');
  const [saveError, setSaveError] = useState<BankAccountUiError | null>(null);
  const [transferredPendingCount, setTransferredPendingCount] = useState<number | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);
  const savingRef = useRef(false);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoadStatus('loading');
    setLoadError(null);

    bankAccountService
      .getBankAccount()
      .then((response) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setAccount(response);
        setLoadStatus('ready');
      })
      .catch((cause: unknown) => {
        if (requestIdRef.current !== requestId) {
          return;
        }
        setLoadError(toBankAccountUiError(cause));
        setLoadStatus('error');
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [reloadToken]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  const save = useCallback(
    async (request: SaveBankAccountRequest): Promise<SaveBankAccountResponse | null> => {
      if (savingRef.current) {
        return null;
      }
      savingRef.current = true;
      setSaveStatus('saving');
      setSaveError(null);

      try {
        const response = await bankAccountService.updateBankAccount(request);
        const { transferredPendingCount: transferred, ...savedAccount } = response;
        setAccount(savedAccount);
        setTransferredPendingCount(transferred);
        setSaveStatus('success');
        return response;
      } catch (cause: unknown) {
        setSaveError(toBankAccountUiError(cause));
        setSaveStatus('error');
        return null;
      } finally {
        savingRef.current = false;
      }
    },
    [],
  );

  const resetSave = useCallback(() => {
    if (savingRef.current) {
      return;
    }
    setSaveStatus('idle');
    setSaveError(null);
    setTransferredPendingCount(null);
  }, []);

  return {
    loadStatus,
    account,
    loadError,
    saveStatus,
    saveError,
    transferredPendingCount,
    reload,
    save,
    resetSave,
  };
}
