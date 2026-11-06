import { useEffect } from 'react';
import { Link } from 'react-router-dom';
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
    <div className="py-6 text-center">
      <h3 className="mb-1 text-base font-semibold text-slate-800">
        Todavía no tenés trabajos activos
      </h3>
      <p className="text-sm text-slate-500">
        Cuando publiques o aceptes una solicitud, la vas a ver acá.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 py-2" role="status" aria-label="Cargando trabajos activos">
      <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
      <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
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
        <div role="alert" className="py-6 text-center text-sm text-rose-600">
          <p className="mb-3">{error.message}</p>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Reintentar
          </button>
        </div>
      )}
      {status === 'success' && activeJobs.length === 0 && <EmptyState />}
      {status === 'success' && activeJobs.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {activeJobs.map((job) => (
            <li
              key={job.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                  {getSolicitudTradeName(job.tradeName)}
                </p>
                <h3 className="truncate text-sm font-semibold text-slate-800">
                  {getSolicitudTitle(job.title)}
                </h3>
                <p className="text-xs text-slate-500">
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

function ProfessionalActiveJobs() {
  const { quotations, isLoading, error, refetch } = useProfessionalQuotations({
    initialFilter: 'ACCEPTED',
    pageSize: 6,
  });
  const activeJobs = quotations.filter(
    (quotation) => quotation.status === 'ACCEPTED',
  );

  return (
    <>
      <RefreshOnFocus
        onRefresh={() => {
          void refetch();
        }}
      />
      {isLoading && <LoadingState />}
      {!isLoading && error !== null && (
        <div role="alert" className="py-6 text-center text-sm text-rose-600">
          <p className="mb-3">{error}</p>
          <button
            type="button"
            onClick={() => {
              void refetch();
            }}
            className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Reintentar
          </button>
        </div>
      )}
      {!isLoading && error === null && activeJobs.length === 0 && <EmptyState />}
      {!isLoading && error === null && activeJobs.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {activeJobs.map((job) => (
            <li
              key={job.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                  Cliente: {job.client.fullName}
                </p>
                <h3 className="truncate text-sm font-semibold text-slate-800">
                  {getSolicitudTitle(job.serviceRequest.title)}
                </h3>
                <p className="text-xs text-slate-500">
                  {formatCurrency(job.amount)} ·{' '}
                  {formatSolicitudDate(job.createdAt)}
                </p>
              </div>
              <Link
                to={`/solicitudes/${job.serviceRequest.id}`}
                className="inline-flex items-center justify-center self-start rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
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

export function ActiveJobsSection({ isProfessional }: ActiveJobsSectionProps) {
  return (
    <section
      aria-labelledby="active-jobs-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="active-jobs-title" className="text-lg font-bold text-slate-900">
          Trabajos activos
        </h2>
      </div>
      {isProfessional ? <ProfessionalActiveJobs /> : <ClientActiveJobs />}
    </section>
  );
}
