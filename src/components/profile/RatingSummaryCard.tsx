import { Star } from 'lucide-react';
import type { RatingSummary } from '../../types/professional';

export interface RatingSummaryCardProps {
  ratingSummary: RatingSummary;
}

export function RatingSummaryCard({ ratingSummary }: RatingSummaryCardProps) {
  const { averageRating, totalReviews, hasReviews } = ratingSummary;
  const hasRating = hasReviews && averageRating !== null;
  const filledStars = hasRating ? Math.round(averageRating) : 0;

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-brand-ink">Reputación</h2>

      {hasRating ? (
        <div className="mt-4">
          <div className="flex items-end gap-3">
            <span className="font-heading text-4xl font-bold text-brand-ink">
              {averageRating.toFixed(1)}
            </span>
            <span className="mb-1 text-sm text-brand-muted">de 5 estrellas</span>
          </div>

          <div className="mt-2 flex items-center gap-1 text-brand-green-dark">
            {Array.from({ length: 5 }, (_, index) => (
              <Star
                key={index}
                className={`h-5 w-5 ${index < filledStars ? 'fill-current' : 'text-brand-line'}`}
                aria-hidden="true"
              />
            ))}
          </div>

          <p className="mt-2 text-sm text-brand-muted">
            {totalReviews} {totalReviews === 1 ? 'calificación recibida' : 'calificaciones recibidas'}
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-brand-muted">Sin calificaciones registradas.</p>
      )}
    </section>
  );
}
