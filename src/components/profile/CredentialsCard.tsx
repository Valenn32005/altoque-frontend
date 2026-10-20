import { BadgeCheck, FileCheck, ShieldCheck } from 'lucide-react';
import type { Credential, CredentialType } from '../../types/professional';

export interface CredentialsCardProps {
  credentials: readonly Credential[];
}

const credentialLabels: Record<CredentialType, string> = {
  OFFICIAL_LICENSE: 'Matrícula oficial',
  SWORN_STATEMENT: 'Declaración jurada',
  TECHNICAL_CERTIFICATION: 'Certificación técnica',
};

function VerifiedBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-green-tint px-2.5 py-1 text-xs font-semibold text-brand-green-dark">
      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

export function CredentialsCard({ credentials }: CredentialsCardProps) {
  const hasVerifiedOfficialLicense = credentials.some(
    (credential) => credential.type === 'OFFICIAL_LICENSE' && credential.isVerified,
  );

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-brand-ink">Credenciales y validación</h2>

      {credentials.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">Sin credenciales registradas.</p>
      ) : (
        <>
          {hasVerifiedOfficialLicense && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand-green-dark">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              Matrícula oficial verificada por AlToque
            </p>
          )}

          <ul className="mt-4 space-y-4">
            {credentials.map((credential) => {
              const isOfficial = credential.type === 'OFFICIAL_LICENSE';
              const Icon = isOfficial ? ShieldCheck : FileCheck;

              return (
                <li
                  key={credential.id}
                  className="rounded-mark border border-brand-line bg-brand-ice p-4"
                >
                  <div className="flex items-start gap-3">
                    <Icon
                      className={`mt-0.5 h-5 w-5 flex-none ${
                        credential.isVerified ? 'text-brand-green-dark' : 'text-brand-muted'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-brand-ink">{credential.title}</p>
                        {credential.isVerified && isOfficial && (
                          <VerifiedBadge label="Matrícula verificada" />
                        )}
                        {credential.isVerified && !isOfficial && <VerifiedBadge label="Verificada" />}
                      </div>

                      <p className="mt-1 text-sm text-brand-muted">
                        {credentialLabels[credential.type]}
                        {credential.issuer ? ` · ${credential.issuer}` : ''}
                      </p>

                      {credential.licenseNumber && (
                        <p className="mt-1 text-sm text-brand-muted">
                          N.º de matrícula: {credential.licenseNumber}
                        </p>
                      )}

                      {!credential.isVerified && (
                        <p className="mt-1 text-xs font-medium text-brand-muted">
                          Pendiente de verificación
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
