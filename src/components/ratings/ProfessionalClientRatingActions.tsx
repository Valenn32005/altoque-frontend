import { useEffect, useState } from 'react';
import { RatingModal } from './RatingModal';
import {
  activateLocalRatingPrompt,
  deactivateLocalRatingPrompt,
  suppressRatingPrompt,
} from './ratingPromptSuppression';
import { Button } from '../ui/Button';
import { useSubmitRating } from '../../hooks/useSubmitRating';
import { usePendingReviews } from '../../hooks/usePendingReviews';
import { ratingService } from '../../services/ratingService';
import { emitRealtimeToast } from '../../services/realtimeEvents';
import type { RatingVariant, SubmitRatingPayload } from '../../types/rating';

interface Props {
  readonly serviceRequestId: number;
  readonly serviceRequestStatus: string;
  /** Título del trabajo; puede faltar en montajes antiguos. */
  readonly serviceRequestTitle?: string;
  /** Oficio/categoría del trabajo. */
  readonly serviceTradeName?: string | null;
  /** Fecha de finalización confirmada por el cliente. */
  readonly serviceCompletedAt?: string | null;
  readonly clientName: string;
}

export function ProfessionalClientRatingActions({
  serviceRequestId,
  serviceRequestStatus,
  serviceRequestTitle,
  serviceTradeName,
  serviceCompletedAt,
  clientName,
}: Props) {
  const [variant, setVariant] = useState<Exclude<RatingVariant, 'service'> | null>(null);
  const [rated, setRated] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const { submit, status, error, reset } = useSubmitRating();
  const { pending } = usePendingReviews();
  const reviewable = serviceRequestStatus === 'COMPLETED' || serviceRequestStatus === 'CLOSED';

  // La pendiente del backend es la fuente más completa (título, oficio y
  // fecha); el resumen de la cotización cubre la apertura manual.
  const pendingEntry = pending.find(
    (entry) =>
      entry.serviceRequestId === serviceRequestId && entry.role === 'PROFESSIONAL',
  );
  const jobTitle =
    pendingEntry?.serviceTitle || serviceRequestTitle || 'Servicio finalizado';
  const jobTradeName = pendingEntry?.tradeName ?? serviceTradeName ?? null;
  const jobCompletedAt = pendingEntry?.closedAt ?? serviceCompletedAt ?? null;

  const open = async (kind: Exclude<RatingVariant, 'service'>) => {
    setNotice(null);
    try {
      const current = kind === 'client'
        ? await ratingService.getClientReviewStatus(serviceRequestId)
        : await ratingService.getCommunityReviewStatus(serviceRequestId);
      if (current.alreadyRated) {
        setRated((previous) => new Set(previous).add(kind));
        setNotice(kind === 'client' ? 'Ya publicaste la reseña de este servicio.' : 'Ya compartiste tu comentario con la comunidad.');
        return;
      }
      if (kind === 'client') {
        // El gate global ya se encarga de la apertura automática: evitamos
        // que muestre otro modal para el mismo trabajo.
        suppressRatingPrompt(serviceRequestId, 'PROFESSIONAL');
      }
      setVariant(kind);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'No pudimos consultar el estado de la calificación.');
    }
  };

  // Pausa la cola global mientras el modal manual está abierto.
  useEffect(() => {
    if (variant === null) {
      return;
    }
    activateLocalRatingPrompt();
    return () => {
      deactivateLocalRatingPrompt();
    };
  }, [variant]);

  const publish = async (payload: SubmitRatingPayload) => {
    if (!variant) return;
    const result = await submit(variant, serviceRequestId, payload);
    if (!result) return;
    const published = variant;
    setRated((previous) => new Set(previous).add(published));
    setVariant(null);
    if (published === 'client') {
      suppressRatingPrompt(serviceRequestId, 'PROFESSIONAL');
    }
    reset();
    emitRealtimeToast({
      title: published === 'client' ? 'Reseña publicada' : 'Calificación enviada',
      message: published === 'client' ? `Gracias por calificar a ${clientName}.` : 'Tu comentario ya está disponible para la comunidad profesional.',
      conversationId: null,
    });
  };

  return (
    <div className="mt-3 space-y-2" data-testid={`client-rating-actions-${serviceRequestId}`}>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={!reviewable || rated.has('client')} onClick={() => void open('client')} title={!reviewable ? 'Podrás calificar cuando el servicio esté cerrado.' : undefined}>
          {rated.has('client') ? 'Cliente calificado' : 'Calificar cliente'}
        </Button>
        <Button variant="outline" size="sm" disabled={!reviewable || rated.has('community')} onClick={() => void open('community')} title={!reviewable ? 'Podrás calificar cuando el servicio esté cerrado.' : undefined}>
          {rated.has('community') ? 'Comentario enviado' : 'Compartir con colegas'}
        </Button>
      </div>
      {!reviewable && <p className="text-xs text-brand-muted">Podrás calificar al cliente cuando el servicio esté cerrado.</p>}
      {notice && <p role="status" className="text-xs text-brand-muted">{notice}</p>}
      {variant && <RatingModal
        title={variant === 'client' ? 'Calificar cliente' : 'Calificar cliente para la comunidad'}
        contextText={`Vas a calificar a ${clientName} por el servicio finalizado.`}
        job={{
          serviceRequestId,
          title: jobTitle,
          tradeName: jobTradeName,
          completedAt: jobCompletedAt,
          tone: 'professional',
        }}
        visibilityNotice={variant === 'client' ? 'La reseña será pública en el perfil del cliente.' : 'El comentario será visible solo para profesionales.'}
        submitLabel={variant === 'client' ? 'Publicar reseña' : 'Enviar calificación'}
        cancelLabel={variant === 'client' ? 'Omitir por ahora' : 'Cancelar'}
        dismissible
        isSubmitting={status === 'submitting'}
        apiError={error?.message ?? null}
        onCancel={() => { setVariant(null); reset(); }}
        onSubmit={(payload: SubmitRatingPayload) => void publish(payload)}
      />}
    </div>
  );
}
