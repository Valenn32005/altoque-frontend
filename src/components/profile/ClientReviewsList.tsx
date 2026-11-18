import { useState } from 'react';
import { UserAvatar } from '../ui/UserAvatar';
import type { ClientReview } from '../../types/clientProfile';

/** Cantidad de reseñas visibles al ingresar (las más recientes). */
const VISIBLE_REVIEWS_LIMIT = 5;

/** Tope de reseñas acumuladas por perfil que retorna el backend. */
const MAX_RETAINED_REVIEWS = 50;

export interface ClientReviewsListProps {
  /** El backend puede enviar `null`: se trata como lista vacía. */
  reviews: ClientReview[] | null;
  /** Total real de reseñas recibidas por el cliente (para el aviso de histórico recortado). */
  totalReviewsCount?: number;
  /** Ajusta los textos cuando el cliente está viendo su propio perfil. */
  isOwnProfile?: boolean;
}

export function formatReviewDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function ClientReviewsList({
  reviews: rawReviews,
  totalReviewsCount,
  isOwnProfile = false,
}: ClientReviewsListProps) {
  const [showAll, setShowAll] = useState(false);
  const reviews = rawReviews ?? [];
  const hasOverflow = reviews.length > VISIBLE_REVIEWS_LIMIT;
  const visibleReviews = hasOverflow && !showAll
    ? reviews.slice(0, VISIBLE_REVIEWS_LIMIT)
    : reviews;

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-semibold text-brand-ink">
          Comentarios y calificaciones de profesionales
        </h3>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue bg-brand-blue-tint border border-brand-blue/20 rounded-lg px-2.5 py-1">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
          {isOwnProfile
            ? 'Visible para la comunidad de profesionales'
            : 'Visible únicamente para la comunidad de profesionales'}
        </span>
      </div>

      {reviews.length === 0 ? (
        <div
          data-testid="empty-reviews-state"
          className="rounded-lg border border-dashed border-brand-line bg-brand-ice/50 p-6 text-center"
        >
          <svg
            className="mx-auto h-8 w-8 text-brand-muted"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          <p className="mt-2 text-sm font-medium text-brand-ink">Todavía no hay comentarios</p>
          <p className="mt-1 text-xs text-brand-muted">
            Este cliente aún no ha recibido reseñas ni calificaciones de otros profesionales tras servicios completados.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-brand-line rounded-lg border border-brand-line bg-white shadow-sm" role="list">
          {visibleReviews.map((review) => (
            <li key={review.reviewId} className="p-4 sm:p-5">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <UserAvatar
                    name={review.professionalName}
                    imageUrl={review.professionalProfilePhotoUrl}
                    size="xs"
                  />
                  <span className="text-sm font-semibold text-brand-ink">
                    {review.professionalName}
                  </span>
                  <span className="text-xs text-brand-muted">· Profesional verificado</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`${review.rating} de 5 estrellas`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <svg
                        key={s}
                        className={`h-4 w-4 ${
                          s <= review.rating ? 'text-brand-warning fill-brand-warning' : 'text-gray-200 fill-gray-200'
                        }`}
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <span className="text-xs text-brand-muted">
                    {formatReviewDate(review.createdAt)}
                  </span>
                </div>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-brand-ink whitespace-pre-line">
                {review.comment}
              </p>
            </li>
          ))}
        </ul>
      )}

      {hasOverflow && !showAll && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-blue/20 bg-brand-blue-tint px-3 py-1.5 text-sm font-medium text-brand-blue transition-colors hover:bg-brand-blue-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            onClick={() => setShowAll(true)}
            aria-expanded={false}
          >
            Ver más comentarios
          </button>
        </div>
      )}

      {showAll && hasOverflow && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            className="rounded-lg border border-brand-line bg-brand-ice px-3 py-1.5 text-sm font-medium text-brand-muted transition-colors hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            onClick={() => setShowAll(false)}
            aria-expanded={true}
          >
            Ver menos comentarios
          </button>
        </div>
      )}

      {typeof totalReviewsCount === 'number' && totalReviewsCount > MAX_RETAINED_REVIEWS && (
        <p className="mt-2 text-center text-xs text-brand-muted">
          {`Mostrando las últimas ${MAX_RETAINED_REVIEWS} de ${totalReviewsCount}`}
        </p>
      )}
    </section>
  );
}
