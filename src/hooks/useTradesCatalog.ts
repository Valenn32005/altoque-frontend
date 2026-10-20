import { useCallback, useEffect, useRef, useState } from 'react';
import type { Trade } from '../types/auth';
import type { TradesCatalogState } from '../types/professionalRegistration';
import { authService } from '../services/authService';

const LOAD_ERROR =
  'No pudimos cargar los oficios. Revisá tu conexión e intentá nuevamente.';
const SERVER_ERROR = 'No pudimos cargar los oficios. Intentá nuevamente en unos instantes.';

interface ServerErrorLike {
  status?: number;
}

function resolveError(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    (error as ServerErrorLike).status !== undefined
  ) {
    return SERVER_ERROR;
  }
  return LOAD_ERROR;
}

export interface UseTradesCatalogResult extends TradesCatalogState {
  reload: () => void;
}

export function useTradesCatalog(): UseTradesCatalogResult {
  const [state, setState] = useState<TradesCatalogState>({
    status: 'loading',
    trades: [],
    error: null,
  });
  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    // React StrictMode invoca setup->cleanup->setup en desarrollo: el flag
    // debe restablecerse en cada setup para no descartar resultados válidos.
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const currentRequest = requestId.current + 1;
    requestId.current = currentRequest;

    setState((current) => ({
      status: 'loading',
      trades: current.trades,
      error: null,
    }));

    try {
      const trades: Trade[] = await authService.listTrades();
      if (!mounted.current || requestId.current !== currentRequest) {
        return;
      }
      setState({
        status: trades.length > 0 ? 'success' : 'empty',
        trades,
        error: null,
      });
    } catch (error) {
      if (!mounted.current || requestId.current !== currentRequest) {
        return;
      }
      setState({ status: 'error', trades: [], error: resolveError(error) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    void load();
  }, [load]);

  return { ...state, reload };
}
