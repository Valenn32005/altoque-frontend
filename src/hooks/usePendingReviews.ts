/**
 * Hook de calificaciones pendientes del usuario autenticado (US 6 / US 7).
 *
 * Combina:
 * - Carga inicial: `GET /api/v1/reviews/pending` (servicio).
 * - Tiempo real: eventos SSE del chat stream (`pending-review` y `rating-submitted`)
 *   para abrir/cerrar el modal sin recargar la app.
 * - Resincronización: al reconectar el stream y al volver el foco/visibilidad a
 *   la pestaña, sin polling periódico.
 * - Aviso local (`realtimeEvents`) para que una calificación enviada desde otra
 *   pantalla se refleje aunque el SSE esté caído.
 *
 * Devuelve las pendientes únicas (por solicitud + rol) en orden cronológico
 * (las más viejas primero) para que la UI pueda mostrar un modal por vez.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ratingService } from '../services/ratingService';
import { subscribeChatStream, type ChatStreamEvent } from '../services/chatStream';
import { subscribeRatingSubmitted } from '../services/realtimeEvents';
import type { PendingReviewDto } from '../types/rating';

export type PendingReviewsStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UsePendingReviewsOptions {
  /** `false` evita la consulta y las suscripciones (por ejemplo, para otro rol). */
  readonly enabled?: boolean;
}

type PendingRole = PendingReviewDto['role'];

function pendingKey(entry: PendingReviewDto): string {
  return `${entry.serviceRequestId}:${entry.role}`;
}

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

/** Quita duplicados por solicitud + rol conservando la primera aparición. */
function dedupe(entries: readonly PendingReviewDto[]): readonly PendingReviewDto[] {
  const unique = new Map<string, PendingReviewDto>();
  entries.forEach((entry) => {
    if (!unique.has(pendingKey(entry))) {
      unique.set(pendingKey(entry), entry);
    }
  });
  return [...unique.values()];
}

export function usePendingReviews(options: UsePendingReviewsOptions = {}) {
  const { enabled = true } = options;
  const [status, setStatus] = useState<PendingReviewsStatus>('idle');
  const [pending, setPending] = useState<readonly PendingReviewDto[]>([]);
  /** Descarta respuestas viejas cuando hay recargas superpuestas. */
  const requestSequenceRef = useRef(0);

  const load = useCallback(async (): Promise<void> => {
    if (!enabled) {
      return;
    }
    requestSequenceRef.current += 1;
    const sequence = requestSequenceRef.current;
    setStatus('loading');
    try {
      const result = await ratingService.getPendingReviews();
      if (sequence !== requestSequenceRef.current) {
        return;
      }
      setPending(sortChronologically(dedupe(result)));
      setStatus('success');
    } catch {
      if (sequence !== requestSequenceRef.current) {
        return;
      }
      setStatus('error');
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      requestSequenceRef.current += 1;
      setPending([]);
      setStatus('idle');
      return;
    }
    void load();
    return () => {
      // Invalida cualquier respuesta en vuelo al desmontar o deshabilitar.
      requestSequenceRef.current += 1;
    };
  }, [enabled, load]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const unsubscribe = subscribeChatStream((event: ChatStreamEvent) => {
      if (event.type === 'connected') {
        // El backend no reenvía eventos perdidos: al reconectar se consulta de nuevo.
        if (event.reconnected) {
          void load();
        }
        return;
      }

      if (event.type === 'pending-review') {
        const payload = event.payload;
        const dto: PendingReviewDto = {
          serviceRequestId: payload.serviceRequestId,
          serviceTitle: payload.serviceTitle ?? '',
          tradeName: payload.tradeName ?? null,
          role: payload.role ?? 'CLIENT',
          targetName: payload.targetName ?? '',
          closedAt: payload.completedAt ?? null,
        };
        setPending((current) => {
          const index = current.findIndex(
            (entry) => pendingKey(entry) === pendingKey(dto),
          );
          if (index < 0) {
            return sortChronologically([...current, dto]);
          }
          // El evento puede no traer todos los datos: conservamos los de la
          // carga inicial para no perder la referencia del trabajo ni alterar
          // el orden de la cola.
          const next = [...current];
          next[index] = {
            ...next[index],
            serviceTitle: dto.serviceTitle || next[index].serviceTitle,
            tradeName: dto.tradeName ?? next[index].tradeName,
            targetName: dto.targetName || next[index].targetName,
            closedAt: dto.closedAt ?? next[index].closedAt,
          };
          return next;
        });
      }

      if (event.type === 'rating-submitted') {
        const { serviceRequestId, role } = event.payload;
        setPending((current) =>
          current.filter(
            (entry) =>
              !(
                entry.serviceRequestId === serviceRequestId &&
                (role === undefined || entry.role === role)
              ),
          ),
        );
      }
    });

    return unsubscribe;
  }, [enabled, load]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    return subscribeRatingSubmitted(({ serviceRequestId, role }) => {
      setPending((current) =>
        current.filter(
          (entry) =>
            !(
              entry.serviceRequestId === serviceRequestId &&
              (role === undefined || entry.role === role)
            ),
        ),
      );
    });
  }, [enabled]);

  // Red de seguridad sin polling: al volver a la pestaña se consulta de nuevo.
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const handleFocus = (): void => {
      void load();
    };
    const handleVisibility = (): void => {
      if (document.visibilityState === 'visible') {
        void load();
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, load]);

  const reload = useCallback((): void => {
    void load();
  }, [load]);

  /** Quita una pendiente ya calificada sin esperar al próximo refetch. */
  const remove = useCallback(
    (serviceRequestId: number, role?: PendingRole): void => {
      setPending((current) =>
        current.filter(
          (entry) =>
            !(
              entry.serviceRequestId === serviceRequestId &&
              (role === undefined || entry.role === role)
            ),
        ),
      );
    },
    [],
  );

  return { status, pending, reload, remove };
}
