import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useRecentClientQuotations } from '../../hooks/useRecentClientQuotations';
import { toMediaSrc } from '../../utils/mediaUrl';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return initials || 'P';
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatRating(rating: number): string {
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating);
}

export function ClientQuotationsSection() {
  const { quotations, isLoading, error, refetch } = useRecentClientQuotations({ limit: 3 });

  return (
    <section
      aria-labelledby="quotes-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="quotes-title" className="text-lg font-bold text-brand-ink">
          Cotizaciones recibidas
        </h2>
        <Link
          to="/solicitudes"
          className="inline-flex items-center justify-center rounded-full border border-brand-green px-3.5 py-1.5 text-xs font-bold text-brand-green transition hover:bg-brand-ice"
        >
          Ver mis solicitudes
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Cargando cotizaciones recibidas"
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
            Todavía no recibiste cotizaciones
          </p>
        </div>
      )}

      {!isLoading && !error && quotations.length > 0 && (
        <div className="space-y-3">
          {quotations.map((quotation) => {
            const subtitle = quotation.serviceRequestTradeName
              ? `${quotation.serviceRequestTradeName} · ${quotation.serviceRequestTitle}`
              : quotation.serviceRequestTitle;

            const mediaSrc = toMediaSrc(quotation.professionalImageUrl);
            const hasRating =
              quotation.averageRating !== null &&
              quotation.averageRating !== undefined &&
              Number.isFinite(quotation.averageRating);
            const roundedRating = hasRating
              ? Math.round(quotation.averageRating * 10) / 10
              : 0;
            const filledStars = hasRating ? Math.round(roundedRating) : 0;
            const formattedRating = hasRating
              ? formatRating(quotation.averageRating)
              : null;

            return (
              <div
                key={quotation.id}
                className="flex flex-col gap-3 border-b border-brand-line py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  {mediaSrc ? (
                    <img loading="lazy"
                      src={mediaSrc}
                      alt={`Foto de ${quotation.professionalName}`}
                      className="h-10 w-10 flex-shrink-0 rounded-full border border-brand-line object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-green text-xs font-bold text-white"
                    >
                      {getInitials(quotation.professionalName)}
                    </span>
                  )}
                  <div>
                    <h3 className="text-sm font-semibold text-brand-ink">
                      {quotation.professionalName}
                    </h3>
                    <p className="text-xs text-brand-muted">{subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  {hasRating && formattedRating && (
                    <div
                      role="img"
                      aria-label={`Calificación ${formattedRating} de 5`}
                      className="flex items-center gap-1 text-xs font-bold text-brand-green-dark"
                    >
                      <span className="flex gap-0.5" aria-hidden="true">
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            size={12}
                            className={
                              index < filledStars
                                ? 'fill-current text-brand-green'
                                : 'text-slate-300'
                            }
                          />
                        ))}
                      </span>
                      <span className="text-brand-muted" aria-hidden="true">
                        {formattedRating}
                      </span>
                      {quotation.totalReviews !== undefined && quotation.totalReviews > 0 && (
                        <span className="font-normal text-brand-muted" aria-hidden="true">
                          ({quotation.totalReviews})
                        </span>
                      )}
                    </div>
                  )}

                  <span className="text-right">
                    <span className="block text-xs text-brand-muted">Cotización</span>
                    <span className="block font-semibold text-brand-ink">{formatCurrency(quotation.amount)}</span>
                    <span className="mt-1 block text-xs text-brand-muted">Visita a pagar</span>
                    <span className="block font-bold text-brand-green-dark">
                      {quotation.visitCost != null ? formatCurrency(quotation.visitCost) : 'No informada'}
                    </span>
                  </span>

                  <Link
                    to={`/profesionales/${quotation.professionalId}`}
                    aria-label={`Ver perfil de ${quotation.professionalName}`}
                    className="inline-flex items-center justify-center rounded-full border border-brand-green px-4 py-1.5 text-xs font-medium text-brand-green transition hover:bg-brand-ice"
                  >
                    Ver perfil
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
