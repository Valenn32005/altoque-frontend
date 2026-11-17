import { ArrowLeft, Star } from 'lucide-react';
import type { RatingSummary, Trade } from '../../types/professional';
import { toMediaSrc } from '../../utils/mediaUrl';
import { FavoriteButton } from './FavoriteButton';
import { ReportUserButton } from '../reports/ReportUserButton';
import { IdentityVerifiedBadge } from './IdentityVerifiedBadge';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

export interface ProfileHeaderProps {
  professionalId?: string;
  fullName: string;
  profileImageUrl: string | null;
  description?: string | null;
  trades: readonly Trade[];
  ratingSummary: RatingSummary;
  visitCost?: number | null;
  /** US 34: distinción pública de identidad verificada. */
  identityVerified?: boolean | null;
  /** US 30: insignia del plan vigente. */
  badge?: 'PRO' | 'MAX' | null;
  onContactClick?: () => void;
  onBackClick?: () => void;
}

function getInitials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function ProfileHeader({
  professionalId,
  fullName,
  profileImageUrl,
  description,
  trades,
  ratingSummary,
  visitCost,
  identityVerified,
  badge,
  onContactClick,
  onBackClick,
}: ProfileHeaderProps) {
  const initials = getInitials(fullName) || 'P';
  const { averageRating, totalReviews, hasReviews } = ratingSummary;

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <ProfessionalPhoto badge={badge} identityVerified={identityVerified} size="lg" className="flex-none self-start">
          {profileImageUrl ? (
            <img
              src={toMediaSrc(profileImageUrl)}
              alt={`Foto de perfil de ${fullName}`}
              className="h-24 w-24 rounded-full border-4 border-brand-blue-tint object-cover"
            />
          ) : (
            <div
              aria-label={`Avatar de ${fullName}`}
              className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-blue font-heading text-2xl font-bold text-white"
            >
              {initials}
            </div>
          )}
        </ProfessionalPhoto>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-2xl font-bold text-brand-ink sm:text-3xl">
                  {fullName}
                </h1>
                <IdentityVerifiedBadge identityVerified={identityVerified} />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {trades.map((trade) => (
                  <span
                    key={trade.id}
                    className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-sm font-semibold text-brand-blue"
                  >
                    {trade.name}
                  </span>
                ))}
              </div>

              {description?.trim() && (
                <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-brand-muted">
                  {description.trim()}
                </p>
              )}
            </div>

            {visitCost != null && (
              <p className="text-sm font-semibold text-brand-ink">
                Costo de visita: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(visitCost)}
              </p>
            )}

            <div className="flex items-center gap-2">
              {professionalId && (
                <>
                  <FavoriteButton
                    professionalId={professionalId}
                    professionalName={fullName}
                  />
                  <ReportUserButton
                    target={{ type: 'professional', professionalId }}
                    targetFullName={fullName}
                  />
                </>
              )}

              {onBackClick && (
                <button
                  type="button"
                  onClick={onBackClick}
                  aria-label="Volver"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-line text-brand-muted transition-colors hover:bg-brand-ice hover:text-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              )}

              {onContactClick && (
                <button
                  type="button"
                  onClick={onContactClick}
                  className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
                >
                  Contactar
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 text-sm">
            <Star className="h-5 w-5 fill-current text-brand-green-dark" aria-hidden="true" />
            {hasReviews && averageRating !== null ? (
              <span className="font-semibold text-brand-ink">
                {averageRating.toFixed(1)}
                <span className="ml-1 font-normal text-brand-muted">
                  · {totalReviews} {totalReviews === 1 ? 'reseña' : 'reseñas'}
                </span>
              </span>
            ) : (
              <span className="text-brand-muted">Sin calificaciones registradas</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
