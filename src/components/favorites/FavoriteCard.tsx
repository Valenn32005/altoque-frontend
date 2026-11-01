import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Trash2 } from 'lucide-react';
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

  const handleRemove = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    await onRemove(id);
  };

  return (
    <article className="group flex flex-col justify-between rounded-card border border-brand-line bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {profileImageUrl ? (
              <img
                src={toMediaSrc(profileImageUrl)}
                alt={`Foto de perfil de ${fullName}`}
                className="h-14 w-14 rounded-full border-2 border-brand-blue-tint object-cover"
              />
            ) : (
              <div
                aria-label={`Avatar de ${fullName}`}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-blue font-heading text-lg font-bold text-white"
              >
                {initials}
              </div>
            )}
            <div>
              <Link
                to={`/profesionales/${id}`}
                className="font-heading text-base font-bold text-brand-ink transition hover:text-brand-blue"
              >
                {fullName}
              </Link>

              {zoneCoverage && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-brand-muted">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{zoneCoverage}</span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            disabled={isRemoving}
            aria-busy={isRemoving}
            aria-label={`Quitar a ${fullName} de favoritos`}
            title={`Quitar a ${fullName} de favoritos`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-brand-line text-brand-muted transition hover:border-brand-red/30 hover:bg-brand-red-tint hover:text-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRemoving ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-red border-t-transparent" />
            ) : (
              <Trash2 className="h-4 w-4 text-brand-muted group-hover:text-brand-red" aria-hidden="true" />
            )}
          </button>
        </div>

        {trades && trades.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {trades.map((trade) => (
              <span
                key={trade.id}
                className="inline-flex items-center rounded-full bg-brand-blue-tint px-2.5 py-0.5 text-xs font-semibold text-brand-blue"
              >
                {trade.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <div className="flex items-center gap-1 font-medium text-brand-ink">
          <Star className="h-4 w-4 fill-current text-amber-500" aria-hidden="true" />
          {ratingSummary && ratingSummary.hasReviews && ratingSummary.averageRating !== null ? (
            <>
              <span className="font-bold">{ratingSummary.averageRating.toFixed(1)}</span>
              <span className="text-brand-muted">({ratingSummary.totalReviews})</span>
            </>
          ) : (
            <span className="text-brand-muted">Sin reseñas</span>
          )}
        </div>

        <Link
          to={`/profesionales/${id}`}
          className="inline-flex items-center font-semibold text-brand-blue hover:text-brand-blue-dark"
        >
          Ver perfil
        </Link>
      </div>
    </article>
  );
}

export default FavoriteCard;
