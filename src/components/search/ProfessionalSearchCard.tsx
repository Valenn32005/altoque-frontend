import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProfessionalSummaryItem } from '../../types/search';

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
    <div className="flex items-center gap-0.5 text-amber-400" aria-label={`Calificación ${rating} de 5`}>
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

  const tradesText =
    professional.trades && professional.trades.length > 0
      ? professional.trades.map((t) => t.name).join(', ')
      : 'Profesional';

  const visitCostText =
    professional.visitCost !== null && professional.visitCost !== undefined
      ? formatCurrency(professional.visitCost)
      : 'A convenir';

  const reviewsText =
    professional.reviewsCount > 0
      ? `(${professional.reviewsCount} ${professional.reviewsCount === 1 ? 'reseña' : 'reseñas'})`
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
      className="group relative flex flex-col justify-between rounded-card border border-brand-line bg-white p-5 shadow-sm transition-all hover:border-brand-blue hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 sm:flex-row sm:items-center sm:gap-6"
    >
      {/* Información principal */}
      <div className="flex items-start gap-4 sm:flex-1">
        {/* Avatar */}
        <div className="flex-shrink-0">
          {showImage ? (
            <img
              src={professional.profileImageUrl!}
              alt={`Foto de perfil de ${professional.fullName}`}
              onError={() => setImgError(true)}
              className="h-16 w-16 rounded-full object-cover ring-2 ring-brand-blue-tint"
            />
          ) : (
            <div
              data-testid="professional-initials"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-blue text-lg font-bold text-white shadow-sm ring-2 ring-brand-blue-tint font-heading"
              aria-label={`Iniciales de ${professional.fullName}`}
            >
              {initials}
            </div>
          )}
        </div>

        {/* Datos y badges */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-lg font-bold text-brand-ink group-hover:text-brand-blue transition-colors truncate">
              {professional.fullName}
            </h2>

            {/* Badge de Verificado */}
            {professional.isVerified && (
              <span
                data-testid="badge-verified"
                className="inline-flex items-center gap-1 rounded-full bg-brand-blue-tint px-2.5 py-0.5 text-xs font-semibold text-brand-blue"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                    clipRule="evenodd"
                  />
                </svg>
                Verificado
              </span>
            )}

            {/* Badge de Documentación / Matrícula */}
            {professional.hasDocument && (
              <span
                data-testid="badge-document"
                className="inline-flex items-center gap-1 rounded-full bg-brand-green-tint px-2.5 py-0.5 text-xs font-semibold text-brand-green"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Matrícula presentada
              </span>
            )}
          </div>

          {/* Oficios */}
          <p className="text-sm font-medium text-brand-muted truncate">{tradesText}</p>

          {/* Calificación y reseñas */}
          <div className="flex items-center gap-2 pt-0.5">
            <StarRating rating={professional.averageRating} />
            <span className="text-xs font-semibold text-brand-ink">
              {professional.averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-brand-muted">{reviewsText}</span>
          </div>
        </div>
      </div>

      {/* Costo de visita y acción */}
      <div className="mt-4 flex items-center justify-between border-t border-brand-line pt-3 sm:mt-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="text-xs text-brand-muted">Costo de visita</p>
          <p className="font-heading text-lg font-bold text-brand-ink">{visitCostText}</p>
        </div>

        <span className="inline-flex items-center text-sm font-semibold text-brand-blue group-hover:translate-x-0.5 transition-transform sm:mt-2">
          Ver perfil →
        </span>
      </div>
    </article>
  );
}
