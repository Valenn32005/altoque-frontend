export interface ClientRatingSummaryProps {
  averageRating: number;
  totalReviewsCount: number;
  /** El backend puede enviar `null` (cliente sin calificaciones): se trata como lista vacía. */
  ratingDistribution?: { rating: number; count: number }[] | null;
}

export function ClientRatingSummary({
  averageRating,
  totalReviewsCount,
  ratingDistribution: rawRatingDistribution,
}: ClientRatingSummaryProps) {
  const ratingDistribution = rawRatingDistribution ?? [];
  const hasReviews = totalReviewsCount > 0 && averageRating > 0;
  const roundedRating = Math.round(averageRating);
  const formattedScore = averageRating.toFixed(1).replace('.', ',');

  return (
    <div className="rounded-lg border border-brand-line bg-brand-green-tint/40 p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`Calificación: ${formattedScore} de 5 estrellas`}>
            {[1, 2, 3, 4, 5].map((starIndex) => (
              <svg
                key={starIndex}
                className={`h-5 w-5 ${
                  hasReviews && starIndex <= roundedRating
                    ? 'text-brand-warning fill-brand-warning'
                    : 'text-gray-300 fill-gray-200'
                }`}
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>

          {hasReviews ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-brand-ink">{formattedScore}</span>
              <span className="text-xs text-brand-muted">/ 5.0</span>
            </div>
          ) : (
            <span className="text-sm font-medium text-brand-muted">Sin calificaciones</span>
          )}
        </div>

        <div className="text-sm text-brand-muted">
          {hasReviews ? (
            <span>
              {totalReviewsCount === 1
                ? '1 calificación otorgada por profesionales'
                : `${totalReviewsCount} calificaciones otorgadas por profesionales`}
            </span>
          ) : (
            <p className="italic text-brand-muted">Este cliente todavía no tiene calificaciones.</p>
          )}
        </div>
      </div>
      {ratingDistribution.length > 0 && (
        <div className="mt-4 space-y-1" aria-label="Distribución de calificaciones">
          {[5, 4, 3, 2, 1].map((rating) => {
            const count = ratingDistribution.find((entry) => entry.rating === rating)?.count ?? 0;
            const percentage = totalReviewsCount > 0 ? Math.min(100, (count / totalReviewsCount) * 100) : 0;
            return <div key={rating} className="flex items-center gap-2 text-xs">
              <span className="w-8">{rating} ★</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-brand-muted/20"><div className="h-full bg-amber-400" style={{ width: `${percentage}%` }} /></div>
              <span className="w-4 text-right">{count}</span>
            </div>;
          })}
        </div>
      )}
    </div>
  );
}
