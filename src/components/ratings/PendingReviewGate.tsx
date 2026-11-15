/**
 * Gate global de calificaciones pendientes del Cliente (US 6).
 *
 * Se monta una sola vez en `AppLayout`, fuera de las rutas, para que el modal
 * aparezca en cualquier pantalla (Dashboard, chat, perfil, etc.) sin depender
 * de "Mis solicitudes". Solo actúa con sesión activa de rol `CLIENT`.
 *
 * - Al montar / iniciar sesión consulta `GET /api/v1/reviews/pending`.
 * - Los eventos SSE `pending-review` y `rating-submitted` actualizan la cola.
 * - Muestra una pendiente por vez, en orden cronológico.
 * - Al publicar se quita de la cola y se avisa por el bus local para que otras
 *   vistas (Mis solicitudes) se sincronicen aunque el SSE esté caído.
 * - Si el Cliente lo cierra sin calificar, se oculta solo para esta sesión de
 *   la app: vuelve a aparecer al próximo inicio de sesión/apertura y sigue
 *   disponible desde "Mis solicitudes".
 */
import { useCallback, useEffect, useState } from 'react';
import { RatingModal } from './RatingModal';
import { useAuth } from '../../hooks/useAuth';
import { usePendingReviews } from '../../hooks/usePendingReviews';
import { useSubmitRating } from '../../hooks/useSubmitRating';
import { connectChatStream } from '../../services/chatStream';
import {
  emitRatingSubmitted,
  emitRealtimeToast,
} from '../../services/realtimeEvents';
import type { SubmitRatingPayload } from '../../types/rating';

export const PENDING_REVIEW_DISMISS_LABEL = 'Ahora no';

export function PendingReviewGate() {
  const { user, isAuthenticated } = useAuth();
  const isClient = isAuthenticated && user?.role === 'CLIENT';
  const { pending, remove } = usePendingReviews({ enabled: isClient });
  const { submit, status, error, reset } = useSubmitRating();
  const [dismissedIds, setDismissedIds] = useState<ReadonlySet<number>>(
    new Set(),
  );
  const [ratedIds, setRatedIds] = useState<ReadonlySet<number>>(new Set());

  // Aseguramos el canal SSE aunque la pantalla actual no monte DashboardLayout.
  useEffect(() => {
    if (isClient) {
      connectChatStream();
    }
  }, [isClient]);

  // Un cambio de usuario (login/logout/cambio de rol) reinicia el descarte:
  // las pendientes reales siguen en backend y deben volver a mostrarse.
  const userId = user?.id;
  const userRole = user?.role;
  useEffect(() => {
    setDismissedIds(new Set());
    setRatedIds(new Set());
    reset();
  }, [userId, userRole, reset]);

  const active = pending.find(
    (entry) =>
      entry.role === 'CLIENT' &&
      !dismissedIds.has(entry.serviceRequestId) &&
      !ratedIds.has(entry.serviceRequestId),
  );

  const dismissActive = useCallback(() => {
    if (active === undefined) {
      return;
    }
    const serviceRequestId = active.serviceRequestId;
    setDismissedIds((current) => new Set(current).add(serviceRequestId));
    reset();
  }, [active, reset]);

  const submitActive = useCallback(
    (payload: SubmitRatingPayload) => {
      if (active === undefined) {
        return;
      }
      const { serviceRequestId, targetName } = active;
      void submit('service', serviceRequestId, payload).then((result) => {
        if (result === null) {
          return;
        }
        setRatedIds((current) => new Set(current).add(serviceRequestId));
        remove(serviceRequestId, 'CLIENT');
        emitRatingSubmitted({ serviceRequestId, role: 'CLIENT' });
        emitRealtimeToast({
          title: 'Calificación publicada',
          message: `Gracias por calificar a ${targetName || 'el profesional'}.`,
          conversationId: null,
        });
        reset();
      });
    },
    [active, remove, reset, submit],
  );

  if (!isClient || active === undefined) {
    return null;
  }

  const targetName = active.targetName || 'el profesional';
  const serviceTitle = active.serviceTitle || 'el servicio finalizado';

  return (
    <RatingModal
      key={active.serviceRequestId}
      title="Calificar profesional"
      contextText={`Vas a calificar a ${targetName} por el servicio ${serviceTitle}.`}
      visibilityNotice="Tu calificación y reseña van a ser públicas en el perfil del profesional."
      submitLabel="Publicar calificación"
      cancelLabel={PENDING_REVIEW_DISMISS_LABEL}
      dismissible
      isSubmitting={status === 'submitting'}
      apiError={error?.message ?? null}
      onCancel={dismissActive}
      onSubmit={submitActive}
    />
  );
}
