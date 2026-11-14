import React from 'react';
import { Eye, FileCheck, Pencil, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { Button } from '../../ui/Button';
import type { Credential, CredentialType } from '../../../types/professional';

export interface CredentialsEditListProps {
  credentials: readonly Credential[];
  onAddCredentialClick?: () => void;
  onEditCredentialClick?: (credential: Credential) => void;
  onDeleteCredentialClick?: (credential: Credential) => void;
  onUploadDocumentClick?: (credential: Credential) => void;
  onViewDocumentClick?: (credential: Credential) => void;
  disabled?: boolean;
}

const credentialLabels: Record<CredentialType, string> = {
  OFFICIAL_LICENSE: 'Matrícula oficial',
  TECHNICAL_CERTIFICATION: 'Certificación técnica',
};

export function CredentialsEditList({
  credentials,
  onAddCredentialClick,
  onEditCredentialClick,
  onDeleteCredentialClick,
  onUploadDocumentClick,
  onViewDocumentClick,
  disabled = false,
}: CredentialsEditListProps) {
  return (
    <section className="space-y-4 rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-brand-line pb-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-ink">
            Certificaciones y matrículas
          </h2>
          <p className="mt-0.5 text-xs text-brand-muted">
            Administrá las tarjetas de texto que se muestran en tu perfil público.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddCredentialClick}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto text-brand-blue hover:text-brand-blue-dark border-brand-blue/30 hover:bg-brand-blue-tint"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar
        </Button>
      </div>

      {credentials.length === 0 ? (
        <p className="text-sm text-brand-muted py-2">
          Sin certificaciones ni matrículas registradas.
        </p>
      ) : (
        <ul className="space-y-3">
          {credentials.map((cred) => {
            const isOfficial = cred.type === 'OFFICIAL_LICENSE';
            const Icon = isOfficial ? ShieldCheck : FileCheck;

            return (
              <li
                key={cred.id}
                className="flex flex-col gap-4 rounded-card border border-brand-line bg-brand-ice p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Icon
                    className="mt-0.5 h-5 w-5 flex-none text-brand-muted"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-brand-ink">{cred.title}</p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      {credentialLabels[cred.type]}
                      {cred.issuer ? ` · ${cred.issuer}` : ''}
                      {cred.year != null ? ` · ${cred.year}` : ''}
                    </p>
                    {cred.licenseNumber && (
                      <p className="mt-0.5 text-xs text-brand-muted">
                        N.º de matrícula: {cred.licenseNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onEditCredentialClick && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onEditCredentialClick(cred)}
                      disabled={disabled}
                      aria-label={`Editar ${cred.title}`}
                      className="inline-flex items-center gap-1 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </Button>
                  )}

                  {onDeleteCredentialClick && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onDeleteCredentialClick(cred)}
                      disabled={disabled}
                      aria-label={`Eliminar ${cred.title}`}
                      className="inline-flex items-center gap-1 text-xs text-brand-danger-ink border-brand-danger-line hover:bg-brand-danger-tint"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Eliminar
                    </Button>
                  )}

                  {onViewDocumentClick && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onViewDocumentClick(cred)}
                      disabled={disabled}
                      aria-label={`Ver documento de ${cred.title}`}
                      className="inline-flex items-center gap-1 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Ver documento
                    </Button>
                  )}

                  {onUploadDocumentClick && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onUploadDocumentClick(cred)}
                      disabled={disabled}
                      aria-label={`Subir o reemplazar documento para ${cred.title}`}
                      className="inline-flex items-center gap-1 text-xs text-brand-blue border-brand-blue/30 hover:bg-brand-blue-tint"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Subir o reemplazar documento
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Leyenda legal visible obligatoria */}
      <div className="rounded-lg border border-brand-line bg-brand-ice p-3 text-xs text-brand-muted">
        <p>
          AlToque permite cargar y almacenar documentación técnica, pero no verifica su
          autenticidad ni realiza consultas o cruzamientos con organismos públicos externos
        </p>
      </div>
    </section>
  );
}
