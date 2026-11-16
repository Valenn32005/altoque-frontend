import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  URGENT_VISIBLE_COUNT,
  useUrgentSolicitudes,
} from '../../hooks/useUrgentSolicitudes';
import { useSubmitQuotation } from '../../hooks/useSubmitQuotation';
import { useMyQuotationRequestIds } from '../../hooks/useMyQuotationRequestIds';
import { useAuth } from '../../hooks/useAuth';
import { QuotationFormDialog } from '../solicitudes/QuotationFormDialog';
import { useMyProfileVisitCost } from '../../hooks/useMyProfileVisitCost';
import { getSolicitudTitle } from '../../utils/solicitudFormat';
import type { ProfessionalServiceRequestSummary } from '../../types/professionalSolicitud';
import type { CreateQuotationRequest } from '../../types/quotation';
import { ProfessionalSolicitudCard } from '../solicitudes/ProfessionalSolicitudCard';
import { PROFESSIONAL_URGENT_SOLICITUDES_PATH } from '../../constants/routes';

/** US 37: solicitudes urgentes del feed del profesional (solo urgentes). */
export function UrgentRequestsSection() {
  const { requests: loadedRequests, totalElements, isLoading, error, refetch } =
    useUrgentSolicitudes();
  const { logout } = useAuth();
  const { sentRequestIds, markSent } = useMyQuotationRequestIds();
  // Las urgentes que el profesional ya cotizó salen del contenedor.
  const requests = loadedRequests.filter((request) => !sentRequestIds.has(request.id));
  const visibleRequests = requests.slice(0, URGENT_VISIBLE_COUNT);
  const previewRequest = requests[URGENT_VISIBLE_COUNT];
  const notLoadedCount = Math.max(totalElements - loadedRequests.length, 0);
  const remainingCount = Math.max(requests.length + notLoadedCount - URGENT_VISIBLE_COUNT, 0);
  const {
    status: submitStatus,
    error: submitError,
    quotation: createdQuotation,
    submit,
    reset,
  } = useSubmitQuotation();
  const [quotingRequest, setQuotingRequest] =
    useState<ProfessionalServiceRequestSummary | null>(null);
  const quotingRequestRef = useRef<ProfessionalServiceRequestSummary | null>(null);
  const profileVisitCost = useMyProfileVisitCost(quotingRequest !== null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const closeDialog = useCallback(() => {
    quotingRequestRef.current = null;
    setQuotingRequest(null);
  }, []);

  const handleOpenQuotation = (solicitud: ProfessionalServiceRequestSummary): void => {
    reset();
    setFeedback(null);
    quotingRequestRef.current = solicitud;
    setQuotingRequest(solicitud);
  };

  const handleSubmit = (payload: CreateQuotationRequest): void => {
    if (quotingRequest !== null) {
      void submit(quotingRequest.id, payload);
    }
  };

  useEffect(() => {
    if (submitStatus !== 'success' || createdQuotation === null) {
      return;
    }
    markSent(createdQuotation.serviceRequestId);
    closeDialog();
    setFeedback('Cotización enviada correctamente.');
    void refetch();
  }, [closeDialog, createdQuotation, markSent, refetch, submitStatus]);

  useEffect(() => {
    if (submitStatus !== 'error' || submitError === null) {
      return;
    }
    if (submitError.code === 'DUPLICATE') {
      const duplicatedId = quotingRequestRef.current?.id;
      if (duplicatedId !== undefined) {
        markSent(duplicatedId);
      }
      closeDialog();
      setFeedback('Ya enviaste una cotización para esta solicitud.');
      void refetch();
    } else if (submitError.code === 'NOT_QUOTABLE' || submitError.code === 'NOT_FOUND') {
      closeDialog();
      setFeedback(submitError.message);
      void refetch();
    } else if (submitError.code === 'UNAUTHORIZED') {
      closeDialog();
      logout();
    }
  }, [closeDialog, logout, markSent, refetch, submitError, submitStatus]);

  return (
    <section
      aria-labelledby="urgent-requests-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="urgent-requests-title" className="text-lg font-bold text-brand-ink">
          Solicitudes urgentes
        </h2>
        <Link
          to={PROFESSIONAL_URGENT_SOLICITUDES_PATH}
          className="inline-flex items-center justify-center rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
        >
          Ver todas las solicitudes urgentes
        </Link>
      </div>

      {feedback !== null && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-brand-green/30 bg-brand-green-tint px-4 py-2 text-sm font-medium text-brand-green-dark"
        >
          {feedback}
        </p>
      )}

      {isLoading && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Cargando solicitudes urgentes"
          className="space-y-3 py-2"
        >
          <div className="h-20 w-full animate-pulse rounded bg-brand-ice" />
        </div>
      )}

      {!isLoading && error && (
        <div role="alert" className="py-6 text-center text-sm text-brand-danger">
          <p className="mb-3">{error}</p>
          <button
            type="button"
            onClick={() => {
              void refetch();
            }}
            className="inline-flex items-center justify-center rounded-full border border-brand-line px-4 py-1.5 text-xs font-semibold text-brand-ink transition hover:bg-brand-ice"
          >
            Reintentar
          </button>
        </div>
      )}

      {!isLoading && !error && requests.length === 0 && (
        <p className="mx-auto max-w-[800px] py-2 text-center text-sm text-brand-muted">
          No hay solicitudes urgentes por el momento
        </p>
      )}

      {!isLoading && !error && requests.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleRequests.map((request) => (
            <ProfessionalSolicitudCard
              key={request.id}
              solicitud={request}
              onQuote={handleOpenQuotation}
            />
          ))}
          {remainingCount > 0 && (
            <div className="relative min-h-[10rem] overflow-hidden rounded-card border border-brand-line bg-brand-ice">
              {previewRequest !== undefined && (
                <div
                  aria-hidden="true"
                  inert
                  className="pointer-events-none absolute inset-0 scale-105 select-none opacity-70 blur-sm"
                >
                  <ProfessionalSolicitudCard solicitud={previewRequest} />
                </div>
              )}
              <Link
                to={PROFESSIONAL_URGENT_SOLICITUDES_PATH}
                data-testid="urgent-more-card"
                aria-label={`Ver ${remainingCount} solicitudes urgentes más`}
                className="absolute inset-0 flex items-center justify-center bg-brand-ink/40 font-heading text-4xl font-bold text-white drop-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                +{remainingCount}
              </Link>
            </div>
          )}
        </div>
      )}

      {quotingRequest !== null && (
        <QuotationFormDialog
          requestTitle={getSolicitudTitle(quotingRequest.title)}
          isUrgent
          defaultVisitCost={profileVisitCost}
          isSubmitting={submitStatus === 'submitting'}
          apiError={submitError?.message ?? null}
          isRetryable={
            submitError?.code === 'SERVER_ERROR' || submitError?.code === 'NETWORK_ERROR'
          }
          onCancel={() => {
            reset();
            closeDialog();
          }}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  );
}
