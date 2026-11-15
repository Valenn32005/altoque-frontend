/**
 * Gate global de calificaciones pendientes (US 6 / US 7).
 *
 * Se monta una sola vez en `AppLayout`, fuera de las rutas, para que el modal
 * aparezca en cualquier pantalla (Dashboard, chat, perfil, etc.) sin depender
 * de "Mis solicitudes" ni de "Mis cotizaciones".
 *
 * - Cliente: califica al profesional. El modal es OBLIGATORIO (sin omitir).
 * - Profesional: califica al cliente. Puede omitir/cerrar; se le vuelve a
 *   recordar en la próxima apertura/inicio de sesión.
 * - Al montar / iniciar sesión consulta `GET /api/v1/reviews/pending`.
 * - Los eventos SSE `pending-review` y `rating-submitted` actualizan la cola.
 * - Muestra una pendiente por vez, en orden cronológico.
 * - Las pendientes abiertas u omitidas por un modal inmediato se suprimen
 *   durante la sesión para evitar duplicados.
 */
import { useCallback, useEffect, useState } from 'react';
import { RatingModal } from './RatingModal';
import {
  resetRatingPromptSession,
  suppressRatingPrompt,
  useHasActiveLocalRatingPrompt,
  useSuppressedRatingPrompts,
  type RatingPromptRole,
} from './ratingPromptSuppression';
import { useAuth } from '../../hooks/useAuth';
import { usePendingReviews } from '../../hooks/usePendingReviews';
import { useSubmitRating } from '../../hooks/useSubmitRating';
import { connectChatStream } from '../../services/chatStream';
import {
  emitRatingSubmitted,
  emitRealtimeToast,
} from '../../services/realtimeEvents';
import type { RatingVariant, SubmitRatingPayload } from '../../types/rating';

function promptKey(serviceRequestId: number, role: RatingPromptRole): string {
  return `${serviceRequestId}:${role}`;
}

export function PendingReviewGate() {
  const { user, isAuthenticated } = useAuth();
  const role: RatingPromptRole | null =
    isAuthenticated && user?.role === 'PROFESSIONAL'
      ? 'PROFESSIONAL'
      : isAuthenticated && user?.role === 'CLIENT'
        ? 'CLIENT'
        : null;
  const isEnabled = role !== null;
  const { pending, remove } = usePendingReviews({ enabled: isEnabled });
  const { submit, status, error, reset } = useSubmitRating();
  const suppressed = useSuppressedRatingPrompts();
  const hasActiveLocalPrompt = useHasActiveLocalRatingPrompt();
  const [ratedKeys, setRatedKeys] = useState<ReadonlySet<string>>(new Set());

  // Aseguramos el canal SSE aunque la pantalla actual no monte DashboardLayout.
  useEffect(() => {
    if (isEnabled) {
      connectChatStream();
    }
  }, [isEnabled]);

  // Un cambio de usuario (login/logout/cambio de rol) reinicia los IDs ya
  // calificados y las omisiones de sesión: las pendientes reales siguen en
  // backend y deben mostrarse al volver a ingresar.
  const userId = user?.id;
  const userRole = user?.role;
  useEffect(() => {
    setRatedKeys(new Set());
    reset();
    if (!isAuthenticated) {
      resetRatingPromptSession();
    }
  }, [isAuthenticated, userId, userRole, reset]);

  const active =
    role === null || hasActiveLocalPrompt
      ? undefined
      : pending.find(
          (entry) =>
            entry.role === role &&
            !ratedKeys.has(promptKey(entry.serviceRequestId, entry.role)) &&
            !suppressed.has(promptKey(entry.serviceRequestId, entry.role)),
        );

  // Si otra sesión/dispositivo ya calificó este trabajo, el backend responde
  // DUPLICATE. Sin esto el modal quedaría bloqueado en un error irresoluble.
  useEffect(() => {
    if (active === undefined || status !== 'error' || error?.code !== 'DUPLICATE') {
      return;
    }
    const { serviceRequestId } = active;
    const activeRole = active.role;
    setRatedKeys((current) =>
      new Set(current).add(promptKey(serviceRequestId, activeRole)),
    );
    remove(serviceRequestId, activeRole);
    if (activeRole === 'PROFESSIONAL') {
      suppressRatingPrompt(serviceRequestId, activeRole);
    }
    emitRatingSubmitted({ serviceRequestId, role: activeRole });
    emitRealtimeToast({
      title: 'Ya calificaste este servicio',
      message: 'La calificación ya estaba registrada. Continuamos con el siguiente.',
      conversationId: null,
    });
    reset();
  }, [active, error, remove, reset, status]);

  const ignoreCancel = useCallback(() => {
    // El modal del Cliente es obligatorio: no se puede cerrar sin calificar.
  }, []);

  const dismissActive = useCallback(() => {
    if (active === undefined) {
      return;
    }
    if (active.role === 'PROFESSIONAL') {
      // Se recordará en la próxima apertura/inicio de sesión.
      suppressRatingPrompt(active.serviceRequestId, 'PROFESSIONAL');
    }
    reset();
  }, [active, reset]);

  const submitActive = useCallback(
    (payload: SubmitRatingPayload) => {
      if (active === undefined) {
        return;
      }
      const { serviceRequestId, targetName } = active;
      const activeRole = active.role;
      const variant: RatingVariant =
        activeRole === 'CLIENT' ? 'service' : 'client';
      void submit(variant, serviceRequestId, payload).then((result) => {
        if (result === null) {
          return;
        }
        setRatedKeys((current) =>
          new Set(current).add(promptKey(serviceRequestId, activeRole)),
        );
        remove(serviceRequestId, activeRole);
        if (activeRole === 'PROFESSIONAL') {
          suppressRatingPrompt(serviceRequestId, activeRole);
        }
        emitRatingSubmitted({ serviceRequestId, role: activeRole });
        emitRealtimeToast({
          title:
            activeRole === 'CLIENT' ? 'Calificación publicada' : 'Reseña publicada',
          message: `Gracias por calificar a ${
            targetName || (activeRole === 'CLIENT' ? 'el profesional' : 'el cliente')
          }.`,
          conversationId: null,
        });
        reset();
      });
    },
    [active, remove, reset, submit],
  );

  if (role === null || active === undefined) {
    return null;
  }

  const isClient = active.role === 'CLIENT';
  const targetName = active.targetName || (isClient ? 'el profesional' : 'el cliente');
  const serviceTitle = active.serviceTitle || 'el servicio finalizado';

  return (
    <RatingModal
      key={promptKey(active.serviceRequestId, active.role)}
      title={isClient ? 'Calificar profesional' : 'Calificar cliente'}
      contextText={`Vas a calificar a ${targetName} por el servicio ${serviceTitle}.`}
      job={{
        serviceRequestId: active.serviceRequestId,
        title: active.serviceTitle || 'Servicio finalizado',
        tradeName: active.tradeName,
        completedAt: active.closedAt,
        tone: isClient ? 'client' : 'professional',
      }}
      visibilityNotice={
        isClient
          ? 'Tu calificación y reseña van a ser públicas en el perfil del profesional.'
          : 'La reseña será pública en el perfil del cliente.'
      }
      submitLabel={isClient ? 'Publicar calificación' : 'Publicar reseña'}
      cancelLabel={isClient ? undefined : 'Omitir por ahora'}
      dismissible={!isClient}
      isSubmitting={status === 'submitting'}
      apiError={error?.message ?? null}
      onCancel={isClient ? ignoreCancel : dismissActive}
      onSubmit={submitActive}
    />
  );
}
