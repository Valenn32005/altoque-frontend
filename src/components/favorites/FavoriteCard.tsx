import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import type { FavoriteProfessionalItem } from '../../types/favorites';
import { toMediaSrc } from '../../utils/mediaUrl';

export interface FavoriteCardProps {
  professional: FavoriteProfessionalItem;
  onRemove: (professionalId: string) => Promise<void | boolean>;
  isRemoving?: boolean;
}

function getInitials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function FavoriteCard({
  professional,
  onRemove,
  isRemoving = false,
}: FavoriteCardProps) {
  const { id, fullName, profileImageUrl, trades, ratingSummary, zoneCoverage } =
    professional;
  const initials = getInitials(fullName) || 'P';
  const tradeNames = trades?.map((trade) => trade.name).join(' · ');
  const hasRating =
    Boolean(ratingSummary?.hasReviews) && ratingSummary?.averageRating != null;
  const formattedRating =
    hasRating && ratingSummary?.averageRating != null
      ? ratingSummary.averageRating.toFixed(1).replace('.', ',')
      : null;
  const filledStars =
    hasRating && ratingSummary?.averageRating != null
      ? Math.round(ratingSummary.averageRating)
      : 0;

  const handleRemove = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    await onRemove(id);
  };

  return (
    <article className="flex flex-col gap-4 px-5 py-4 transition hover:bg-brand-ice/60 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex min-w-0 items-center gap-4">
        {profileImageUrl ? (
          <img loading="lazy"
            src={toMediaSrc(profileImageUrl)}
            alt={`Foto de perfil de ${fullName}`}
            className="h-12 w-12 flex-shrink-0 rounded-full border border-brand-line object-cover"
          />
        ) : (
          <div
            aria-label={`Avatar de ${fullName}`}
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-brand-blue font-heading text-sm font-bold text-white"
          >
            {initials}
          </div>
        )}

        <div className="min-w-0">
          <Link
            to={`/profesionales/${id}`}
            className="font-heading text-[15px] font-bold text-brand-ink transition hover:text-brand-green"
          >
            {fullName}
          </Link>

          <p className="mt-0.5 truncate text-[13px] text-brand-muted">
            {tradeNames || 'Profesional'}
            {zoneCoverage ? ` · ${zoneCoverage}` : ''}
          </p>

          {hasRating && formattedRating && (
            <div
              role="img"
              aria-label={`Calificación ${formattedRating} de 5`}
              className="mt-1.5 flex items-center gap-2"
            >
              <span className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    size={14}
                    className={
                      index < filledStars
                        ? 'fill-current text-brand-green'
                        : 'text-slate-300'
                    }
                  />
                ))}
              </span>
              <span className="text-[13px] font-medium text-brand-muted">
                {formattedRating}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pl-16 sm:flex-shrink-0 sm:justify-end sm:pl-0">
        <Link
          to={`/profesionales/${id}`}
          className="inline-flex items-center justify-center rounded-full border border-brand-green px-5 py-2 text-[13px] font-semibold text-brand-green transition hover:bg-brand-green-tint focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
        >
          Ver perfil
        </Link>

        <Link
          to={`/solicitudes/nueva?profesional=${encodeURIComponent(id)}`}
          className="inline-flex items-center justify-center rounded-full bg-brand-green px-5 py-2 text-[13px] font-semibold text-white transition hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
        >
          Enviar oferta de trabajo
        </Link>

        <button
          type="button"
          onClick={handleRemove}
          disabled={isRemoving}
          aria-busy={isRemoving}
          aria-label={`Quitar a ${fullName} de favoritos`}
          title={`Quitar a ${fullName} de favoritos`}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-brand-green transition hover:bg-brand-green-tint focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRemoving ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-green border-t-transparent" />
          ) : (
            <Heart size={16} strokeWidth={1.8} aria-hidden="true" />
          )}
          <span>Quitar de favoritos</span>
        </button>
      </div>
    </article>
  );
}

export default FavoriteCard;
