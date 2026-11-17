import { BadgeCheck, Clock, ShieldAlert } from 'lucide-react';
import type { IdentityVerificationStatus } from '../../types/identityVerification';

export interface IdentityVerificationStatusCardProps {
  readonly status: IdentityVerificationStatus;
  /** Se oculta cuando el resultado del intento ya explica el estado. */
  readonly showDescription?: boolean;
}

const STATUS_COPY = {
  NO_VERIFICADA: {
    label: 'No verificada',
    description:
      'Verificá tu identidad con tu DNI y una selfie para mostrar la distinción en tu perfil.',
    next: 'Generá un gesto, sacá las tres fotos y enviá.',
  },
  PENDIENTE_DE_REVISION: {
    label: 'Pendiente de revisión',
    description:
      'Tu solicitud quedó pendiente de revisión por un administrador. No necesitás enviar más fotos.',
    next: 'Te avisaremos cuando haya una resolución.',
  },
  VERIFICADA: {
    label: 'Verificada',
    description:
      'Tu identidad está verificada y se muestra en tu perfil público.',
    next: 'No necesitás hacer nada más.',
  },
} as const;

/** US 34: estado real de la verificación, intentos usados/disponibles y próximo paso. */
export function IdentityVerificationStatusCard({
  status,
  showDescription = true,
}: IdentityVerificationStatusCardProps) {
  const copy = STATUS_COPY[status.status];
  const Icon =
    status.status === 'VERIFICADA'
      ? BadgeCheck
      : status.status === 'PENDIENTE_DE_REVISION'
        ? Clock
        : ShieldAlert;
  const tone =
    status.status === 'VERIFICADA'
      ? 'bg-brand-green-tint text-brand-green-dark'
      : status.status === 'PENDIENTE_DE_REVISION'
        ? 'bg-brand-warning-tint text-brand-warning-ink'
        : 'bg-brand-blue-tint text-brand-blue-dark';

  return (
    <section
      aria-labelledby="identity-status-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2
          id="identity-status-title"
          className="font-heading text-lg font-bold text-brand-ink"
        >
          Estado de tu verificación
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${tone}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {copy.label}
        </span>
      </div>

      {showDescription && (
        <p className="mt-3 text-sm text-brand-muted">{copy.description}</p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-4 rounded-lg border border-brand-line bg-brand-ice/70 p-4">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Intentos usados
          </dt>
          <dd className="mt-1 text-sm font-medium text-brand-ink">
            {status.attemptsUsed}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Intentos disponibles
          </dt>
          <dd className="mt-1 text-sm font-medium text-brand-ink">
            {status.attemptsRemaining}
          </dd>
          {status.attemptsResetAt && status.attemptsUsed > 0 && (
            <p className="mt-0.5 text-xs text-brand-muted">
              Se reinician el{' '}
              {new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(
                new Date(status.attemptsResetAt),
              )}
              .
            </p>
          )}
        </div>
      </dl>

      <p className="mt-4 text-sm font-medium text-brand-ink">{copy.next}</p>
    </section>
  );
}
