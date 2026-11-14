import { useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, Flag, ImagePlus, Trash2, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { useReportUser } from '../../hooks/useReportUser';
import {
  MAX_REPORT_DESCRIPTION_LENGTH,
  MAX_REPORT_FILES,
  type ReportReason,
  type ReportTarget,
} from '../../types/reports';

export interface ReportUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: ReportTarget;
  targetFullName?: string;
}

const REASON_OPTIONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'COMPORTAMIENTO_INADECUADO', label: 'Comportamiento inadecuado' },
  { value: 'INCUMPLIMIENTO', label: 'Incumplimiento' },
  { value: 'FRAUDE', label: 'Fraude' },
  { value: 'OTRO', label: 'Otro (escribir detalle)' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReportUserModal({
  isOpen,
  onClose,
  target,
  targetFullName,
}: ReportUserModalProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    reasons,
    description,
    files,
    validationError,
    errorMessage,
    isSubmitting,
    isSuccess,
    isValid,
    toggleReason,
    setDescription,
    addFiles,
    removeFile,
    resetForm,
    submitReport,
  } = useReportUser({ target });

  // Manejo de foco atrapado y Escape
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!isSubmitting) {
          event.preventDefault();
          handleClose();
        }
        return;
      }

      if (event.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Foco inicial
    const timeoutId = setTimeout(() => {
      const firstInteractive = modalRef.current?.querySelector<HTMLElement>(
        'button, input, textarea',
      );
      firstInteractive?.focus();
    }, 50);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timeoutId);
      if (previouslyFocusedRef.current?.isConnected) {
        previouslyFocusedRef.current.focus();
      }
    };
  }, [isOpen, isSubmitting]);

  // Autocierre tras éxito a los 2.5 segundos
  useEffect(() => {
    if (isSuccess) {
      autoCloseTimerRef.current = setTimeout(() => {
        handleClose();
      }, 2500);
    }
    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
      }
    };
  }, [isSuccess]);

  const handleClose = () => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    resetForm();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReport();
  };

  if (!isOpen) {
    return null;
  }

  const isOtherSelected = reasons.includes('OTRO');
  const showDescriptionError =
    isOtherSelected && description.trim().length === 0 && reasons.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={() => {
        if (!isSubmitting) handleClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        className="relative z-60 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-card border border-brand-line bg-white p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pantalla de Éxito con Autocierre */}
        {isSuccess ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-green-tint text-brand-green mb-4">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </div>
            <h2 id="report-modal-title" className="font-heading text-2xl font-bold text-brand-ink">
              Reporte enviado
            </h2>
            <p className="mt-2 text-sm text-brand-muted max-w-sm">
              El equipo de moderación revisará la denuncia a la brevedad para garantizar la seguridad
              de la comunidad.
            </p>
            <div className="mt-6 w-full max-w-xs">
              <Button type="button" variant="primary" className="w-full" onClick={handleClose}>
                Cerrar
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-brand-line pb-4 mb-5">
              <div className="flex items-center gap-2">
                <Flag className="h-5 w-5 text-brand-red" aria-hidden="true" />
                <h2 id="report-modal-title" className="font-heading text-xl font-bold text-brand-ink">
                  Reportar usuario
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar modal"
                disabled={isSubmitting}
                onClick={handleClose}
                className="rounded-full p-1 text-brand-muted hover:bg-brand-ice hover:text-brand-ink transition disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {targetFullName && (
              <p className="text-sm text-brand-muted mb-4">
                Estás reportando el perfil o la actividad de{' '}
                <span className="font-semibold text-brand-ink">{targetFullName}</span>.
              </p>
            )}

            {errorMessage && (
              <div className="mb-4" role="alert">
                <Alert variant="error">{errorMessage}</Alert>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Cuestionario de Motivos */}
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-brand-ink mb-1">
                  Motivo del reporte <span className="text-brand-red">*</span>
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {REASON_OPTIONS.map((opt) => {
                    const isChecked = reasons.includes(opt.value);
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm cursor-pointer transition select-none ${
                          isChecked
                            ? 'border-brand-blue bg-brand-blue-tint/50 font-medium text-brand-blue-dark'
                            : 'border-brand-line bg-white hover:bg-brand-ice text-brand-ink'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleReason(opt.value)}
                          disabled={isSubmitting}
                          className="mt-0.5 h-4 w-4 rounded border-brand-line text-brand-blue focus:ring-brand-blue"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Área de texto desplegable para OTRO */}
              {isOtherSelected && (
                <div className="space-y-1.5">
                  <label htmlFor="report-description" className="block text-sm font-semibold text-brand-ink">
                    Detalle del motivo <span className="text-brand-red">*</span>
                  </label>
                  <textarea
                    id="report-description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isSubmitting}
                    maxLength={MAX_REPORT_DESCRIPTION_LENGTH}
                    placeholder="Contanos brevemente qué sucedió..."
                    className={`w-full rounded-lg border p-3 text-sm text-brand-ink placeholder-gray-400 focus:outline-none focus:ring-2 ${
                      showDescriptionError
                        ? 'border-brand-red focus:border-brand-red focus:ring-brand-red/30'
                        : 'border-brand-line focus:border-brand-blue focus:ring-brand-blue/20'
                    }`}
                  />
                  <div className="flex items-center justify-between text-xs">
                    {showDescriptionError ? (
                      <span className="text-brand-red flex items-center gap-1 font-medium">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        La descripción es obligatoria cuando se selecciona &quot;Otro motivo&quot;.
                      </span>
                    ) : (
                      <span className="text-brand-muted">Máximo 1000 caracteres.</span>
                    )}
                    <span
                      className={`font-mono ${
                        description.length >= MAX_REPORT_DESCRIPTION_LENGTH
                          ? 'text-brand-red font-bold'
                          : 'text-brand-muted'
                      }`}
                    >
                      {description.length} / {MAX_REPORT_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                </div>
              )}

              {/* Sección de fotos de evidencia */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="report-file-input" className="text-sm font-semibold text-brand-ink">
                    Evidencias o capturas (opcional)
                  </label>
                  <span className="text-xs text-brand-muted font-mono">
                    {files.length} de {MAX_REPORT_FILES} fotos
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="report-file-input"
                    className={`inline-flex items-center gap-2 rounded-lg border border-dashed px-4 py-2.5 text-sm font-medium transition cursor-pointer select-none ${
                      files.length >= MAX_REPORT_FILES || isSubmitting
                        ? 'border-brand-line bg-brand-ice text-brand-muted cursor-not-allowed'
                        : 'border-brand-blue/60 bg-brand-blue-tint/30 text-brand-blue hover:bg-brand-blue-tint hover:border-brand-blue'
                    }`}
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>Adjuntar fotos</span>
                    <input
                      id="report-file-input"
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      disabled={files.length >= MAX_REPORT_FILES || isSubmitting}
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-xs text-brand-muted">
                    JPG, PNG o WEBP de hasta 5 MB.
                  </span>
                </div>

                {validationError && (
                  <p className="text-xs text-brand-red font-medium flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {validationError}
                  </p>
                )}

                {/* Previsualización de imágenes adjuntas */}
                {files.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3">
                    {files.map((item, index) => (
                      <div
                        key={item.id}
                        className="relative group rounded-lg border border-brand-line bg-brand-ice p-1.5 overflow-hidden flex flex-col items-center"
                      >
                        <div className="h-20 w-full overflow-hidden rounded bg-brand-line flex items-center justify-center">
                          {item.previewUrl ? (
                            <img loading="lazy"
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImagePlus className="h-6 w-6 text-brand-muted" aria-hidden="true" />
                          )}
                        </div>
                        <div className="w-full mt-1.5 px-1 flex items-center justify-between text-xs text-brand-muted">
                          <span className="truncate max-w-[80px]" title={item.file.name}>
                            {item.file.name}
                          </span>
                          <span className="text-xs text-brand-muted">
                            {formatFileSize(item.file.size)}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={`Quitar foto ${item.file.name}`}
                          disabled={isSubmitting}
                          onClick={() => removeFile(index)}
                          className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white hover:bg-brand-red transition disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-brand-line">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={handleClose}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  disabled={!isValid || isSubmitting}
                >
                  {isSubmitting ? 'Enviando...' : 'Enviar reporte'}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
