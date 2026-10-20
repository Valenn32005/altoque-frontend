import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, RefObject } from 'react';
import { Button } from '../ui/Button';
import type { CreatePortfolioItemRequest } from '../../types/portfolio';
import {
  MAX_PORTFOLIO_ITEMS,
  MAX_TEXT_LENGTH,
  normalizePortfolioText,
  validatePortfolioFile,
  validatePortfolioText,
} from '../../utils/portfolioValidation';

export interface PortfolioUploadFormProps {
  readonly currentCount: number;
  readonly isUploading: boolean;
  readonly onUpload: (input: CreatePortfolioItemRequest) => Promise<boolean>;
  readonly onError: (message: string) => void;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
}

export function PortfolioUploadForm({
  currentCount,
  isUploading,
  onUpload,
  onError,
  inputRef,
}: PortfolioUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);
  const inputElementRef = inputRef ?? internalInputRef;
  const isAtLimit = currentCount >= MAX_PORTFOLIO_ITEMS;
  const isBusy = isUploading || isSubmitting;
  const hasValidationError = validationError !== null;

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;
    setValidationError(null);

    if (!selectedFile) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    const validation = validatePortfolioFile(selectedFile, currentCount);

    if (!validation.valid) {
      setFile(null);
      setPreviewUrl(null);
      event.target.value = '';
      const message = validation.message ?? 'No se pudo validar el archivo seleccionado.';
      setValidationError(message);
      onError(message);
      return;
    }

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!file || isAtLimit || isBusy || hasValidationError || isSubmittingRef.current) {
      return;
    }

    const titleValidation = validatePortfolioText(title);
    if (!titleValidation.valid) {
      const message = titleValidation.message ?? 'El título no es válido.';
      setValidationError(message);
      onError(message);
      return;
    }

    const descriptionValidation = validatePortfolioText(description);
    if (!descriptionValidation.valid) {
      const message = descriptionValidation.message ?? 'La descripción no es válida.';
      setValidationError(message);
      onError(message);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const success = await onUpload({
        file,
        title: normalizePortfolioText(title),
        description: normalizePortfolioText(description),
      });

      if (success) {
        setFile(null);
        setPreviewUrl(null);
        setTitle('');
        setDescription('');
        setValidationError(null);
        if (inputElementRef.current) {
          inputElementRef.current.value = '';
        }
      }
    } catch {
      onError('No se pudo subir la foto. Intentá nuevamente.');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
      aria-label="Formulario para subir una foto del portfolio"
      onSubmit={handleSubmit}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-ink">Subir una foto</h2>
          <p className="mt-1 text-sm text-brand-muted">
            Formatos JPG, JPEG o PNG. Tamaño máximo: 5 MB.
          </p>
        </div>
        <span className="rounded-full bg-brand-ice px-3 py-1 text-sm font-semibold text-brand-muted">
          {currentCount}/{MAX_PORTFOLIO_ITEMS}
        </span>
      </div>

      {isAtLimit && (
        <p
          role="status"
          className="mt-4 rounded-mark bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Límite de {MAX_PORTFOLIO_ITEMS} fotos alcanzado
        </p>
      )}

      <div className="mt-5 space-y-2">
        <label htmlFor="portfolio-file" className="block text-sm font-semibold text-brand-ink">
          Foto
        </label>
        <input
          id="portfolio-file"
          ref={inputElementRef}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          disabled={isBusy || isAtLimit}
          onChange={handleFileChange}
          className="block w-full cursor-pointer rounded-md border border-brand-line bg-white p-2 text-sm text-brand-ink file:mr-3 file:rounded-md file:border-0 file:bg-brand-ice file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-ink disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {validationError && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700">
          {validationError}
        </p>
      )}

      {previewUrl && (
        <div className="mt-4">
          <img
            src={previewUrl}
            alt="Previsualización de la foto seleccionada"
            className="h-40 w-full rounded-mark border border-brand-line object-cover sm:w-64"
          />
        </div>
      )}

      <div className="mt-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="portfolio-title" className="text-sm font-semibold text-brand-ink">
            Título (opcional)
          </label>
          <span className="text-xs text-brand-muted">
            {title.length}/{MAX_TEXT_LENGTH}
          </span>
        </div>
        <input
          id="portfolio-title"
          type="text"
          value={title}
          maxLength={MAX_TEXT_LENGTH}
          disabled={isBusy}
          onChange={(event) => {
            setTitle(event.target.value);
            setValidationError(null);
          }}
          className="w-full rounded-md border border-brand-line px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-gray-50"
        />
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="portfolio-description"
            className="text-sm font-semibold text-brand-ink"
          >
            Descripción (opcional)
          </label>
          <span className="text-xs text-brand-muted">
            {description.length}/{MAX_TEXT_LENGTH}
          </span>
        </div>
        <textarea
          id="portfolio-description"
          value={description}
          maxLength={MAX_TEXT_LENGTH}
          rows={3}
          disabled={isBusy}
          onChange={(event) => {
            setDescription(event.target.value);
            setValidationError(null);
          }}
          className="w-full rounded-md border border-brand-line px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-gray-50"
        />
      </div>

      <div className="mt-5 flex justify-end">
        <Button
          type="submit"
          isLoading={isBusy}
          disabled={!file || isAtLimit || isBusy || hasValidationError}
          aria-busy={isBusy}
        >
          {isBusy ? 'Subiendo...' : 'Subir foto'}
        </Button>
      </div>
    </form>
  );
}
