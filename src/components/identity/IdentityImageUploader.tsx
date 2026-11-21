import { useEffect, useId, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, Video } from 'lucide-react';
import {
  IDENTITY_IMAGE_ACCEPT,
  IDENTITY_IMAGE_KIND_LABELS,
} from '../../types/identityVerification';
import type { IdentityVerificationImageKind } from '../../types/identityVerification';
import { DniSideIllustration } from './DniSideIllustration';
import { SelfieCamera } from './SelfieCamera';

export interface IdentityImageUploaderProps {
  readonly kind: IdentityVerificationImageKind;
  readonly file: File | null;
  readonly error?: string | null;
  readonly disabled?: boolean;
  readonly highlighted?: boolean;
  readonly onSelect: (kind: IdentityVerificationImageKind, file: File) => void;
  readonly onRemove: (kind: IdentityVerificationImageKind) => void;
}

const TITLES: Record<IdentityVerificationImageKind, string> = {
  DNI_FRONT: 'Frente del DNI',
  DNI_BACK: 'Dorso del DNI',
  SELFIE: 'Selfie con el gesto',
};

/** US 34: un espacio de imagen con adjuntar/capturar, previsualización privada y error propio. */
export function IdentityImageUploader({
  kind,
  file,
  error = null,
  disabled = false,
  highlighted = false,
  onSelect,
  onRemove,
}: IdentityImageUploaderProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // El Object URL vive solo mientras exista el archivo: se revoca al reemplazar,
  // quitar, descartar tras el envío o desmontar.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const label = IDENTITY_IMAGE_KIND_LABELS[kind];
  const capture = kind === 'SELFIE' ? 'user' : 'environment';
  const hasError = Boolean(error);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (selected) {
      onSelect(kind, selected);
    }
    // Permite volver a elegir el mismo archivo.
    event.target.value = '';
  };

  return (
    <div
      className={`rounded-card border bg-white p-4 shadow-sm ${
        hasError || highlighted
          ? 'border-brand-danger-line'
          : 'border-brand-line'
      }`}
    >
      <div className="flex items-center gap-3">
        {kind !== 'SELFIE' && (
          <DniSideIllustration side={kind === 'DNI_FRONT' ? 'FRONT' : 'BACK'} />
        )}
        <label htmlFor={inputId} className="block text-sm font-bold text-brand-ink">
          {TITLES[kind]}
        </label>
      </div>

      {isCameraOpen && kind === 'SELFIE' ? (
        <SelfieCamera
          onCapture={(captured) => {
            onSelect(kind, captured);
            setIsCameraOpen(false);
          }}
          onClose={() => setIsCameraOpen(false)}
        />
      ) : (
      <div className={`mx-auto mt-3 flex w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-brand-line bg-brand-ice/70 ${
          kind === 'SELFIE' ? 'h-52 max-w-lg' : 'h-44'
        }`}>
        {file && previewUrl ? (
          <img
            src={previewUrl}
            alt={`Vista previa del ${label}`}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs text-brand-muted">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
            JPG, JPEG o PNG · hasta 5 MB
          </span>
        )}
      </div>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={IDENTITY_IMAGE_ACCEPT}
        capture={capture}
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        onChange={handleChange}
        className="sr-only"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-line px-3 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          {file ? 'Reemplazar' : 'Adjuntar o tomar foto'}
          <span className="sr-only"> {label}</span>
        </button>
        {kind === 'SELFIE' && !isCameraOpen && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsCameraOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-blue px-3 py-2 text-sm font-medium text-brand-blue transition-colors hover:bg-brand-blue-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
            Sacarme la selfie ahora
          </button>
        )}
        {file && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(kind)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-line px-3 py-2 text-sm font-medium text-brand-red transition-colors hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Quitar
            <span className="sr-only"> {label}</span>
          </button>
        )}
      </div>

      {hasError && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-sm font-medium text-brand-danger-ink"
        >
          {error}
        </p>
      )}
    </div>
  );
}
