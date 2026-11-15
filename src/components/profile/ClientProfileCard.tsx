import { useState } from 'react';
import { useNavigate, useInRouterContext } from 'react-router-dom';
import {
  ClientProfileHeader,
  formatMemberSince,
  getInitials,
} from './ClientProfileHeader';
import { ClientRatingSummary } from './ClientRatingSummary';
import { ClientActivityMetrics } from './ClientActivityMetrics';
import { ClientReviewsList } from './ClientReviewsList';
import type { ClientProfile } from '../../types/clientProfile';
import { toMediaSrc } from '../../utils/mediaUrl';
import { ReportUserButton } from '../reports/ReportUserButton';

export interface ClientProfileCardProps {
  profile: ClientProfile;
  isOwnProfile?: boolean;
  onBack?: () => void;
  onEdit?: () => void;
  viewerRole?: string | null;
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
      className="inline-flex items-center justify-center rounded-lg bg-brand-green-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2 transition-colors"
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
      className="inline-flex items-center justify-center rounded-lg bg-brand-green-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2 transition-colors"
    >
      Editar perfil
    </button>
  );
}

export function ClientProfileCard({
  profile,
  onBack,
  onEdit,
  isOwnProfile,
  viewerRole,
}: ClientProfileCardProps) {
  const [imgError, setImgError] = useState(false);
  const isOwn = isOwnProfile ?? !onBack;

  const displayZone =
    profile.approximateZone && profile.approximateZone.trim()
      ? profile.approximateZone
      : 'Sin completar';
  const displayPhone =
    profile.phone && profile.phone.trim() ? profile.phone : 'Sin completar';

  const showImage = Boolean(profile.avatarUrl && !imgError);
  const initials = getInitials(profile.fullName);

  return (
    <article className="space-y-6 rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8">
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

      {/* Cabecera del Cliente */}
      {isOwn ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="relative flex-shrink-0">
              {showImage ? (
                <img loading="lazy"
                  src={toMediaSrc(profile.avatarUrl!)}
                  alt={`Foto de perfil de ${profile.fullName}`}
                  onError={() => setImgError(true)}
                  className="h-20 w-20 rounded-full object-cover ring-4 ring-brand-green/30 sm:h-24 sm:w-24 shadow-sm"
                />
              ) : (
                <div
                  data-testid="default-avatar"
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-green-dark text-xl font-bold text-white shadow-sm ring-4 ring-brand-green/30 sm:h-24 sm:w-24 sm:text-2xl"
                  aria-label={`Avatar con iniciales de ${profile.fullName}`}
                >
                  {initials}
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
                  {profile.fullName}
                </h1>
                <span className="inline-flex items-center rounded-full bg-brand-green-tint px-2.5 py-0.5 text-xs font-semibold text-brand-green-dark">
                  Tu perfil de cliente
                </span>
                <span className="inline-flex items-center rounded-full bg-brand-green-tint px-2.5 py-0.5 text-xs font-semibold text-brand-green-dark">
                  Rol Cliente
                </span>
              </div>

              {profile.memberSince && (
                <p className="text-sm text-brand-muted">
                  {formatMemberSince(profile.memberSince)}
                </p>
              )}
            </div>
          </div>

          <div className="flex-shrink-0 pt-2 sm:pt-0">
            <EditButton onEdit={onEdit} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <ClientProfileHeader
            fullName={profile.fullName}
            avatarUrl={profile.avatarUrl}
            approximateZone={profile.approximateZone}
            memberSince={profile.memberSince}
          />
          <div className="flex-shrink-0 pt-2 sm:pt-0">
            <ReportUserButton
              target={{ type: 'client', clientId: profile.clientId }}
              targetFullName={profile.fullName}
            />
          </div>
        </div>
      )}

      {/* Datos personales del cliente (Teléfono y Ubicación) en su propio perfil */}
      {isOwn && (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-lg border border-brand-line bg-brand-ice/70 p-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Teléfono
            </dt>
            <dd className="mt-1 text-sm font-medium text-brand-ink">{displayPhone}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Ubicación
            </dt>
            <dd className="mt-1 text-sm font-medium text-brand-ink">{displayZone}</dd>
          </div>
        </dl>
      )}

      {/* Resumen de Calificación y Estrellas */}
      <ClientRatingSummary
        averageRating={profile.averageRating}
        totalReviewsCount={profile.totalReviewsCount}
        ratingDistribution={profile.ratingDistribution}
      />

      {/* Métricas de Historial y Actividad */}
      <ClientActivityMetrics
        totalRequestsCount={profile.totalRequestsCount}
        completedHiringsCount={profile.completedHiringsCount}
      />

      {/* Listado de Reseñas */}
      <ClientReviewsList
        reviews={profile.reviews}
        totalReviewsCount={profile.totalReviewsCount}
        isOwnProfile={isOwnProfile}
      />

      {/* Nota informativa exclusiva para vista de Profesionales */}
      {!isOwn && viewerRole !== 'ADMIN' && (
        <div className="rounded-lg border border-brand-blue/20 bg-brand-blue-tint/60 p-4 text-xs text-brand-blue-dark">
          <p className="font-semibold">Información para Profesionales</p>
          <p className="mt-0.5 text-brand-blue">
            Revisá el historial y la reputación antes de enviar tu cotización. Al cotizar, tu
            propuesta competirá de forma transparente dentro de la solicitud del cliente.
          </p>
        </div>
      )}
    </article>
  );
}
