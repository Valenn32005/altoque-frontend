import { Link } from 'react-router-dom';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';
import { QuotationStatusBadge } from '../quotations/QuotationStatusBadge';
import {
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SOLICITUDES_PATH,
} from '../../constants/routes';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return initials || 'C';
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProfessionalQuotationsSection() {
  const { quotations, isLoading, error, refetch } = useProfessionalQuotations({
    initialFilter: 'ALL',
    pageSize: 3,
  });

  return (
    <section
      aria-labelledby="quotes-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="quotes-title" className="text-lg font-bold text-slate-900">
          Cotizaciones enviadas
        </h2>
        <Link
          to={PROFESSIONAL_QUOTATIONS_PATH}
          className="inline-flex items-center justify-center rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
        >
          Ver todas mis cotizaciones
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Cargando cotizaciones enviadas"
          className="space-y-3 py-2"
        >
          <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
        </div>
      )}

      {!isLoading && error && (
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

      {!isLoading && !error && quotations.length === 0 && (
        <div className="py-6 text-center">
          <p className="mb-3 text-sm text-slate-500">
            Todavía no enviaste cotizaciones
          </p>
          <Link
            to={PROFESSIONAL_SOLICITUDES_PATH}
            className="inline-flex items-center justify-center rounded-full bg-brand-blue px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-blue-dark"
          >
            Ver solicitudes
          </Link>
        </div>
      )}

      {!isLoading && !error && quotations.length > 0 && (
        <div className="space-y-3">
          {quotations.map((quotation) => (
            <div
              key={quotation.id}
              className="flex flex-col gap-3 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white"
                >
                  {getInitials(quotation.client.fullName)}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    {quotation.serviceRequest.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cliente: {quotation.client.fullName}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <QuotationStatusBadge status={quotation.status} />

                <span className="font-bold text-slate-900">
                  {formatCurrency(quotation.amount)}
                </span>

                <Link
                  to={`/solicitudes/${quotation.serviceRequest.id}`}
                  aria-label={`Ver cotización de ${quotation.serviceRequest.title}`}
                  className="inline-flex items-center justify-center rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-medium text-brand-blue transition hover:bg-brand-blue-tint"
                >
                  Ver cotización
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
