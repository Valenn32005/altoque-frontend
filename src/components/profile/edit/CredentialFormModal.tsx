import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Alert } from '../../ui/Alert';
import {
  CREDENTIAL_ISSUER_MAX_LENGTH,
  CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH,
  CREDENTIAL_TITLE_MAX_LENGTH,
  CREDENTIAL_YEAR_MAX,
  CREDENTIAL_YEAR_MIN,
  VALID_CREDENTIAL_TYPES,
  validateCredentialIssuer,
  validateCredentialLicenseNumber,
  validateCredentialTitle,
  validateCredentialType,
  validateCredentialYear,
} from '../../../utils/profileValidation';
import type {
  CreateCredentialRequest,
  Credential,
  CredentialResponseDTO,
  CredentialType,
} from '../../../types/professional';

export interface CredentialFormModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  /** Credencial a editar. Si se omite, el modal funciona en modo creación. */
  credential?: Credential | null;
  onClose: () => void;
  onSubmit: (data: CreateCredentialRequest) => Promise<boolean | CredentialResponseDTO | null>;
}

const credentialTypeLabels: Record<CredentialType, string> = {
  OFFICIAL_LICENSE: 'Matrícula oficial',
  TECHNICAL_CERTIFICATION: 'Certificación técnica',
};

interface FieldErrors {
  type?: string;
  title?: string;
  issuer?: string;
  licenseNumber?: string;
  year?: string;
}

export function CredentialFormModal({
  isOpen,
  isSubmitting = false,
  credential = null,
  onClose,
  onSubmit,
}: CredentialFormModalProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const isEditing = credential !== null;

  const [type, setType] = useState<CredentialType>('OFFICIAL_LICENSE');
  const [title, setTitle] = useState('');
  const [issuer, setIssuer] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [year, setYear] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setType(credential?.type ?? 'OFFICIAL_LICENSE');
    setTitle(credential?.title ?? '');
    setIssuer(credential?.issuer ?? '');
    setLicenseNumber(credential?.licenseNumber ?? '');
    setYear(credential?.year != null ? String(credential.year) : '');
    setFieldErrors({});
    setGeneralError(null);

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('credential-title-input')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const prev = previouslyFocusedRef.current;
      if (prev?.isConnected) {
        prev.focus();
      }
    };
  }, [isOpen, credential]);

  const resetForm = () => {
    setType('OFFICIAL_LICENSE');
    setTitle('');
    setIssuer('');
    setLicenseNumber('');
    setYear('');
    setFieldErrors({});
    setGeneralError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setGeneralError(null);

    const typeValidation = validateCredentialType(type);
    if (!typeValidation.valid) {
      const msg = typeValidation.message ?? 'Seleccioná un tipo de credencial válido.';
      setFieldErrors({ type: msg });
      setGeneralError(msg);
      return;
    }

    const titleValidation = validateCredentialTitle(title);
    if (!titleValidation.valid) {
      const msg = titleValidation.message ?? 'El título no puede quedar vacío.';
      setFieldErrors({ title: msg });
      setGeneralError(msg);
      return;
    }

    const issuerValidation = validateCredentialIssuer(issuer);
    if (!issuerValidation.valid) {
      const msg = issuerValidation.message;
      setFieldErrors({ issuer: msg });
      setGeneralError(msg ?? null);
      return;
    }

    const licenseValidation = validateCredentialLicenseNumber(licenseNumber);
    if (!licenseValidation.valid) {
      const msg = licenseValidation.message;
      setFieldErrors({ licenseNumber: msg });
      setGeneralError(msg ?? null);
      return;
    }

    const yearValidation = validateCredentialYear(year);
    if (!yearValidation.valid) {
      const msg = yearValidation.message;
      setFieldErrors({ year: msg });
      setGeneralError(msg ?? null);
      return;
    }

    setFieldErrors({});

    const payload: CreateCredentialRequest = {
      type,
      title: title.trim(),
      issuer: issuer.trim() || undefined,
      licenseNumber: licenseNumber.trim() || undefined,
      year: year.trim() ? Number(year) : undefined,
    };

    const res = await onSubmit(payload);
    if (res) {
      resetForm();
      onClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="credential-form-title"
        className="w-full max-w-lg rounded-card bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <div className="border-b border-gray-100 pb-3">
          <h2
            id="credential-form-title"
            className="font-heading text-xl font-bold text-brand-ink"
          >
            {isEditing ? 'Editar certificación o matrícula' : 'Agregar certificación o matrícula'}
          </h2>
          <p className="mt-1 text-xs text-brand-muted">
            Los campos con <span className="text-red-600 font-semibold">*</span> son obligatorios.
          </p>
        </div>

        {generalError && (
          <div className="mt-4">
            <Alert variant="error" title="Error">
              {generalError}
            </Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {/* Tipo de acreditación */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="credential-type-select"
              className="text-sm font-medium text-gray-700"
            >
              Tipo de acreditación
              <span className="ml-0.5 text-red-600" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id="credential-type-select"
              value={type}
              onChange={(e) => setType(e.target.value as CredentialType)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              {VALID_CREDENTIAL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {credentialTypeLabels[t]}
                </option>
              ))}
            </select>
            {fieldErrors.type && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {fieldErrors.type}
              </p>
            )}
          </div>

          {/* Título de la acreditación (obligatorio) */}
          <Input
            id="credential-title-input"
            label="Título de la certificación o matrícula"
            required
            maxLength={CREDENTIAL_TITLE_MAX_LENGTH}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (fieldErrors.title) {
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }
              setGeneralError(null);
            }}
            placeholder="Ej. Gasista Matriculado de Primera Categoría"
            error={fieldErrors.title}
          />

          {/* Emisor (opcional) */}
          <Input
            id="credential-issuer-input"
            label="Entidad emisora"
            maxLength={CREDENTIAL_ISSUER_MAX_LENGTH}
            value={issuer}
            onChange={(e) => {
              setIssuer(e.target.value);
              if (fieldErrors.issuer) {
                setFieldErrors((prev) => ({ ...prev, issuer: undefined }));
              }
            }}
            placeholder="Ej. ENARGAS / UOCRA"
            error={fieldErrors.issuer}
          />

          {/* Número de matrícula / licencia (opcional) */}
          <Input
            id="credential-license-input"
            label="Número de matrícula o registro (opcional)"
            maxLength={CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH}
            value={licenseNumber}
            onChange={(e) => {
              setLicenseNumber(e.target.value);
              if (fieldErrors.licenseNumber) {
                setFieldErrors((prev) => ({ ...prev, licenseNumber: undefined }));
              }
            }}
            placeholder="Ej. MN-48291"
            error={fieldErrors.licenseNumber}
          />

          {/* Año de emisión (opcional) */}
          <Input
            id="credential-year-input"
            label="Año de emisión (opcional)"
            type="number"
            min={CREDENTIAL_YEAR_MIN}
            max={CREDENTIAL_YEAR_MAX}
            step={1}
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              if (fieldErrors.year) {
                setFieldErrors((prev) => ({ ...prev, year: undefined }));
              }
            }}
            placeholder="Ej. 2024"
            error={fieldErrors.year}
          />

          {/* Leyenda legal obligatoria */}
          <div className="rounded-md border border-brand-line bg-brand-ice p-3 text-xs text-brand-muted">
            <p>
              AlToque permite cargar y almacenar documentación técnica, pero no verifica su
              autenticidad ni realiza consultas o cruzamientos con organismos públicos externos
            </p>
          </div>

          {/* Acciones */}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
            >
              {isSubmitting
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Agregar acreditación'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
