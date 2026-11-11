import { useState } from 'react';
import { toMediaSrc } from '../../utils/mediaUrl';

export interface ClientProfileHeaderProps {
  fullName: string;
  phone?: string | null;
  avatarUrl: string | null;
  approximateZone: string | null;
  memberSince?: string;
}

/**
 * Obtiene las iniciales a partir del nombre completo (máximo 2 letras).
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Formatea una fecha ISO en formato legible en español (ej. "enero de 2026").
 */
export function formatMemberSince(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) return isoDate;
    const formatted = new Intl.DateTimeFormat('es-AR', {
      month: 'long',
      year: 'numeric',
    }).format(date);
    return `Miembro desde ${formatted}`;
  } catch {
    return 'Miembro de la plataforma';
  }
}

export function ClientProfileHeader({
  fullName,
  phone,
  avatarUrl,
  approximateZone,
  memberSince,
}: ClientProfileHeaderProps) {
  const [imgError, setImgError] = useState(false);

  const initials = getInitials(fullName);
  const showImage = Boolean(avatarUrl && !imgError);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative flex-shrink-0">
        {showImage ? (
          <img
            src={toMediaSrc(avatarUrl!)}
            alt={`Foto de perfil de ${fullName}`}
            onError={() => setImgError(true)}
            className="h-20 w-20 rounded-full object-cover ring-4 ring-brand-green/30 sm:h-24 sm:w-24 shadow-sm"
          />
        ) : (
          <div
            data-testid="default-avatar"
            className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-green-dark text-xl font-bold text-white shadow-sm ring-4 ring-brand-green/30 sm:h-24 sm:w-24 sm:text-2xl"
            aria-label={`Avatar con iniciales de ${fullName}`}
          >
            {initials}
          </div>
        )}
      </div>

      <div className="flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
            {fullName}
          </h1>
          <span className="inline-flex items-center rounded-full bg-brand-green-tint px-2.5 py-0.5 text-xs font-semibold text-brand-green-dark">
            Rol Cliente
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-muted">
          <div className="flex items-center gap-1.5">
            <svg
              className="h-4 w-4 text-brand-green"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="font-medium text-brand-ink">
              {approximateZone || 'Zona no especificada'}
            </span>
          </div>

          {phone && (
            <div className="flex items-center gap-1.5">
              <svg
                className="h-4 w-4 text-brand-green"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
              <span className="font-medium text-brand-ink">{phone}</span>
            </div>
          )}

          {memberSince && (
            <div className="flex items-center gap-1.5 text-brand-muted">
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
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span>{formatMemberSince(memberSince)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
