import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bug, CheckCircle2, ImagePlus, Trash2, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import {
  BUG_REPORT_ALLOWED_TYPES,
  BUG_REPORT_MAX_FILE_BYTES,
  BUG_REPORT_MAX_LENGTH,
  BUG_REPORT_MIN_LENGTH,
  submitBugReport,
} from '../../services/bugReportService';

export interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BugReportModal({ isOpen, onClose }: BugReportModalProps) {
  const [description, setDescription] = useState('');
  const { user } = useAuth();
  // Identidad por rol: verde para el cliente; el resto conserva el azul de marca.
  const isClient = user?.role === 'CLIENT';
  const iconClass = isClient ? 'text-brand-green' : 'text-brand-blue';
  const focusRingClass = isClient ? 'focus-visible:ring-brand-green' : 'focus-visible:ring-brand-blue';
  const fieldRingClass = isClient ? 'focus:ring-brand-green' : 'focus:ring-brand-blue';
  const primaryVariant = isClient ? 'brand' : 'primary';
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const trimmedLength = description.trim().length;
  const isValid = trimmedLength >= BUG_REPORT_MIN_LENGTH && trimmedLength <= BUG_REPORT_MAX_LENGTH;

  const handleClose = () => {
    if (isSubmitting) return;
    setDescription('');
    setFile(null);
    setError(null);
    setIsSuccess(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    textareaRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting]);

  if (!isOpen) return null;

  const handleFileChange = (selected: File | undefined) => {
    if (!selected) return;
    if (!BUG_REPORT_ALLOWED_TYPES.includes(selected.type)) {
      setError('Formato no válido. Solo se admiten imágenes JPG, PNG o WEBP.');
      return;
    }
    if (selected.size > BUG_REPORT_MAX_FILE_BYTES) {
      setError('La captura supera el tamaño máximo de 5 MB.');
      return;
    }
    setError(null);
    setFile(selected);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isValid || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await submitBugReport(description, file);
      setIsSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el reporte.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bug-report-title"
        className="w-full max-w-lg rounded-card bg-white p-6 text-left shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="bug-report-title"
            className="flex items-center gap-2 font-heading text-lg font-bold text-brand-ink"
          >
            <Bug className={`h-5 w-5 ${iconClass}`} aria-hidden="true" />
            Reportar un problema
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className={`rounded p-1 text-brand-muted hover:text-brand-ink focus:outline-none focus-visible:ring-2 ${focusRingClass}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {isSuccess ? (
          <div className="mt-6 space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-brand-green" aria-hidden="true" />
            <p role="status" className="text-sm text-brand-ink">
              ¡Gracias! Recibimos tu reporte y lo vamos a revisar.
            </p>
            <Button type="button" variant={primaryVariant} onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="bug-description" className="text-sm font-semibold text-brand-ink">
                ¿Qué pasó?
              </label>
              <textarea
                id="bug-description"
                ref={textareaRef}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={BUG_REPORT_MAX_LENGTH}
                rows={5}
                placeholder="Contanos qué pasó y qué estabas haciendo cuando ocurrió"
                className={`mt-1 w-full rounded-lg border border-brand-line p-3 text-sm focus:outline-none focus:ring-2 ${fieldRingClass}`}
              />
              <p className="mt-1 text-right text-xs text-brand-muted">
                {description.length}/{BUG_REPORT_MAX_LENGTH} (mínimo {BUG_REPORT_MIN_LENGTH})
              </p>
            </div>

            <div>
              <span className="block text-sm font-semibold text-brand-ink">Captura (opcional)</span>
              <input
                ref={fileInputRef}
                type="file"
                accept={BUG_REPORT_ALLOWED_TYPES.join(',')}
                className="sr-only"
                data-testid="bug-screenshot-input"
                onChange={(e) => {
                  handleFileChange(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              {file ? (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-brand-line px-3 py-2 text-sm">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label="Quitar captura"
                    className="text-brand-red"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Adjuntar captura
                </Button>
              )}
            </div>

            {error && <Alert variant="error">{error}</Alert>}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
                Cancelar
              </Button>
              <Button type="submit" variant={primaryVariant} disabled={!isValid || isSubmitting}>
                {isSubmitting ? 'Enviando…' : 'Enviar reporte'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
