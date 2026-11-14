import { useState } from 'react';
import { MessageSquareOff } from 'lucide-react';
import { ReviewCard } from './ReviewCard';
import type { RatingSummary, Review } from '../../types/professional';

/** Cantidad de reseñas visibles al ingresar (las más recientes). */
const VISIBLE_REVIEWS_LIMIT = 5;

/** Tope de reseñas acumuladas por perfil que retorna el backend. */
const MAX_RETAINED_REVIEWS = 50;

export interface ReviewsListProps {
  reviews: readonly Review[];
  ratingSummary: RatingSummary;
}

export function ReviewsList({ reviews, ratingSummary }: ReviewsListProps) {
  const [showAll, setShowAll] = useState(false);
  const hasReviews = ratingSummary.hasReviews && reviews.length > 0;
  const hasOverflow = reviews.length > VISIBLE_REVIEWS_LIMIT;
  const visibleReviews = hasOverflow && !showAll
    ? reviews.slice(0, VISIBLE_REVIEWS_LIMIT)
    : reviews;

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-brand-ink">Opiniones de clientes</h2>
        {hasReviews && (
          <span className="text-sm text-brand-muted">{ratingSummary.totalReviews} opiniones</span>
        )}
      </div>

      {hasReviews ? (
        <div className="mt-4 space-y-4">
          {visibleReviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}

          {hasOverflow && !showAll && (
            <div className="flex flex-col items-center gap-1 pt-1">
              <button
                type="button"
                className="btn out c"
                onClick={() => setShowAll(true)}
                aria-expanded={false}
              >
                Ver más opiniones
              </button>
            </div>
          )}

          {showAll && hasOverflow && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                className="btn out c sm"
                onClick={() => setShowAll(false)}
                aria-expanded={true}
              >
                Ver menos opiniones
              </button>
            </div>
          )}

          {ratingSummary.totalReviews > MAX_RETAINED_REVIEWS && (
            <p className="text-center text-xs text-brand-muted">
              {`Mostrando las últimas ${MAX_RETAINED_REVIEWS} de ${ratingSummary.totalReviews}`}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-card bg-brand-ice px-4 py-8 text-center">
          <MessageSquareOff className="h-8 w-8 text-brand-muted" aria-hidden="true" />
          <p className="mt-3 font-semibold text-brand-ink">
            Profesional sin calificaciones registradas
          </p>
          <p className="mt-1 max-w-sm text-sm text-brand-muted">
            Todavía no recibió opiniones de clientes en AlToque.
          </p>
        </div>
      )}
    </section>
  );
}
