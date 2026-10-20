import { MessageSquareOff } from 'lucide-react';
import { ReviewCard } from './ReviewCard';
import type { RatingSummary, Review } from '../../types/professional';

export interface ReviewsListProps {
  reviews: readonly Review[];
  ratingSummary: RatingSummary;
}

export function ReviewsList({ reviews, ratingSummary }: ReviewsListProps) {
  const hasReviews = ratingSummary.hasReviews && reviews.length > 0;

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-brand-ink">Opiniones de clientes</h2>
        {hasReviews && (
          <span className="text-sm text-brand-muted">{reviews.length} recientes</span>
        )}
      </div>

      {hasReviews ? (
        <div className="mt-4 space-y-4">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-mark bg-brand-ice px-4 py-8 text-center">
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
