/**
 * Hook de la reputación de un cliente para la comunidad profesional (US 25).
 *
 * Se usa al cotizar: muestra promedio combinado, distribución por estrellas y
 * comentarios de colegas. Solo se consulta cuando hay `clientId`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ratingService } from '../services/ratingService';
import type {
  CommunityReviewsResponse,
  RatingUiError,
} from '../types/rating';
import { toRatingUiError } from '../types/rating';

export type ClientCommunityReviewsStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseClientCommunityReviewsResult {
  readonly status: ClientCommunityReviewsStatus;
  readonly data: CommunityReviewsResponse | null;
  readonly error: RatingUiError | null;
  readonly reload: () => void;
}

export function useClientCommunityReviews(
  clientId: number | null,
): UseClientCommunityReviewsResult {
  const [status, setStatus] = useState<ClientCommunityReviewsStatus>('idle');
  const [data, setData] = useState<CommunityReviewsResponse | null>(null);
  const [error, setError] = useState<RatingUiError | null>(null);
  const reloadTokenRef = useRef(0);

  const load = useCallback(async (id: number, token: number): Promise<void> => {
    setStatus('loading');
    setError(null);
    try {
      const result = await ratingService.getClientCommunityReviews(id);
      // Ignora respuestas de una recarga reemplazada.
      if (reloadTokenRef.current === token) {
        setData(result);
        setStatus('success');
      }
    } catch (cause: unknown) {
      if (reloadTokenRef.current === token) {
        setError(toRatingUiError(cause));
        setStatus('error');
      }
    }
  }, []);

  useEffect(() => {
    if (clientId === null) {
      setStatus('idle');
      setData(null);
      setError(null);
      return;
    }

    reloadTokenRef.current += 1;
    void load(clientId, reloadTokenRef.current);
  }, [clientId, load]);

  const reload = useCallback((): void => {
    if (clientId === null) {
      return;
    }
    reloadTokenRef.current += 1;
    void load(clientId, reloadTokenRef.current);
  }, [clientId, load]);

  return { status, data, error, reload };
}
