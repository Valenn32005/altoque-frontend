import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useFavoritesList } from '../../hooks/useFavoritesList';
import { FAVORITES_PATH } from '../../constants/routes';
import { toMediaSrc } from '../../utils/mediaUrl';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return initials || 'P';
}

function formatRating(rating: number): string {
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating);
}

export function FavoritesSection() {
  const { items, isLoading, error, refetch } = useFavoritesList({ pageSize: 3 });

  return (
    <section
      aria-labelledby="favorites-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 id="favorites-title" className="text-lg font-bold text-brand-ink">
          Favoritos
        </h2>
        <Link
          to={FAVORITES_PATH}
          className="text-sm font-semibold text-brand-green transition hover:text-brand-green-dark"
        >
          Ver todos mis favoritos →
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Cargando favoritos"
          className="space-y-3 py-2"
        >
          <div className="h-12 w-full animate-pulse rounded bg-brand-ice" />
          <div className="h-12 w-full animate-pulse rounded bg-brand-ice" />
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

      {!isLoading && !error && items.length === 0 && (
        <div className="mx-auto max-w-[800px] py-2 text-center">
          <p className="mb-3 text-sm text-brand-muted">
            Todavía no guardaste favoritos
          </p>
          <Link
            to="/buscar"
            className="inline-flex items-center justify-center rounded-full bg-brand-green px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-green-dark"
          >
            Buscar profesionales
          </Link>
        </div>
      )}

      {!isLoading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((favorite) => {
            const tradeNames =
              favorite.trades.map((t) => t.name).join(', ') || 'Profesional';
            const subtitle = favorite.zoneCoverage
              ? `${tradeNames} · ${favorite.zoneCoverage}`
              : tradeNames;

            const mediaSrc = toMediaSrc(favorite.profileImageUrl);
            const average = favorite.ratingSummary?.averageRating;
            const hasRating =
              average !== null && average !== undefined && Number.isFinite(average);
            const roundedRating = hasRating ? Math.round(average * 10) / 10 : 0;
            const filledStars = hasRating ? Math.round(roundedRating) : 0;
            const formattedRating = hasRating ? formatRating(average) : null;

            return (
              <div
                key={favorite.id}
                className="flex flex-col gap-3 border-b border-brand-line py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <ProfessionalPhoto badge={favorite.badge} identityVerified={favorite.identityVerified} size="sm">
                  {mediaSrc ? (
                    <img loading="lazy"
                      src={mediaSrc}
                      alt={`Foto de ${favorite.fullName}`}
                      className="h-10 w-10 flex-shrink-0 rounded-full border border-brand-line object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-green text-xs font-bold text-white"
                    >
                      {getInitials(favorite.fullName)}
                    </span>
                  )}
                  </ProfessionalPhoto>
                  <div>
                    <h3 className="text-sm font-semibold text-brand-ink">
                      {favorite.fullName}
                    </h3>
                    <p className="text-xs text-brand-muted">{subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  {formattedRating && (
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
                    </div>
                  )}

                  <Link
                    to={`/profesionales/${favorite.id}`}
                    aria-label={`Ver perfil de ${favorite.fullName}`}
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
