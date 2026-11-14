/**
 * Pantalla mínima "Mis solicitudes" del cliente (US 17/18): listado con
 * estado, edición (bloqueada fuera de estados activos) y baja con motivo
 * predefinido.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { SolicitudStatusBadge } from '../components/solicitudes/SolicitudStatusBadge';
import { CancelSolicitudDialog } from '../components/solicitudes/CancelSolicitudDialog';
import { RatingModal } from '../components/ratings/RatingModal';
import { useMisSolicitudes } from '../hooks/useMisSolicitudes';
import { useCancelSolicitud } from '../hooks/useCancelSolicitud';
import { useSubmitRating } from '../hooks/useSubmitRating';
import { usePendingReviews } from '../hooks/usePendingReviews';
import { ratingService } from '../services/ratingService';
import { emitRealtimeToast } from '../services/realtimeEvents';
import { clientQuotationListPath } from '../constants/routes';
import {
  isEditableStatus,
  isCancelableStatus,
  isReviewableStatus,
  nonCancelableReason,
  nonEditableReason,
  ratingAvailabilityHint,
} from '../utils/solicitudStatus';
import type { SubmitRatingPayload } from '../types/rating';
import { toRatingUiError } from '../types/rating';
import { CANCEL_REASON_OPTIONS, type ServiceRequest, type ServiceRequestCancelReason } from '../types/solicitud';
import { PageContainer } from '../components/ui/PageContainer';

export const MIS_SOLICITUDES_PATH = '/solicitudes';

function formatDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function MisSolicitudesPage() {
  const { status, requests, error, reload } = useMisSolicitudes();
  const { pending: pendingReviews, status: pendingStatus } = usePendingReviews();
  const {
    cancel,
    status: cancelStatus,
    error: cancelError,
    cancelled,
  } = useCancelSolicitud();
  const [targetToCancel, setTargetToCancel] = useState<ServiceRequest | null>(null);

  // --- Calificación del profesional (US 6) ---
  const {
    submit: submitRating,
    status: ratingSubmitStatus,
    error: ratingSubmitError,
    reset: resetRatingSubmit,
  } = useSubmitRating();
  const [ratingModalData, setRatingModalData] = useState<{
    request: ServiceRequest;
    professionalName: string;
  } | null>(null);
  const [ratingStatusLoading, setRatingStatusLoading] = useState(false);
  /** IDs cuya reseña ya existe (backend o recién publicada): deshabilita el botón. */
  const [ratedRequestIds, setRatedRequestIds] = useState<ReadonlySet<number>>(new Set());
  /** Aviso inline por solicitud (ya calificado / error consultando el estado). */
  const [ratingNotice, setRatingNotice] = useState<{
    id: number;
    variant: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  const openRatingDialog = useCallback(async (request: ServiceRequest) => {
    setRatingNotice(null);
    setRatingStatusLoading(true);
    try {
      const reviewStatus = await ratingService.getServiceReviewStatus(request.id);
      if (reviewStatus.alreadyRated) {
        setRatedRequestIds((current) => new Set(current).add(request.id));
        setRatingNotice({
          id: request.id,
          variant: 'success',
          title: 'Ya calificaste este servicio',
          message: 'Tu calificación ya está publicada en el perfil del profesional.',
        });
        return;
      }
      setRatingModalData({
        request,
        professionalName: reviewStatus.professionalName ?? 'el profesional',
      });
    } catch (cause: unknown) {
      setRatingNotice({
        id: request.id,
        variant: 'error',
        title: 'No pudimos abrir la calificación',
        message: toRatingUiError(cause).message,
      });
    } finally {
      setRatingStatusLoading(false);
    }
  }, []);

  const closeRatingDialog = useCallback(() => {
    setRatingModalData(null);
    resetRatingSubmit();
  }, [resetRatingSubmit]);

  const handleRatingSubmit = useCallback(
    (payload: SubmitRatingPayload) => {
      if (ratingModalData === null) {
        return;
      }
      const { request } = ratingModalData;
      void submitRating('service', request.id, payload).then((result) => {
        if (result === null) {
          return;
        }
        setRatedRequestIds((current) => new Set(current).add(request.id));
        setRatingModalData(null);
        resetRatingSubmit();
        emitRealtimeToast({
          title: 'Calificación publicada',
          message: `Gracias por calificar a ${ratingModalData.professionalName}.`,
          conversationId: null,
        });
        // Vuelve a "Ver solicitudes" reflejando el estado Cerrado de la solicitud.
        void reload();
      });
    },
    [ratingModalData, reload, resetRatingSubmit, submitRating],
  );

  // Apertura automática del modal de calificación cuando el servicio quedó
  // cerrado y la calificación está pendiente (US 6): un modal por vez, en orden
  // cronológico.
  useEffect(() => {
    if (pendingStatus !== 'success' || ratingModalData !== null) {
      return;
    }
    const openable = pendingReviews
      .filter((entry) => entry.role === 'CLIENT')
      .filter((entry) => !ratedRequestIds.has(entry.serviceRequestId))
      .sort((a, b) => {
        const aTime = a.closedAt ? new Date(a.closedAt).getTime() : 0;
        const bTime = b.closedAt ? new Date(b.closedAt).getTime() : 0;
        return aTime - bTime || a.serviceRequestId - b.serviceRequestId;
      })[0];
    if (openable === undefined) {
      return;
    }
    const request =
      requests.find((item) => item.id === openable.serviceRequestId) ??
      pendingRequestFallback(openable.serviceRequestId, openable.serviceTitle);
    setRatingModalData({
      request,
      professionalName: openable.targetName,
    });
  }, [pendingStatus, pendingReviews, ratedRequestIds, requests, ratingModalData]);

  const openCancelDialog = (request: ServiceRequest) => {
    setTargetToCancel(request);
  };

  const closeCancelDialog = () => {
    setTargetToCancel(null);
  };

  const confirmCancel = async (reason: ServiceRequestCancelReason, otherReason?: string) => {
    if (!targetToCancel) {
      return;
    }
    const result = otherReason === undefined
      ? await cancel(targetToCancel.id, reason)
      : await cancel(targetToCancel.id, reason, otherReason);
    if (result) {
      closeCancelDialog();
      void reload();
    }
  };

  return (
    <DashboardLayout>
      <PageContainer>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-brand-ink">Mis solicitudes</h1>
            <p className="mt-1 text-sm text-brand-muted">
              Seguí el estado de tus solicitudes y editá las que todavía están activas.
            </p>
          </div>
          <Link to="/solicitudes/nueva" data-testid="new-solicitud-link">
            <Button variant="brand">Nueva solicitud</Button>
          </Link>
        </div>

        {/* La cabecera ocupa todo el ancho; las solicitudes van en el ancho de lectura, centradas. */}
        <PageContainer variant="reading">
        {status === 'loading' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
            Cargando tus solicitudes...
          </div>
        )}

        {status === 'error' && error && (
          <div className="mt-6" role="alert">
            <div className="rounded-mark border border-brand-red/30 bg-brand-red-tint p-4 text-sm font-medium text-brand-red">
              {error.message}
              <button
                type="button"
                onClick={reload}
                className="ml-3 font-semibold text-brand-green-dark hover:underline"
              >
                Reintentar
              </button>
            </div>
          </div>
        )}

        {status === 'success' && requests.length === 0 && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-brand-ink">
              Todavía no publicaste solicitudes
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Cuando publiques una, vas a poder seguir su estado desde acá.
            </p>
            <Link to="/solicitudes/nueva" className="mt-4 inline-block">
              <Button variant="brand">Publicar mi primera solicitud</Button>
            </Link>
          </div>
        )}

        {status === 'success' && requests.length > 0 && (
          <ul className="mt-6 space-y-4" aria-label="Listado de solicitudes">
            {requests.map((request) => {
              const editable = isEditableStatus(request.status);
              const cancelable = isCancelableStatus(request.status);
              const isJustCancelled = cancelled?.id === request.id;
              return (
                <li
                  key={request.id}
                  className="rounded-card border border-brand-line bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/solicitudes/${request.id}`}
                          className="hover:underline focus:outline-none focus:ring-2 focus:ring-brand-green"
                          data-testid={`solicitud-detail-link-${request.id}`}
                        >
                          <h2 className="truncate text-base font-bold text-brand-ink">
                            {request.title}
                          </h2>
                        </Link>
                        <SolicitudStatusBadge status={request.status} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-brand-muted">
                        {request.description}
                      </p>
                      <p className="mt-2 text-xs text-brand-muted">
                        {request.tradeName ? `${request.tradeName} · ` : ''}
                        {request.serviceLocation} · Publicada el {formatDate(request.createdAt)}
                        {request.photos.length > 0
                          ? ` · ${request.photos.length} ${
                              request.photos.length === 1 ? 'foto' : 'fotos'
                            }`
                          : ''}
                      </p>
                      {request.cancelReason && (
                        <p className="mt-2 text-xs text-brand-muted" data-testid="cancel-reason-info">
                          Cancelada por: {cancelReasonLabel(request.cancelReason)}
                        </p>
                      )}
                      {isJustCancelled && (
                        <div className="mt-3">
                          <Alert variant="success" title="Solicitud cancelada">
                            La solicitud quedó en estado Cancelada.
                          </Alert>
                        </div>
                      )}
                      {ratingNotice?.id === request.id && (
                        <div className="mt-3" data-testid={`rating-notice-${request.id}`}>
                          <Alert variant={ratingNotice.variant} title={ratingNotice.title}>
                            {ratingNotice.message}
                          </Alert>
                        </div>
                      )}
                      {!editable && (
                        <p className="mt-2 text-xs font-medium text-brand-muted" data-testid="not-editable-hint">
                          {nonEditableReason(request.status)}
                        </p>
                      )}
                    </div>
                    <div
                      data-testid={`solicitud-actions-${request.id}`}
                      className="grid flex-shrink-0 grid-cols-2 gap-2 sm:w-72 [&_a]:block [&_button]:w-full"
                    >
                      <Link
                        to={`/solicitudes/${request.id}`}
                        data-testid={`view-detail-${request.id}`}
                      >
                        <Button variant="outline">Ver detalle</Button>
                      </Link>
                      <Link
                        to={clientQuotationListPath(request.id)}
                        data-testid={`view-quotations-${request.id}`}
                      >
                        <Button variant="outline">Ver cotizaciones</Button>
                      </Link>
                      <Link
                        to={
                          editable
                            ? `/solicitudes/${request.id}/editar`
                            : '/solicitudes'
                        }
                        aria-disabled={!editable}
                        onClick={(event) => {
                          if (!editable) {
                            event.preventDefault();
                          }
                        }}
                      >
                        <Button variant="outline" disabled={!editable}>
                          Editar
                        </Button>
                      </Link>
                      <Button
                        variant="danger"
                        disabled={!cancelable}
                        title={
                          cancelable
                            ? 'Cancelar esta solicitud'
                            : nonCancelableReason(request.status)
                        }
                        aria-label={`Cancelar solicitud ${request.title}`}
                        onClick={() => openCancelDialog(request)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        variant="brand"
                        className="col-span-2"
                        disabled={
                          !isReviewableStatus(request.status) ||
                          ratedRequestIds.has(request.id) ||
                          (ratingStatusLoading && ratingNotice === null)
                        }
                        isLoading={ratingStatusLoading && ratingNotice?.id === request.id}
                        title={
                          ratedRequestIds.has(request.id)
                            ? 'Ya calificaste este servicio.'
                            : isReviewableStatus(request.status)
                              ? `Calificar al profesional por ${request.title}`
                              : ratingAvailabilityHint(request.status)
                        }
                        aria-label={`Calificar profesional por ${request.title}`}
                        data-testid={`rate-professional-${request.id}`}
                        onClick={() => {
                          if (!ratedRequestIds.has(request.id)) {
                            void openRatingDialog(request);
                          }
                        }}
                      >
                        {ratedRequestIds.has(request.id) ? 'Calificado' : 'Calificar'}
                      </Button>
                    </div>
                    {!isReviewableStatus(request.status) && (
                      <p className="mt-2 text-xs text-brand-muted" data-testid={`rating-hint-${request.id}`}>
                        {ratingAvailabilityHint(request.status)}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {targetToCancel && status !== 'loading' && (
          <CancelSolicitudDialog
            requestTitle={targetToCancel.title}
            isSubmitting={cancelStatus === 'submitting'}
            apiError={cancelError?.message}
            onCancel={closeCancelDialog}
            onConfirm={confirmCancel}
          />
        )}

        {ratingModalData !== null && (
          <RatingModal
            title="Calificar profesional"
            contextText={`Vas a calificar a ${ratingModalData.professionalName} por el servicio ${ratingModalData.request.title}.`}
            visibilityNotice="Tu calificación y reseña van a ser públicas en el perfil del profesional."
            isSubmitting={ratingSubmitStatus === 'submitting'}
            apiError={ratingSubmitError?.message ?? null}
            dismissible={false}
            onCancel={closeRatingDialog}
            onSubmit={handleRatingSubmit}
          />
        )}
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}

function cancelReasonLabel(reason: ServiceRequestCancelReason): string {
  return CANCEL_REASON_OPTIONS.find((option) => option.value === reason)?.label ?? reason;
}

/** Solicitud mínima para abrir el modal cuando la lista aún no la refleja. */
function pendingRequestFallback(
  id: number,
  title: string,
): ServiceRequest {
  return {
    id,
    title,
    description: '',
    tradeCode: null,
    tradeName: null,
    serviceLocation: '',
    availability: 'Matutino',
    status: 'CLOSED',
    photos: [],
    createdAt: new Date().toISOString(),
    cancelReason: null,
    cancelledAt: null,
  };
}
