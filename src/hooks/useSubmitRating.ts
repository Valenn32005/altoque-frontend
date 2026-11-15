/**
 * Hook de publicación de calificaciones (US 6, US 7 y US 25):
 * Componente UI -> hook -> service. Incluye anti-doble-envío para que un
 * doble clic no dispare dos peticiones.
 */
import { useCallback, useRef, useState } from 'react';
import { ratingService } from '../services/ratingService';
import type {
  RatingUiError,
  RatingVariant,
  ReviewCreatedResponse,
  SubmitRatingPayload,
} from '../types/rating';
import { toRatingUiError } from '../types/rating';

export type SubmitRatingStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseSubmitRatingResult {
  readonly status: SubmitRatingStatus;
  readonly error: RatingUiError | null;
  readonly review: ReviewCreatedResponse | null;
  /**
   * Publica la calificación de la variante indicada. Devuelve la respuesta o
   * `null` si falló o se ignoró un segundo intento concurrente.
   */
  readonly submit: (
    variant: RatingVariant,
    requestId: number,
    payload: SubmitRatingPayload,
  ) => Promise<ReviewCreatedResponse | null>;
  /** Limpia el estado para una nueva apertura del formulario. */
  readonly reset: () => void;
}

export function useSubmitRating(): UseSubmitRatingResult {
  const [status, setStatus] = useState<SubmitRatingStatus>('idle');
  const [error, setError] = useState<RatingUiError | null>(null);
  const [review, setReview] = useState<ReviewCreatedResponse | null>(null);
  const isSubmittingRef = useRef(false);

  const reset = useCallback((): void => {
    if (isSubmittingRef.current) {
      return;
    }
    setStatus('idle');
    setError(null);
    setReview(null);
  }, []);

  const submit = useCallback(
    async (
      variant: RatingVariant,
      requestId: number,
      payload: SubmitRatingPayload,
    ): Promise<ReviewCreatedResponse | null> => {
      if (isSubmittingRef.current) {
        return null;
      }

      isSubmittingRef.current = true;
      setStatus('submitting');
      setError(null);
      setReview(null);

      try {
        const result =
          variant === 'service'
            ? await ratingService.submitServiceReview(requestId, payload)
            : variant === 'client'
              ? await ratingService.submitClientReview(requestId, payload)
              : await ratingService.submitCommunityReview(requestId, payload);
        setReview(result);
        setStatus('success');
        return result;
      } catch (cause: unknown) {
        setError(toRatingUiError(cause));
        setStatus('error');
        return null;
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [],
  );

  return { status, error, review, submit, reset };
}
