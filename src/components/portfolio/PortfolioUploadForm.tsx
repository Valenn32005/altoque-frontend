import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, RefObject } from 'react';
import { Button } from '../ui/Button';
import type { CreatePortfolioWorkRequest } from '../../types/portfolio';
import {
  MAX_PHOTOS_PER_WORK,
  MAX_PORTFOLIO_WORKS,
  MAX_TEXT_LENGTH,
  normalizePortfolioText,
  validatePortfolioFiles,
  validatePortfolioText,
  validatePortfolioWorkLimit,
} from '../../utils/portfolioValidation';

export interface PortfolioUploadFormProps {
  readonly currentWorkCount: number;
  readonly isUploading: boolean;
  readonly onUpload: (input: CreatePortfolioWorkRequest) => Promise<boolean>;
  readonly onError: (message: string) => void;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
}

export function PortfolioUploadForm({
  currentWorkCount,
  isUploading,
  onUpload,
  onError,
  inputRef,
}: PortfolioUploadFormProps) {
  const [files, setFiles] = useState<readonly File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<readonly string[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<readonly string[]>([]);
  const isSubmittingRef = useRef(false);
  const inputElementRef = inputRef ?? internalInputRef;
  const isAtLimit = currentWorkCount >= MAX_PORTFOLIO_WORKS;
  const isBusy = isUploading || isSubmitting;
  const hasValidationError = validationError !== null;

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  const replaceSelectedFiles = (nextFiles: readonly File[]) => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));

    const nextPreviewUrls = nextFiles.map((file) => URL.createObjectURL(file));
    previewUrlsRef.current = nextPreviewUrls;

    setFiles(nextFiles);
    setPreviewUrls(nextPreviewUrls);
  };

  const showValidationError = (message: string) => {
    setValidationError(message);
    onError(message);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    setValidationError(null);

    if (selectedFiles.length === 0) {
      replaceSelectedFiles([]);
      return;
    }

    const workLimit = validatePortfolioWorkLimit(currentWorkCount);
    if (!workLimit.valid) {
      replaceSelectedFiles([]);
      event.target.value = '';
      showValidationError(workLimit.message ?? 'No se pudo validar el cupo de trabajos.');
      return;
    }

    const filesValidation = validatePortfolioFiles(selectedFiles);
    if (!filesValidation.valid) {
      replaceSelectedFiles([]);
      event.target.value = '';
      showValidationError(
        filesValidation.message ?? 'No se pudieron validar los archivos seleccionados.',
      );
      return;
    }

    replaceSelectedFiles(selectedFiles);
  };

  const handleRemoveFile = (index: number) => {
    if (isBusy) {
      return;
    }

    replaceSelectedFiles(files.filter((_, fileIndex) => fileIndex !== index));
    setValidationError(null);

    if (inputElementRef.current) {
      inputElementRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (files.length === 0 || isAtLimit || isBusy || hasValidationError || isSubmittingRef.current) {
      return;
    }

    const workLimit = validatePortfolioWorkLimit(currentWorkCount);
    if (!workLimit.valid) {
      showValidationError(workLimit.message ?? 'No se pudo validar el cupo de trabajos.');
      return;
    }

    const filesValidation = validatePortfolioFiles(files);
    if (!filesValidation.valid) {
      showValidationError(
        filesValidation.message ?? 'No se pudieron validar los archivos seleccionados.',
      );
      return;
    }

    const titleValidation = validatePortfolioText(title);
    if (!titleValidation.valid) {
      showValidationError(titleValidation.message ?? 'El título no es válido.');
      return;
    }

    const descriptionValidation = validatePortfolioText(description);
    if (!descriptionValidation.valid) {
      showValidationError(descriptionValidation.message ?? 'La descripción no es válida.');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const success = await onUpload({
        files,
        title: normalizePortfolioText(title),
        description: normalizePortfolioText(description),
      });

      if (success) {
        replaceSelectedFiles([]);
        setTitle('');
        setDescription('');
        setValidationError(null);
        if (inputElementRef.current) {
          inputElementRef.current.value = '';
        }
      }
    } catch {
      onError('No se pudo crear el trabajo. Intentá nuevamente.');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
      aria-label="Formulario para crear un trabajo del portfolio"
      onSubmit={handleSubmit}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-ink">Nuevo trabajo</h2>
          <p className="mt-1 text-sm text-brand-muted">
            Seleccioná entre 1 y {MAX_PHOTOS_PER_WORK} fotos del trabajo. Formatos JPG,
            JPEG o PNG. Tamaño máximo: 5 MB por archivo.
          </p>
          <p className="mt-1 text-sm text-brand-muted">
            El título y la descripción son opcionales (máximo 200 caracteres).
          </p>
        </div>
        <span className="rounded-full bg-brand-ice px-3 py-1 text-sm font-semibold text-brand-muted">
          {currentWorkCount}/{MAX_PORTFOLIO_WORKS} trabajos
        </span>
      </div>

      {isAtLimit && (
        <p
          role="status"
          className="mt-4 rounded-mark bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Límite de {MAX_PORTFOLIO_WORKS} trabajos alcanzado
        </p>
      )}

      <div className="mt-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="portfolio-files" className="block text-sm font-semibold text-brand-ink">
            Fotos
          </label>
          <span className="text-xs text-brand-muted">
            {files.length}/{MAX_PHOTOS_PER_WORK} seleccionadas
          </span>
        </div>
        <input
          id="portfolio-files"
          ref={inputElementRef}
          type="file"
          multiple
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

      {files.length > 0 && (
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="overflow-hidden rounded-mark border border-brand-line bg-brand-ice/40"
            >
              <img
                src={previewUrls[index]}
                alt={`Previsualización de ${file.name}`}
                className="h-36 w-full object-cover"
              />
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="truncate text-xs font-medium text-brand-muted" title={file.name}>
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveFile(index)}
                  disabled={isBusy}
                  aria-label={`Quitar ${file.name}`}
                  className="text-xs font-semibold text-red-700 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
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
          disabled={files.length === 0 || isAtLimit || isBusy || hasValidationError}
          aria-busy={isBusy}
        >
          {isBusy ? 'Creando...' : 'Crear trabajo'}
        </Button>
      </div>
    </form>
  );
}
