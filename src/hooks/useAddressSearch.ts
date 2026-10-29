/**
 * US 4B: hook de búsqueda de direcciones para el autocompletado del
 * formulario de solicitudes. Dispara la consulta **solo** cuando el usuario
 * la confirma (Enter o botón Buscar); no hay búsqueda por pulsación ni
 * debounce, para no consumir cuota de la API Georef.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GEOCODING_MIN_QUERY_LENGTH,
  geocodingService,
  type AddressCandidateDTO,
} from '../services/geocodingService';

export type AddressSearchStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseAddressSearchResult {
  readonly status: AddressSearchStatus;
  readonly candidates: readonly AddressCandidateDTO[];
  readonly errorMessage: string | null;
  /**
   * Lanza la búsqueda con la consulta y provincia actuales. Devuelve true si
   * la consulta partió (datos suficientes) y false si se ignoró.
   */
  readonly search: (query: string, province: string) => boolean;
  /** Limpia el resultado anterior y devuelve al estado inicial. */
  readonly reset: () => void;
}

/**
 * Solo se renderiza el resultado de la última consulta emitida: si el
 * usuario lanza otra búsqueda mientras corre una, la anterior queda
 * obsoleta y su respuesta se descarta.
 */
export function useAddressSearch(
  service: { search(query: string, province: string): Promise<readonly AddressCandidateDTO[]> } = geocodingService,
): UseAddressSearchResult {
  const [status, setStatus] = useState<AddressSearchStatus>('idle');
  const [candidates, setCandidates] = useState<readonly AddressCandidateDTO[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const activeTokenRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const reset = useCallback(() => {
    activeTokenRef.current += 1;
    setStatus('idle');
    setCandidates([]);
    setErrorMessage(null);
  }, []);

  const search = useCallback((query: string, province: string): boolean => {
    const trimmedQuery = query.trim();
    const trimmedProvince = province.trim();

    if (trimmedQuery.length < GEOCODING_MIN_QUERY_LENGTH || trimmedProvince.length === 0) {
      return false;
    }

    const token = ++activeTokenRef.current;
    setStatus('loading');
    setErrorMessage(null);
    setCandidates([]);

    service
      .search(trimmedQuery, trimmedProvince)
      .then((found) => {
        if (!isMountedRef.current || activeTokenRef.current !== token) {
          return;
        }
        setCandidates(found);
        setErrorMessage(null);
        setStatus('success');
      })
      .catch((error: unknown) => {
        if (!isMountedRef.current || activeTokenRef.current !== token) {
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

    return true;
  }, [service]);

  return { status, candidates, errorMessage, search, reset };
}
