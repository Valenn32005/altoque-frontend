import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../ui/Alert';
import { UserAvatar } from '../ui/UserAvatar';
import { ProfessionalQuotationDetailModal } from '../quotations/ProfessionalQuotationDetailModal';
import { ProfessionalReviewPrompt } from '../ratings/ProfessionalReviewPrompt';
import { suppressRatingPrompt } from '../ratings/ratingPromptSuppression';
import { CompleteServiceDialog } from '../solicitudes/CompleteServiceDialog';
import { useCompleteServiceRequest } from '../../hooks/useCompleteServiceRequest';
import { professionalDisputeRespondPath } from '../../constants/routes';
import { useMisSolicitudes } from '../../hooks/useMisSolicitudes';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';
import {
  formatSolicitudDate,
  getSolicitudLocation,
  getSolicitudTitle,
  getSolicitudTradeName,
} from '../../utils/solicitudFormat';

export interface ActiveJobsSectionProps {
  readonly isProfessional: boolean;
  /** Cantidad máxima de trabajos del profesional a cargar (por defecto 6). */
  readonly pageSize?: number;
  /** Oculta visualmente el título cuando la página ya lo muestra. */
  readonly hideHeading?: boolean;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

function EmptyState() {
  return (
    <div className="mx-auto max-w-[800px] py-2 text-center">
      <h3 className="mb-1 text-base font-semibold text-brand-ink">
        Todavía no tenés trabajos activos
      </h3>
      <p className="text-sm text-brand-muted">
        Cuando publiques o aceptes una solicitud, la vas a ver acá.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 py-2" role="status" aria-label="Cargando trabajos activos">
      <div className="h-12 w-full animate-pulse rounded bg-brand-ice" />
      <div className="h-12 w-full animate-pulse rounded bg-brand-ice" />
    </div>
  );
}

function RefreshOnFocus({ onRefresh }: { readonly onRefresh: () => void }) {
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        onRefresh();
      }
    };
    const handleFocus = () => onRefresh();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [onRefresh]);

  return null;
}

