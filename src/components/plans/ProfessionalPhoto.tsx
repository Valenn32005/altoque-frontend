import type { ReactNode } from 'react';
import { BadgeCheck, Crown } from 'lucide-react';

export interface ProfessionalPhotoProps {
  /** Insignia del plan vigente; null/undefined en el Plan Estándar. */
  readonly badge?: 'PRO' | 'MAX' | null;
  /** Solo se muestra cuando el backend confirma la identidad (`true`). */
  readonly identityVerified?: boolean | null;
  /** `sm` para fotos de hasta ~40 px; `md` para ~48 px; `lg` para fotos grandes. */
  readonly size?: 'sm' | 'md' | 'lg';
  readonly className?: string;
  /** La foto (imagen o iniciales) sobre la que se superponen las insignias. */
  readonly children: ReactNode;
}

const ICON_BOX: Record<NonNullable<ProfessionalPhotoProps['size']>, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

const ICON: Record<NonNullable<ProfessionalPhotoProps['size']>, string> = {
  sm: 'h-2.5 w-2.5',
  md: 'h-3 w-3',
  lg: 'h-4 w-4',
};

/**
 * Foto de un profesional con sus insignias superpuestas: la corona del plan PRO/MAX arriba a la
 * derecha (amarilla) y el tilde de identidad verificada abajo a la derecha (azul). Sin insignias
 * devuelve la foto tal cual, sin envoltorio.
 */
export function ProfessionalPhoto({
  badge,
  identityVerified,
  size = 'md',
  className = '',
  children,
}: ProfessionalPhotoProps) {
  const hasPlan = badge === 'PRO' || badge === 'MAX';
  const isVerified = identityVerified === true;
  if (!hasPlan && !isVerified) {
    return <>{children}</>;
  }

  return (
    <span className={`relative inline-flex flex-shrink-0 ${className}`}>
      {children}
      {hasPlan && (
        <span
          data-testid="photo-plan-badge"
          role="img"
          aria-label={badge === 'MAX' ? 'Profesional MAX' : 'Profesional PRO'}
          title={badge === 'MAX' ? 'Profesional MAX' : 'Profesional PRO'}
          className={`absolute -right-1 -top-1 flex items-center justify-center rounded-full border-2 border-white bg-brand-warning text-white shadow ${ICON_BOX[size]}`}
        >
          <Crown className={ICON[size]} aria-hidden="true" />
        </span>
      )}
      {isVerified && (
        <span
          data-testid="photo-verified-badge"
          role="img"
          aria-label="Identidad verificada"
          title="Identidad verificada"
          className={`absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border-2 border-white bg-brand-blue text-white shadow ${ICON_BOX[size]}`}
        >
          <BadgeCheck className={ICON[size]} aria-hidden="true" />
        </span>
      )}
    </span>
  );
}
