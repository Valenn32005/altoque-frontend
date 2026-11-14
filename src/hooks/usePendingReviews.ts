/**
 * Hook de calificaciones pendientes del usuario autenticado (US 6 / US 7).
 *
 * Combina:
 * - Carga inicial: `GET /api/v1/reviews/pending` (servicio).
 * - Tiempo real: eventos SSE del chat stream (`pending-review` y `rating-submitted`)
 *   para abrir/cerrar el modal sin recargar la app.
 *
 * Devuelve las pendientes en orden cronológico (las más viejas primero) para que
 * la UI pueda mostrar un modal por vez.
 */
import { useCallback, useEffect, useState } from 'react';
import { ratingService } from '../services/ratingService';
import { subscribeChatStream, type ChatStreamEvent } from '../services/chatStream';
import type { PendingReviewDto } from '../types/rating';

export type PendingReviewsStatus = 'idle' | 'loading' | 'success' | 'error';

function sortChronologically(
  entries: readonly PendingReviewDto[],
): readonly PendingReviewDto[] {
  return [...entries].sort((a, b) => {
    const aTime = a.closedAt ? new Date(a.closedAt).getTime() : 0;
    const bTime = b.closedAt ? new Date(b.closedAt).getTime() : 0;
    if (aTime !== bTime) {
      return aTime - bTime;
    }
    return a.serviceRequestId - b.serviceRequestId;
  });
}

export function usePendingReviews() {
  const [status, setStatus] = useState<PendingReviewsStatus>('idle');
  const [pending, setPending] = useState<readonly PendingReviewDto[]>([]);

  const load = useCallback(async (): Promise<void> => {
    setStatus('loading');
    try {
      const result = await ratingService.getPendingReviews();
      setPending(sortChronologically(result));
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const unsubscribe = subscribeChatStream((event: ChatStreamEvent) => {
      if (event.type === 'pending-review') {
        const payload = event.payload;
        const dto: PendingReviewDto = {
          serviceRequestId: payload.serviceRequestId,
          serviceTitle: payload.serviceTitle ?? '',
          role: payload.role ?? 'CLIENT',
          targetName: payload.targetName ?? '',
          closedAt: null,
        };
        setPending((current) => {
          const next = [...current];
          const index = next.findIndex(
            (entry) =>
              entry.serviceRequestId === dto.serviceRequestId &&
              entry.role === dto.role,
          );
          if (index >= 0) {
            next[index] = dto;
          } else {
            next.push(dto);
          }
          return sortChronologically(next);
        });
      }

      if (event.type === 'rating-submitted') {
        const { serviceRequestId } = event.payload;
        setPending((current) => current.filter((entry) => entry.serviceRequestId !== serviceRequestId));
      }
    });

    return unsubscribe;
  }, []);

  const reload = useCallback((): void => {
    void load();
  }, [load]);

  return { status, pending, reload };
}
