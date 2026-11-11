import { Link } from 'react-router-dom';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';
import { QuotationStatusBadge } from '../quotations/QuotationStatusBadge';
import { VerCotizacionButton } from '../quotations/VerCotizacionButton';
import { UserAvatar } from '../ui/UserAvatar';
import { PROFESSIONAL_QUOTATIONS_PATH } from '../../constants/routes';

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
        <h2 id="quotes-title" className="text-lg font-bold text-brand-ink">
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
          <div className="h-12 w-full animate-pulse rounded bg-brand-ice" />
          <div className="h-12 w-full animate-pulse rounded bg-brand-ice" />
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
            className="inline-flex items-center justify-center rounded-full border border-brand-line px-4 py-1.5 text-xs font-semibold text-brand-ink transition hover:bg-brand-ice"
          >
            Reintentar
          </button>
        </div>
      )}

      {!isLoading && !error && quotations.length === 0 && (
        <div className="mx-auto max-w-[800px] py-2 text-center">
          <p className="text-sm text-brand-muted">
            Todavía no enviaste cotizaciones
          </p>
        </div>
      )}

      {!isLoading && !error && quotations.length > 0 && (
        <div className="space-y-3">
          {quotations.map((quotation) => (
            <div
              key={quotation.id}
              className="flex flex-col gap-3 border-b border-brand-line py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <UserAvatar
                  name={quotation.client.fullName}
                  imageUrl={quotation.client.profilePhotoUrl}
                  size="md"
                />
                <div>
                  <h3 className="text-sm font-semibold text-brand-ink">
                    {quotation.serviceRequest.title}
                  </h3>
                  <p className="text-xs text-brand-muted">
                    Cliente: {quotation.client.fullName}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <QuotationStatusBadge status={quotation.status} />

                <span className="font-bold text-brand-ink">
                  {formatCurrency(quotation.amount)}
                </span>

                <VerCotizacionButton
                  quotationId={quotation.id}
                  serviceRequestId={quotation.serviceRequest.id}
                  serviceRequestStatus={quotation.serviceRequest.status}
                  quotationStatus={quotation.status}
                  ariaLabel={`Ver cotización de ${quotation.serviceRequest.title}`}
                  className="inline-flex items-center justify-center rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-medium text-brand-blue transition hover:bg-brand-blue-tint"
                >
                  Ver cotización
                </VerCotizacionButton>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
