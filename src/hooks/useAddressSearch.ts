/**
 * US 4B: hook de búsqueda de direcciones con debounce para el
 * autocompletado del formulario de solicitudes.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GEOCODING_DEBOUNCE_MS,
  GEOCODING_MIN_QUERY_LENGTH,
  geocodingService,
  type AddressCandidateDTO,
  type GeocodingApiError,
} from '../services/geocodingService';

export type AddressSearchStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseAddressSearchResult {
  readonly status: AddressSearchStatus;
  readonly candidates: readonly AddressCandidateDTO[];
  readonly errorMessage: string | null;
  /** Invalida el resultado anterior y desactiva las próximas búsquedas. */
  readonly reset: () => void;
}

interface UseAddressSearchOptions {
  /** Búsqueda deshabilitada (por ejemplo, en modo de ingreso manual). */
  readonly disabled?: boolean;
  /** Servicio reemplazable para pruebas. */
  readonly service?: {
    search(query: string): Promise<readonly AddressCandidateDTO[]>;
  };
}

/**
 * Busca candidatos cada vez que la consulta cambia (debounce integrado).
 * Un cambio de query mientras corre una búsqueda la cancela lógicamente:
 * solo se renderiza el resultado de la última consulta emitida.
 */
export function useAddressSearch(
  query: string,
  options: UseAddressSearchOptions = {},
): UseAddressSearchResult {
  const { disabled = false, service = geocodingService } = options;

  const [status, setStatus] = useState<AddressSearchStatus>('idle');
  const [candidates, setCandidates] = useState<readonly AddressCandidateDTO[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isActiveRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    isActiveRef.current = true;
    return () => {
      isMountedRef.current = false;
      isActiveRef.current = false;
    };
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setCandidates([]);
    setErrorMessage(null);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    if (disabled || trimmed.length < GEOCODING_MIN_QUERY_LENGTH) {
      return;
    }

    const timer = window.setTimeout(() => {
      setStatus('loading');
      const currentActive = isActiveRef;

      service
        .search(trimmed)
        .then((found) => {
          if (!isMountedRef.current || !currentActive.current) {
            return;
          }
          isActiveRef.current = true;
          setCandidates(found);
          setErrorMessage(null);
          setStatus('success');
        })
        .catch((error: GeocodingApiError | unknown) => {
          if (!isMountedRef.current || !currentActive.current) {
            return;
          }
          setCandidates([]);
          setErrorMessage(
            error instanceof Error && error.message.trim().length > 0
              ? error.message
              : 'No se pudo buscar la dirección.',
          );
          setStatus('error');
        });
    }, GEOCODING_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, disabled, service]);

  return { status, candidates, errorMessage, reset };
}
