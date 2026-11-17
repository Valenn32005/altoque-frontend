import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import type { FavoriteProfessionalItem } from '../../types/favorites';
import { toMediaSrc } from '../../utils/mediaUrl';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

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
    <article className="flex h-full flex-col gap-4 rounded-card border border-brand-line bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition hover:shadow-md">
      {/* Arriba: avatar, nombre y oficios */}
      <div className="flex min-w-0 items-start gap-3">
        <ProfessionalPhoto badge={professional.badge} identityVerified={professional.identityVerified} size="md">
        {profileImageUrl ? (
          <img
            loading="lazy"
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
        </ProfessionalPhoto>

        <div className="min-w-0 flex-1">
          <Link
            to={`/profesionales/${id}`}
            className="block truncate font-heading text-[15px] font-bold text-brand-ink transition hover:text-brand-green"
          >
            {fullName}
          </Link>

          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {trades && trades.length > 0 ? (
              trades.map((trade) => (
                <span
                  key={trade.code ?? trade.name}
                  className="rounded-full bg-brand-green-tint px-2 py-0.5 text-xs font-medium text-brand-green"
                >
                  {trade.name}
                </span>
              ))
            ) : (
              <span className="rounded-full bg-brand-green-tint px-2 py-0.5 text-xs font-medium text-brand-green">
                Profesional
              </span>
            )}
          </div>

          {zoneCoverage && <p className="mt-1.5 truncate text-xs text-brand-muted">{zoneCoverage}</p>}
        </div>
      </div>

      {/* Calificación */}
      {hasRating && formattedRating && (
        <div
          role="img"
          aria-label={`Calificación ${formattedRating} de 5`}
          className="flex items-center gap-2"
        >
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                size={14}
                className={index < filledStars ? 'fill-current text-brand-green' : 'text-brand-line'}
              />
            ))}
          </span>
          <span className="text-[13px] font-medium text-brand-muted">{formattedRating}</span>
        </div>
      )}

      {/* Abajo: acciones */}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link
          to={`/profesionales/${id}`}
          className="inline-flex items-center justify-center rounded-full border border-brand-green px-4 py-1.5 text-xs font-semibold text-brand-green transition hover:bg-brand-green-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-1"
        >
          Ver perfil
        </Link>

        <Link
          to={`/solicitudes/nueva?profesional=${encodeURIComponent(id)}`}
          className="inline-flex items-center justify-center rounded-full bg-brand-green px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-green-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-1"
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
          className="ml-auto inline-flex h-8 w-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 items-center justify-center rounded-full text-brand-red transition hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRemoving ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-red border-t-transparent" />
          ) : (
            <Heart size={16} strokeWidth={1.8} className="fill-current" aria-hidden="true" />
          )}
          <span className="sr-only">Quitar de favoritos</span>
        </button>
      </div>
    </article>
  );
}

export default FavoriteCard;
