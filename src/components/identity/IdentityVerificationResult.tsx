import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, Clock } from 'lucide-react';
import type { IdentityVerificationAttemptResult } from '../../types/identityVerification';

export interface IdentityVerificationResultProps {
  readonly result: IdentityVerificationAttemptResult;
}

/** US 34: resultado del intento. El foco se mueve al mensaje al cambiar el estado. */
export function IdentityVerificationResult({
  result,
}: IdentityVerificationResultProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [result.attemptId, result.result]);

  if (result.result === 'VERIFIED') {
    return (
      <section
        role="status"
        className="rounded-card border border-brand-line bg-brand-green-tint p-6 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <BadgeCheck
            className="h-6 w-6 flex-none text-brand-green-dark"
            aria-hidden="true"
          />
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-lg font-bold text-brand-green-dark focus:outline-none"
            >
              ¡Identidad verificada!
            </h2>
            <p className="mt-1 text-sm text-brand-ink">
              Tu cuenta quedó Verificada y ya se muestra la distinción en tu
              perfil.
            </p>
            <Link
              to="/mi-perfil"
              className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-blue-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
            >
              Ir a mi perfil
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (result.result === 'PENDING_REVIEW') {
    return (
      <section
        role="status"
        className="rounded-card border border-brand-warning-line bg-brand-warning-tint p-6 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <Clock
            className="h-6 w-6 flex-none text-brand-warning-ink"
            aria-hidden="true"
          />
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-lg font-bold text-brand-warning-ink focus:outline-none"
            >
              Pendiente de revisión
            </h2>
            <p className="mt-1 text-sm text-brand-ink">
              Tu solicitud quedó pendiente de revisión por un administrador. No
              necesitás enviar más fotos.
            </p>
            {result.failureReasons.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-brand-ink">
                {result.failureReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm text-brand-muted">
              Intentos registrados: {result.attemptsUsed}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      role="alert"
      className="rounded-card border border-brand-danger-line bg-brand-danger-tint p-6 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="h-6 w-6 flex-none text-brand-danger-ink"
          aria-hidden="true"
        />
        <div>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-lg font-bold text-brand-danger-ink focus:outline-none"
          >
            No pudimos verificar tu identidad
          </h2>
          <p className="mt-1 text-sm text-brand-ink">{result.message}</p>
          {result.failureReasons.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-brand-ink">
              {result.failureReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm font-semibold text-brand-ink">
            {result.attemptsRemaining === 1
              ? 'Te queda 1 intento'
              : `Te quedan ${result.attemptsRemaining} intentos`}
          </p>
        </div>
      </div>
    </section>
  );
}
