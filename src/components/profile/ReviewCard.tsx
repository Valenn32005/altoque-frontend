import { useState } from 'react';
import { Star } from 'lucide-react';
import type { Review } from '../../types/professional';

export interface ReviewCardProps {
  review: Review;
}

const TRUNCATE_LENGTH = 240;

function formatReviewDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function ReviewCard({ review }: ReviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const comment = review.comment ?? 'Sin comentario.';
  const isLong = comment.length > TRUNCATE_LENGTH;
  const visibleComment =
    isLong && !isExpanded ? `${comment.slice(0, TRUNCATE_LENGTH).trimEnd()}…` : comment;

  return (
    <article className="rounded-mark border border-brand-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-brand-ink">{review.clientName}</p>
          {review.serviceCategory && (
            <p className="text-xs text-brand-muted">{review.serviceCategory}</p>
          )}
        </div>
        <time className="text-xs text-brand-muted" dateTime={review.createdAt}>
          {formatReviewDate(review.createdAt)}
        </time>
      </div>

      <div className="mt-2 flex items-center gap-0.5 text-brand-green-dark">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={`h-4 w-4 ${index < review.rating ? 'fill-current' : 'text-brand-line'}`}
            aria-hidden="true"
          />
        ))}
        <span className="ml-2 text-xs font-semibold text-brand-muted">{review.rating}/5</span>
      </div>

      <p className="mt-3 whitespace-pre-line text-sm text-brand-ink">{visibleComment}</p>

      {isLong && (
        <button
          type="button"
          onClick={() => setIsExpanded((previous) => !previous)}
          className="mt-2 text-sm font-semibold text-brand-blue hover:text-brand-blue-dark focus:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 rounded"
        >
          {isExpanded ? 'Ver menos' : 'Ver más'}
        </button>
      )}
    </article>
  );
}
