/**
 * Calificación inmediata del Profesional al Cliente (US 7).
 *
 * Se monta sólo cuando el Profesional acaba de confirmar el código de
 * finalización del trabajo. Consulta el estado de la reseña (para no
 * duplicarla) y abre el mismo `RatingModal` compartido, sin navegar ni
 * depender de la pantalla de cotizaciones.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { RatingModal } from './RatingModal';
import {
  activateLocalRatingPrompt,
  deactivateLocalRatingPrompt,
  suppressRatingPrompt,
} from './ratingPromptSuppression';
import { useSubmitRating } from '../../hooks/useSubmitRating';
import { ratingService } from '../../services/ratingService';
import { emitRealtimeToast } from '../../services/realtimeEvents';
import type { SubmitRatingPayload } from '../../types/rating';

export interface ProfessionalReviewPromptProps {
  readonly serviceRequestId: number;
  readonly serviceTitle: string;
  /** Oficio/categoría del trabajo finalizado. */
  readonly tradeName?: string | null;
  /** Instante de finalización confirmado por el cliente. */
  readonly completedAt?: string | null;
  readonly clientName: string;
  readonly onClose: () => void;
}

export function ProfessionalReviewPrompt({
  serviceRequestId,
  serviceTitle,
  tradeName,
  completedAt,
  clientName,
  onClose,
}: ProfessionalReviewPromptProps) {
  const { submit, status, error, reset } = useSubmitRating();
  const [isChecking, setIsChecking] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const close = useCallback((): void => {
    setIsVisible(false);
    reset();
    onCloseRef.current();
  }, [reset]);

  // El gate global no debe abrir otro modal para este mismo trabajo mientras
  // dure la sesión: si el Profesional omite, se le recordará al volver. Además
  // pausamos la cola global mientras este modal local esté montado.
  useEffect(() => {
    activateLocalRatingPrompt();
    suppressRatingPrompt(serviceRequestId, 'PROFESSIONAL');
    return () => {
      deactivateLocalRatingPrompt();
    };
  }, [serviceRequestId]);

  useEffect(() => {
    let active = true;
    setIsChecking(true);

    void ratingService
      .getClientReviewStatus(serviceRequestId)
      .then((current) => {
        if (!active) {
          return;
        }
        setIsChecking(false);
        if (current.alreadyRated) {
          onCloseRef.current();
          return;
        }
        setIsVisible(true);
      })
      .catch(() => {
        // Si falla la consulta de estado, igual mostramos el formulario: el
        // backend valida duplicados al publicar.
        if (active) {
          setIsChecking(false);
          setIsVisible(true);
        }
      });

    return () => {
      active = false;
    };
  }, [serviceRequestId]);

  // Si otra sesión ya calificó, el backend responde DUPLICATE: cerramos para
  // no dejar al Profesional atrapado en un error que no puede resolver.
  useEffect(() => {
    if (status === 'error' && error?.code === 'DUPLICATE') {
      emitRealtimeToast({
        title: 'Ya calificaste este servicio',
        message: 'La reseña ya estaba registrada.',
        conversationId: null,
      });
      close();
    }
  }, [close, error, status]);

  const publish = useCallback(
    (payload: SubmitRatingPayload): void => {
      void submit('client', serviceRequestId, payload).then((result) => {
        if (result === null) {
          return;
        }
        emitRealtimeToast({
          title: 'Reseña publicada',
          message: `Gracias por calificar a ${clientName}.`,
          conversationId: null,
        });
        close();
      });
    },
    [clientName, close, serviceRequestId, submit],
  );

  if (isChecking || !isVisible) {
    return null;
  }

  return (
    <RatingModal
      title="Calificar cliente"
      contextText={`Vas a calificar a ${clientName} por el servicio ${serviceTitle}.`}
      job={{
        serviceRequestId,
        title: serviceTitle,
        tradeName,
        completedAt,
        tone: 'professional',
      }}
      visibilityNotice="La reseña será pública en el perfil del cliente."
      submitLabel="Publicar reseña"
      cancelLabel="Omitir por ahora"
      dismissible
      isSubmitting={status === 'submitting'}
      apiError={error?.message ?? null}
      onCancel={close}
      onSubmit={publish}
    />
  );
}
