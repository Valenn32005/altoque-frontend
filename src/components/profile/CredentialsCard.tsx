import { Eye, FileCheck, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/Button';
import type { Credential, CredentialType } from '../../types/professional';

export interface CredentialsCardProps {
  credentials: readonly Credential[];
  professionalPublicId?: string;
  onViewDocument?: (credentialId: string) => void;
}

const credentialLabels: Record<CredentialType, string> = {
  OFFICIAL_LICENSE: 'Matrícula oficial',
  SWORN_STATEMENT: 'Declaración jurada',
  TECHNICAL_CERTIFICATION: 'Certificación técnica',
};

export function CredentialsCard({
  credentials,
  onViewDocument,
}: CredentialsCardProps) {
  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-brand-ink">Credenciales declaradas</h2>

      {credentials.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">Sin credenciales registradas.</p>
      ) : (
        <>
          <ul className="mt-4 space-y-4">
            {credentials.map((credential) => {
              const isOfficial = credential.type === 'OFFICIAL_LICENSE';
              const Icon = isOfficial ? ShieldCheck : FileCheck;

              return (
                <li
                  key={credential.id}
                  className="rounded-mark border border-brand-line bg-brand-ice p-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <Icon className="mt-0.5 h-5 w-5 flex-none text-brand-muted" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-brand-ink">{credential.title}</p>

                        <p className="mt-1 text-sm text-brand-muted">
                          {credentialLabels[credential.type]}
                          {credential.issuer ? ` · ${credential.issuer}` : ''}
                        </p>

                        {credential.licenseNumber && (
                          <p className="mt-1 text-sm text-brand-muted">
                            N.º de matrícula: {credential.licenseNumber}
                          </p>
                        )}
                      </div>
                    </div>

                    {onViewDocument && (
                      <div className="flex-none sm:self-center">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onViewDocument(credential.id)}
                          aria-label={`Ver documento de ${credential.title}`}
                          className="inline-flex items-center gap-1 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver documento
                        </Button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-4 text-xs text-brand-muted">
            Las credenciales son declaradas por el propio profesional. AlToque permite cargar y
            almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o
            cruzamientos con organismos públicos externos. AlToque no las valida ni certifica su
            autenticidad.
          </p>
        </>
      )}
    </section>
  );
}
