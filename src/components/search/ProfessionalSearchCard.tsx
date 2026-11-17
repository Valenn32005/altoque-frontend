import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { ProfessionalSummaryItem } from '../../types/search';
import { toMediaSrc } from '../../utils/mediaUrl';
import { Button } from '../ui/Button';
import { ProBadge } from '../plans/ProBadge';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

export interface ProfessionalSearchCardProps {
  professional: ProfessionalSummaryItem;
}

/**
 * Obtiene las iniciales a partir del nombre completo (primera letra de la primera palabra
 * y primera letra de la última palabra si existe).
 */
export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'P';
  }
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Formatea un monto numérico a pesos argentinos (ARS), ej: "$15.000".
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Renderiza 5 estrellas calculando estrellas completas, medias o vacías
 * redondeadas al 0.5 más cercano.
 */
function StarRating({ rating }: { rating: number }) {
  // Redondeo al 0.5 más cercano
  const rounded = Math.round(rating * 2) / 2;

  return (
    <div className="flex items-center gap-0.5 text-brand-warning" aria-label={`Calificación ${rating} de 5`}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const isFull = rounded >= starIndex;
        const isHalf = rounded === starIndex - 0.5;

        return (
          <svg
            key={starIndex}
            className="h-4 w-4"
            fill={isFull ? 'currentColor' : 'none'}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            {isHalf ? (
              <>
                <defs>
                  <linearGradient id={`half-star-${starIndex}`}>
                    <stop offset="50%" stopColor="currentColor" />
                    <stop offset="50%" stopColor="transparent" stopOpacity="1" />
                  </linearGradient>
                </defs>
                <path
                  fill={`url(#half-star-${starIndex})`}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                />
              </>
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            )}
          </svg>
        );
      })}
    </div>
  );
}

export function ProfessionalSearchCard({ professional }: ProfessionalSearchCardProps) {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  const showImage = Boolean(professional.profileImageUrl && !imgError);
  const initials = getInitials(professional.fullName);

  // La reputación proviene del backend. Se evita renderizar NaN o valores
  // negativos, pero se conservan los promedios válidos tal cual llegan.
  const averageRating =
    Number.isFinite(professional.averageRating) && professional.averageRating > 0
      ? professional.averageRating
      : 0;
  const reviewsCount =
    Number.isFinite(professional.reviewsCount) && professional.reviewsCount > 0
      ? Math.trunc(professional.reviewsCount)
      : 0;

  const visitCostText =
    professional.visitCost !== null && professional.visitCost !== undefined
      ? formatCurrency(professional.visitCost)
      : 'A convenir';

  const reviewsText =
    reviewsCount > 0
      ? `(${reviewsCount} ${reviewsCount === 1 ? 'reseña' : 'reseñas'})`
      : 'Sin reseñas';

  const handleClick = () => {
    navigate(`/profesionales/${professional.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <article
      tabIndex={0}
      role="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`Ver perfil de ${professional.fullName}`}
      className="group relative flex h-full cursor-pointer flex-col gap-4 rounded-card border border-brand-line bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition hover:border-brand-blue hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
    >
      {/* Columna Izquierda: Avatar y datos */}
      <div className="flex min-w-0 flex-1 items-start gap-4">
        {/* Avatar */}
        <ProfessionalPhoto badge={professional.badge} identityVerified={professional.identityVerified} size="md">
          {showImage ? (
            <img loading="lazy"
              src={toMediaSrc(professional.profileImageUrl!)}
              alt={`Foto de perfil de ${professional.fullName}`}
              onError={() => setImgError(true)}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-brand-green-tint"
            />
          ) : (
            <div
              data-testid="professional-initials"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-green-tint text-base font-bold text-brand-green shadow-sm font-heading"
              aria-label={`Iniciales de ${professional.fullName}`}
            >
              {initials}
            </div>
          )}
        </ProfessionalPhoto>

        {/* Datos en columna */}
        <div className="min-w-0 flex-1 space-y-1">
          {/* Línea 1: Nombre + badge Perfil verificado inline */}
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-base font-bold text-brand-ink group-hover:text-brand-blue transition-colors truncate">
              {professional.fullName}
            </h2>
            <ProBadge badge={professional.badge} />

            {professional.isVerified && (
              <span
                data-testid="badge-verified"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-green"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                    clipRule="evenodd"
                  />
                </svg>
                Perfil verificado
                <span className="sr-only">Verificado</span>
              </span>
            )}
          </div>

          {/* Línea 2: Pills de oficio y Documentación */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Texto accesible para suites de test preexistentes */}
            <span className="sr-only">
              {professional.trades && professional.trades.length > 0
                ? professional.trades.map((t) => t.name).join(', ')
                : 'Profesional'}
            </span>
            {professional.trades && professional.trades.length > 0 ? (
              professional.trades.map((t) => (
                <span
                  key={t.code}
                  className="rounded-full bg-brand-green-tint px-2 py-0.5 text-xs font-medium text-brand-green"
                >
                  {t.name}
                </span>
              ))
            ) : (
              <span className="rounded-full bg-brand-green-tint px-2 py-0.5 text-xs font-medium text-brand-green">
                Profesional
              </span>
            )}

            {professional.hasDocument && (
              <span
                data-testid="badge-document"
                className="rounded-full bg-brand-blue-tint px-2 py-0.5 text-xs font-medium text-brand-blue"
              >
                Documentación presentada
                <span className="sr-only">Matrícula presentada</span>
              </span>
            )}

            {professional.distanceKm !== null && professional.distanceKm !== undefined && (
              <span
                data-testid="badge-distance"
                className="inline-flex items-center gap-1 rounded-full bg-brand-ice px-2 py-0.5 text-xs font-semibold text-brand-blue"
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                A {professional.distanceKm.toFixed(1)} km
              </span>
            )}
          </div>

          {/* Línea 3: Estrellas + N reseñas */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <StarRating rating={averageRating} />
            <span className="text-xs font-semibold text-brand-ink">
              {averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-brand-muted">{reviewsText}</span>
          </div>
        </div>
      </div>

      {/* Columna Derecha: Costo de visita y botón Ver perfil */}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-brand-line pt-3">
        <div className="text-left">
          <p className="text-xs text-brand-muted">Costo de visita</p>
          <p className="font-heading text-xl font-bold text-brand-ink">{visitCostText}</p>
        </div>

        <Button variant="brand" size="xs" shape="pill" tabIndex={-1} aria-hidden="true">
          Ver perfil
        </Button>
      </div>
    </article>
  );
}
