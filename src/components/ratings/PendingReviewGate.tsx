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
 * - El modal es OBLIGATORIO: no se puede cerrar con "Ahora no", ESC ni click
 *   afuera. El Cliente debe calificar para continuar usando la app.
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

export function PendingReviewGate() {
  const { user, isAuthenticated } = useAuth();
  const isClient = isAuthenticated && user?.role === 'CLIENT';
  const { pending, remove } = usePendingReviews({ enabled: isClient });
  const { submit, status, error, reset } = useSubmitRating();
  const [ratedIds, setRatedIds] = useState<ReadonlySet<number>>(new Set());

  // Aseguramos el canal SSE aunque la pantalla actual no monte DashboardLayout.
  useEffect(() => {
    if (isClient) {
      connectChatStream();
    }
  }, [isClient]);

  // Un cambio de usuario (login/logout/cambio de rol) reinicia los IDs ya
  // calificados: las pendientes reales siguen en backend y deben mostrarse.
  const userId = user?.id;
  const userRole = user?.role;
  useEffect(() => {
    setRatedIds(new Set());
    reset();
  }, [userId, userRole, reset]);

  const active = pending.find(
    (entry) =>
      entry.role === 'CLIENT' && !ratedIds.has(entry.serviceRequestId),
  );

  // Si otra sesión/dispositivo ya calificó este trabajo, el backend responde
  // DUPLICATE. Sin esto el modal obligatorio quedaría bloqueado en un error
  // que el Cliente no puede resolver desde acá.
  useEffect(() => {
    if (active === undefined || status !== 'error' || error?.code !== 'DUPLICATE') {
      return;
    }
    const serviceRequestId = active.serviceRequestId;
    setRatedIds((current) => new Set(current).add(serviceRequestId));
    remove(serviceRequestId, 'CLIENT');
    emitRatingSubmitted({ serviceRequestId, role: 'CLIENT' });
    emitRealtimeToast({
      title: 'Ya calificaste este servicio',
      message: 'La calificación ya estaba registrada. Continuamos con el siguiente.',
      conversationId: null,
    });
    reset();
  }, [active, error, remove, reset, status]);

  const ignoreCancel = useCallback(() => {
    // El modal es obligatorio: no se puede cerrar sin calificar.
  }, []);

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
      job={{
        serviceRequestId: active.serviceRequestId,
        title: active.serviceTitle || 'Servicio finalizado',
        tradeName: active.tradeName,
        completedAt: active.closedAt,
        tone: 'client',
      }}
      visibilityNotice="Tu calificación y reseña van a ser públicas en el perfil del profesional."
      submitLabel="Publicar calificación"
      dismissible={false}
      isSubmitting={status === 'submitting'}
      apiError={error?.message ?? null}
      onCancel={ignoreCancel}
      onSubmit={submitActive}
    />
  );
}
