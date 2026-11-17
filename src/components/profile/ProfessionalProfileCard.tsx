import { useState } from 'react';
import type { ReactNode } from 'react';
import { IdentityVerifiedBadge } from './IdentityVerifiedBadge';
import { useNavigate, useInRouterContext } from 'react-router-dom';
import { SpecialtiesList } from './SpecialtiesList';
import { CredentialsCard } from './CredentialsCard';
import { RatingSummaryCard } from './RatingSummaryCard';
import { ReviewsList } from './ReviewsList';
import { PortfolioGallery } from './PortfolioGallery';
import type { ProfessionalProfileOwnResponse } from '../../types/professional';
import { toMediaSrc } from '../../utils/mediaUrl';
import { ProBadge } from '../plans/ProBadge';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

export interface ProfessionalProfileCardProps {
  profile: ProfessionalProfileOwnResponse;
  onBack?: () => void;
  onEdit?: () => void;
  /** US 34: banner de verificación de identidad, entre los oficios y los datos de contacto. */
  identityBanner?: ReactNode;
}

function getInitials(fullName: string): string {
  return (
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'P'
  );
}

/**
 * Radio de cobertura del perfil propio en km. Con radio se muestra "X km";
 * sin radio configurado aún, "Sin configurar" salvo que exista un centro de
 * cobertura capturado (radio null = atiende a cualquier distancia).
 */
function displayCoverageRadius(
  profile: ProfessionalProfileOwnResponse,
): string {
  if (profile.coverageRadiusKm != null) {
    return `${profile.coverageRadiusKm} km`;
  }
  if (profile.coverageLatitude != null && profile.coverageLongitude != null) {
    return 'Sin límite';
  }
  return 'Sin configurar';
}

function EditButton({ onEdit }: { onEdit?: () => void }) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <EditButtonWithRouter onEdit={onEdit} />;
  }
  return <EditButtonWithoutRouter onEdit={onEdit} />;
}

function EditButtonWithRouter({ onEdit }: { onEdit?: () => void }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        if (onEdit) {
          onEdit();
        } else {
          navigate('/mi-perfil/editar');
        }
      }}
      className="inline-flex items-center justify-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-colors"
    >
      Editar perfil
    </button>
  );
}

function EditButtonWithoutRouter({ onEdit }: { onEdit?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => onEdit?.()}
      className="inline-flex items-center justify-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-colors"
    >
      Editar perfil
    </button>
  );
}

export function ProfessionalProfileCard({
  profile,
  onBack,
  onEdit,
  identityBanner,
}: ProfessionalProfileCardProps) {
  const [imgError, setImgError] = useState(false);

  const displayPhone =
    profile.phone && profile.phone.trim() ? profile.phone : 'Sin completar';
  const showImage = Boolean(profile.profileImageUrl && !imgError);
  const initials = getInitials(profile.fullName);

  return (
    <article className="space-y-6">
      {onBack && (
        <div className="border-b border-brand-line pb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:text-brand-blue-dark transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Volver a la vista anterior
          </button>
        </div>
      )}

      {/* Cabecera del Profesional */}
      <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            <ProfessionalPhoto badge={profile.badge} identityVerified={profile.identityVerified} size="lg">
              {showImage ? (
                <img loading="lazy"
                  src={toMediaSrc(profile.profileImageUrl!)}
                  alt={`Foto de perfil de ${profile.fullName}`}
                  onError={() => setImgError(true)}
                  className="h-24 w-24 rounded-full border-4 border-brand-blue-tint object-cover shadow-sm"
                />
              ) : (
                <div
                  data-testid="default-avatar"
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-blue font-heading text-2xl font-bold text-white shadow-sm ring-4 ring-brand-blue/20"
                  aria-label={`Avatar con iniciales de ${profile.fullName}`}
                >
                  {initials}
                </div>
              )}
            </ProfessionalPhoto>

            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
                  {profile.fullName}
                </h1>
                <ProBadge badge={profile.badge} />
                <span className="inline-flex items-center rounded-full bg-brand-blue-tint px-2.5 py-0.5 text-xs font-semibold text-brand-blue-dark">
                  Rol Profesional
                </span>
                <IdentityVerifiedBadge identityVerified={profile.identityVerified} />
                {profile.active ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark">
                    <span className="h-2 w-2 rounded-full bg-brand-green" aria-hidden="true" />
                    Disponible para recibir solicitudes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-ice px-3 py-1 text-xs font-semibold text-brand-ink">
                    <span className="h-2 w-2 rounded-full bg-brand-muted" aria-hidden="true" />
                    No disponible
                  </span>
                )}
              </div>

              {profile.trades.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {profile.trades.map((trade) => (
                    <span
                      key={trade.id}
                      className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-sm font-semibold text-brand-blue"
                    >
                      {trade.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex-shrink-0 pt-2 sm:pt-0">
            <EditButton onEdit={onEdit} />
          </div>
        </div>

        {identityBanner}

        {/* Datos de contacto, disponibilidad y cobertura */}
        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-lg border border-brand-line bg-brand-ice/70 p-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Teléfono
            </dt>
            <dd className="mt-1 text-sm font-medium text-brand-ink">{displayPhone}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Disponibilidad operativa
            </dt>
            <dd className="mt-1 text-sm font-medium text-brand-ink">
              {profile.active ? 'Disponible para recibir solicitudes' : 'No disponible'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Radio de cobertura
            </dt>
            <dd className="mt-1 text-sm font-medium text-brand-ink">
              {displayCoverageRadius(profile)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Grid de secciones detalladas */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SpecialtiesList specialties={profile.specialties} />
          <ReviewsList
            reviews={profile.recentReviews}
            ratingSummary={profile.ratingSummary}
          />
          <PortfolioGallery portfolio={profile.portfolio} />
        </div>

        <div className="space-y-6">
          <CredentialsCard credentials={profile.credentials} />
          <RatingSummaryCard ratingSummary={profile.ratingSummary} />
        </div>
      </div>
    </article>
  );
}
