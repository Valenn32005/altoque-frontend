import { BadgeCheck } from 'lucide-react';

export interface IdentityVerifiedBadgeProps {
  /** Solo se renderiza cuando el backend confirma la verificación (`true`). */
  readonly identityVerified?: boolean | null;
  readonly className?: string;
}

/** US 34: distinción pública de identidad verificada. Nunca muestra imágenes del proceso. */
export function IdentityVerifiedBadge({
  identityVerified,
  className = '',
}: IdentityVerifiedBadgeProps) {
  if (identityVerified !== true) {
    return null;
  }

  return (
    <span
      aria-label="Cuenta con identidad verificada"
      className={`inline-flex items-center gap-1.5 rounded-full bg-brand-blue-tint px-3 py-1 text-xs font-semibold text-brand-blue-dark ${className}`}
    >
      <BadgeCheck className="h-4 w-4" aria-hidden="true" />
      Identidad verificada
    </span>
  );
}