function ClientActiveJobs() {
  const { status, requests, error, reload } = useMisSolicitudes();
  const activeJobs = requests.filter((request) => request.status === 'HIRED');

  return (
    <>
      <RefreshOnFocus onRefresh={reload} />
      {status === 'loading' && <LoadingState />}
      {status === 'error' && error !== null && (
        <div role="alert" className="py-6 text-center text-sm text-brand-danger">
          <p className="mb-3">{error.message}</p>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center justify-center rounded-full border border-brand-line px-4 py-1.5 text-xs font-semibold text-brand-ink transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            Reintentar
          </button>
        </div>
      )}
      {status === 'success' && activeJobs.length === 0 && <EmptyState />}
      {status === 'success' && activeJobs.length > 0 && (
        <ul className="divide-y divide-brand-line">
          {activeJobs.map((job) => (
            <li
              key={job.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                  {getSolicitudTradeName(job.tradeName)}
                </p>
                <h3 className="truncate text-sm font-semibold text-brand-ink">
                  {getSolicitudTitle(job.title)}
                </h3>
                <p className="text-xs text-brand-muted">
                  {getSolicitudLocation(job.serviceLocation)} ·{' '}
                  {formatSolicitudDate(job.createdAt)}
                </p>
              </div>
              <Link
                to={`/solicitudes/${job.id}`}
                className="inline-flex items-center justify-center self-start rounded-full border border-brand-green px-3.5 py-1.5 text-xs font-bold text-brand-green transition hover:bg-brand-ice"
              >
                Ver trabajo
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ProfessionalActiveJobs({ pageSize }: { readonly pageSize: number }) {
  const { quotations, isLoading, error, refetch } = useProfessionalQuotations({
    initialFilter: 'ACCEPTED',
    pageSize,
  });
  const {
    status: completeStatus,
    error: completeError,
    complete,
    reset: resetComplete,
  } = useCompleteServiceRequest();
  const [selectedJob, setSelectedJob] = useState<{
    readonly id: number;
    readonly title: string;
    readonly clientName: string;
  } | null>(null);
  // Trabajo recién finalizado: dispara la calificación del cliente (US 7).
  const [ratingJob, setRatingJob] = useState<{
    readonly serviceRequestId: number;
    readonly title: string;
    readonly clientName: string;
    readonly tradeName: string | null;
    readonly completedAt: string | null;
  } | null>(null);
  // Trabajo cuyo detalle (la cotización aceptada) se está consultando.
  const [detailJob, setDetailJob] = useState<{
    readonly quotationId: number;
    readonly serviceRequestId: number;
  } | null>(null);
  const [completedJobIds, setCompletedJobIds] = useState<ReadonlySet<number>>(
    () => new Set<number>(),
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const activeJobs = quotations.filter(
    (quotation) =>
      quotation.status === 'ACCEPTED' &&
      (quotation.serviceRequest.status === 'HIRED' ||
        quotation.serviceRequest.status === 'IN_DISPUTE') &&
      !completedJobIds.has(quotation.serviceRequest.id),
  );

  const openDialog = (
    jobId: number,
    title: string,
    clientName: string,
  ): void => {
    resetComplete();
    setSelectedJob({ id: jobId, title, clientName });
  };

  const closeDialog = (): void => {
    setSelectedJob(null);
    resetComplete();
  };

  const handleComplete = async (confirmationCode: string): Promise<void> => {
    if (selectedJob === null) {
      return;
    }

    const result = await complete(selectedJob.id, confirmationCode);
    if (result === null) {
      return;
    }

    setCompletedJobIds((current) => {
      const next = new Set(current);
      next.add(result.serviceRequestId);
      return next;
    });
    setSuccessMessage(
      `El trabajo "${selectedJob.title}" quedó marcado como realizado.`,
    );
    setSelectedJob(null);
    // Tras validar el código, el Profesional califica al Cliente de inmediato.
    // Suprimimos el gate global para este trabajo antes de montar el modal.
    suppressRatingPrompt(result.serviceRequestId, 'PROFESSIONAL');
    setRatingJob({
      serviceRequestId: result.serviceRequestId,
      title: selectedJob.title,
      clientName: selectedJob.clientName,
      tradeName: result.tradeName ?? null,
      completedAt: result.completedAt ?? null,
    });
    void refetch();
  };

  return (
    <>
      <RefreshOnFocus
        onRefresh={() => {
          void refetch();
        }}
      />
      {successMessage !== null && (
        <div className="mb-3">
          <Alert
            variant="success"
            title="Trabajo finalizado"
            action={
              <button
                type="button"
                onClick={() => setSuccessMessage(null)}
                className="text-xs font-semibold underline"
              >
                Cerrar aviso
              </button>
            }
          >
            {successMessage}
          </Alert>
        </div>
      )}
      {isLoading && <LoadingState />}
      {!isLoading && error !== null && (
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
      {!isLoading && error === null && activeJobs.length === 0 && <EmptyState />}
      {!isLoading && error === null && activeJobs.length > 0 && (
        <ul className="divide-y divide-brand-line">
          {activeJobs.map((job) => (
            <li
              key={job.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                {job.serviceRequest.status === 'IN_DISPUTE' && (
                  <span className="mb-1 inline-flex items-center rounded-full border border-brand-warning-line bg-brand-warning-tint px-2.5 py-0.5 text-xs font-semibold text-brand-warning-ink">
                    En disputa
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <UserAvatar
                    name={job.client.fullName}
                    imageUrl={job.client.profilePhotoUrl}
                    size="xs"
                    tone="blue"
                  />
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                    Cliente: {job.client.fullName}
                  </p>
                </div>
                <h3 className="truncate text-sm font-semibold text-brand-ink">
                  {getSolicitudTitle(job.serviceRequest.title)}
                </h3>
                <p className="text-xs text-brand-muted">
                  {formatCurrency(job.amount)} ·{' '}
                  {formatSolicitudDate(job.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start">
                {job.serviceRequest.status === 'IN_DISPUTE' ? (
                  job.serviceRequest.disputeId != null && (
                    <Link
                      to={professionalDisputeRespondPath(job.serviceRequest.disputeId)}
                      data-testid="present-dispute-evidence"
                      className="inline-flex items-center justify-center rounded-full border border-brand-warning-line bg-brand-warning-tint px-3.5 py-1.5 text-xs font-bold text-brand-warning-ink transition hover:opacity-80"
                    >
                      Presentar pruebas
                    </Link>
                  )
                ) : (
                <button
                  type="button"
                  onClick={() =>
                    openDialog(
                      job.serviceRequest.id,
                      getSolicitudTitle(job.serviceRequest.title),
                      job.client.fullName,
                    )
                  }
                  className="inline-flex items-center justify-center rounded-full bg-brand-green px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-green-dark"
                >
                  Marcar como finalizado
                </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setDetailJob({
                      quotationId: job.id,
                      serviceRequestId: job.serviceRequest.id,
                    })
                  }
                  className="inline-flex items-center justify-center rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
                >
                  Ver trabajo
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ProfessionalQuotationDetailModal
        quotationId={detailJob?.quotationId ?? null}
        serviceRequestId={detailJob?.serviceRequestId ?? null}
        onClose={() => setDetailJob(null)}
      />

      {selectedJob !== null && (
        <CompleteServiceDialog
          jobTitle={selectedJob.title}
          isSubmitting={completeStatus === 'submitting'}
          apiError={completeError?.message ?? null}
          onCancel={closeDialog}
          onSubmit={(code) => {
            void handleComplete(code);
          }}
        />
      )}

      {ratingJob !== null && (
        <ProfessionalReviewPrompt
          serviceRequestId={ratingJob.serviceRequestId}
          serviceTitle={ratingJob.title}
          tradeName={ratingJob.tradeName}
          completedAt={ratingJob.completedAt}
          clientName={ratingJob.clientName}
          onClose={() => setRatingJob(null)}
        />
      )}
    </>
  );
}

export function ActiveJobsSection({
  isProfessional,
  pageSize = 6,
  hideHeading = false,
}: ActiveJobsSectionProps) {
  return (
    <section
      id="trabajos-activos"
      aria-labelledby="active-jobs-title"
      className="scroll-mt-4 rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2
          id="active-jobs-title"
          className={hideHeading ? 'sr-only' : 'text-lg font-bold text-brand-ink'}
        >
          Trabajos activos
        </h2>
      </div>
      {isProfessional ? <ProfessionalActiveJobs pageSize={pageSize} /> : <ClientActiveJobs />}
    </section>
  );
}
