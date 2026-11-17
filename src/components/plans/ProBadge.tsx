import { Crown } from 'lucide-react';

export interface ProBadgeProps {
  readonly badge: 'PRO' | 'MAX' | null | undefined;
  readonly className?: string;
}

/** Insignia "Profesional PRO"/"MAX"; no renderiza nada para el Plan Estándar. */
export function ProBadge({ badge, className = '' }: ProBadgeProps) {
  if (badge !== 'PRO' && badge !== 'MAX') return null;

  const label = badge === 'MAX' ? 'Profesional MAX' : 'Profesional PRO';
  return (
    <span
      data-testid="pro-badge"
      aria-label={label}
      className={`inline-flex items-center gap-1 rounded-full border border-brand-warning-line bg-brand-warning-tint px-2 py-1 text-xs font-bold text-brand-warning-ink ${className}`}
    >
      <Crown aria-hidden="true" className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
