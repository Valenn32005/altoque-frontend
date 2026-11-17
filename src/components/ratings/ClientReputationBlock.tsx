/**
 * Bloque de reputación del cliente para profesionales (US 25).
 *
 * Se muestra dentro del formulario de cotización: promedio combinado
 * (público + comunidad), distribución por estrellas y comentarios de colegas.
 * Nunca se renderiza en vistas del cliente.
 */
import { useClientCommunityReviews } from '../../hooks/useClientCommunityReviews';
import type { RatingDistributionEntry } from '../../types/rating';

export interface ClientReputationBlockProps {
  readonly clientId: number | null;
}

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

function formatAverage(average: number): string {
  return average.toFixed(1).replace('.', ',');
}

function DistributionBar({
  entry,
  total,
}: {
  entry: RatingDistributionEntry;
  total: number;
}) {
  const percentage = total > 0 ? (entry.count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2 text-xs" key={`distribution-${entry.rating}`}>
      <span className="w-8 font-medium text-brand-ink">{entry.rating} ★</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-muted/20">
        <div
          className="h-full rounded-full bg-brand-blue"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="w-4 text-right text-brand-muted">{entry.count}</span>
    </div>
  );
}

export function ClientReputationBlock({ clientId }: ClientReputationBlockProps) {
  const { status, data, error, reload } = useClientCommunityReviews(clientId);

  if (clientId === null) {
    return null;
  }

  return (
    <section
      aria-labelledby="client-reputation-title"
      className="rounded-card border border-brand-line bg-brand-blue-tint/30 p-4"
      data-testid="client-reputation-block"
    >
      <h3
        id="client-reputation-title"
        className="font-heading text-sm font-bold text-brand-ink"
      >
        Reputación del cliente
      </h3>
      <p className="mt-0.5 text-xs text-brand-muted">
        Visible solo para la comunidad profesional.
      </p>

      {status === 'loading' && (
        <p role="status" className="mt-3 text-sm text-brand-muted" data-testid="client-reputation-loading">
          Cargando reputación del cliente...
        </p>
      )}

      {status === 'error' && error !== null && (
        <div role="alert" className="mt-3" data-testid="client-reputation-error">
          <p className="text-sm font-medium text-brand-red">{error.message}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-1 text-sm font-semibold text-brand-blue hover:underline"
          >
            Reintentar reputación del cliente
          </button>
        </div>
      )}

      {status === 'success' && data !== null && (
        <div data-testid="client-reputation-content">
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-brand-ink">
              {data.ratingSummary.hasReviews && data.ratingSummary.averageRating !== null
                ? formatAverage(data.ratingSummary.averageRating)
                : '—'}
            </span>
            <span className="text-xs text-brand-muted">/ 5,0</span>
            <span className="text-xs text-brand-muted">
              {data.ratingSummary.totalReviews === 1
                ? '· 1 calificación'
                : `· ${data.ratingSummary.totalReviews} calificaciones`}
            </span>
          </div>

          <div className="mt-2 space-y-1" aria-label="Distribución de calificaciones">
            {(data.ratingSummary.ratingDistribution ?? []).map((entry) => (
              <DistributionBar
                key={entry.rating}
                entry={entry}
                total={data.ratingSummary.totalReviews}
              />
            ))}
          </div>

          <h4 className="mt-4 text-xs font-bold uppercase tracking-wide text-brand-muted">
            Comentarios de colegas
          </h4>
          {data.comentarios.length === 0 ? (
            <p className="mt-1 text-sm text-brand-muted" data-testid="client-community-empty">
              Todavía no hay comentarios de otros profesionales sobre este cliente.
            </p>
          ) : (
            <ul className="mt-2 space-y-3" data-testid="client-community-comments">
              {data.comentarios.map((entry) => (
                <li
                  key={entry.reviewId}
                  className="rounded-lg bg-white px-3 py-2 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-bold text-amber-500"
                      aria-label={`Calificación: ${entry.rating ?? 'sin estrellas'} de 5`}
                    >
                      {'★'.repeat(entry.rating ?? 0) || 'Sin estrellas'}
                    </span>
                    <span className="text-xs text-brand-muted">
                      {formatDate(entry.createdAt)}
                    </span>
                  </div>
                  {entry.comment !== null && entry.comment.length > 0 && (
                    <p className="mt-1 text-sm text-brand-ink">{entry.comment}</p>
                  )}
                  <p className="mt-1 text-xs text-brand-muted">
                    {entry.professionalName}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
