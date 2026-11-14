import { FileCheck, ShieldCheck } from 'lucide-react';
import type { Credential, CredentialType } from '../../types/professional';

export interface CredentialsCardProps {
  credentials: readonly Credential[];
}

const credentialLabels: Record<CredentialType, string> = {
  OFFICIAL_LICENSE: 'Matrícula oficial',
  TECHNICAL_CERTIFICATION: 'Certificación técnica',
};

export function CredentialsCard({ credentials }: CredentialsCardProps) {
  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-ink">
          Certificaciones y matrículas
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-brand-muted">
          Información y documentos provistos directamente por el profesional. AlToque no verifica
          ni valida la autenticidad de estas acreditaciones.
        </p>
      </div>

      {credentials.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">
          Sin certificaciones ni matrículas registradas.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {credentials.map((credential) => {
            const isOfficial = credential.type === 'OFFICIAL_LICENSE';
            const Icon = isOfficial ? ShieldCheck : FileCheck;

            return (
              <li
                key={credential.id}
                className="rounded-card border border-brand-line bg-brand-ice p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Icon
                    className="mt-0.5 h-5 w-5 flex-none text-brand-muted"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-brand-ink">{credential.title}</p>

                    <p className="mt-1 text-sm text-brand-muted">
                      {credentialLabels[credential.type]}
                    </p>

                    {credential.issuer && (
                      <p className="mt-1 text-sm text-brand-muted">
                        Entidad emisora: {credential.issuer}
                      </p>
                    )}

                    {credential.licenseNumber && (
                      <p className="mt-1 text-sm text-brand-muted">
                        N.º de matrícula: {credential.licenseNumber}
                      </p>
                    )}

                    {credential.year != null && (
                      <p className="mt-1 text-sm text-brand-muted">Año: {credential.year}</p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
