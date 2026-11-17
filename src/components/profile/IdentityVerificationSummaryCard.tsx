import { Link } from 'react-router-dom';
import { Clock, ShieldAlert } from 'lucide-react';
import { IDENTITY_VERIFICATION_PATH } from '../../constants/routes';
import { useIdentityVerification } from '../../hooks/useIdentityVerification';

/**
 * US 34: banner compacto dentro de la cabecera de "Mi perfil".
 * No verificada → invitación con CTA; pendiente → aviso sin botón;
 * verificada → nada (solo queda el badge junto al nombre).
 */
export function IdentityVerificationSummaryCard() {
  const { status, isLoading } = useIdentityVerification({ autoIssueChallenge: false });

  if (isLoading || status === null || status.status === 'VERIFICADA') {
    return null;
  }

  if (status.status === 'PENDIENTE_DE_REVISION') {
    return (
      <section
        aria-labelledby="identity-banner-title"
        className="mt-6 flex items-start gap-3 rounded-lg border border-brand-warning-line bg-brand-warning-tint p-4"
      >
        <Clock className="mt-0.5 h-5 w-5 flex-none text-brand-warning-ink" aria-hidden="true" />
        <div>
          <h2 id="identity-banner-title" className="text-sm font-bold text-brand-warning-ink">
            Tu identidad está en revisión
          </h2>
          <p className="mt-0.5 text-sm text-brand-ink">
            Tu solicitud está pendiente de revisión por un administrador. No necesitás enviar más
            fotos.
          </p>
        </div>
      </section>
    );
  }

  const remaining = status.attemptsRemaining;
  const attempts =
    remaining === 1 ? 'Te queda 1 intento.' : `Tenés ${remaining} intentos disponibles.`;

  return (
    <section
      aria-labelledby="identity-banner-title"
      className="mt-6 flex flex-col gap-3 rounded-lg border border-brand-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 flex-none text-brand-blue" aria-hidden="true" />
        <div>
          <h2 id="identity-banner-title" className="text-sm font-bold text-brand-ink">
            ¿Todavía no verificaste tu identidad?
          </h2>
          <p className="mt-0.5 text-sm text-brand-muted">
            Verificá tu cuenta para generar mayor confianza y tener más chances de conseguir
            trabajos. {attempts}
          </p>
        </div>
      </div>
      <Link
        to={IDENTITY_VERIFICATION_PATH}
        className="inline-flex min-h-[44px] flex-none items-center justify-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-blue-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
      >
        Verificar identidad
      </Link>
    </section>
  );
}
