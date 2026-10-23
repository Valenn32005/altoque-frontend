import { useEffect, useRef, useState } from 'react';
import type {
  ChangeEvent,
  DragEvent,
  FormEvent,
  MouseEvent as ReactMouseEvent,
  RefObject,
} from 'react';
import { AlertCircle, ClipboardPaste, FolderOpen, Upload, X } from 'lucide-react';
import { Button } from '../ui/Button';
import type { CreatePortfolioWorkRequest } from '../../types/portfolio';
import {
  ALLOWED_EXTENSIONS,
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

const DROPZONE_BASE_CLASSES =
  'flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:ring-2 focus-within:ring-brand-cyan/30';

/** Extensiones válidas para nombrar archivos que llegan sin nombre desde el portapapeles. */
function hasAllowedExtension(fileName: string): boolean {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  return ALLOWED_EXTENSIONS.some((allowedExtension) => allowedExtension === extension);
}

/**
 * Algunos sistemas operativos pegan la imagen sin nombre o sin extensión. Se
 * completa el nombre para que pase las mismas validaciones que un archivo
 * elegido desde el selector.
 */
function normalizePastedFile(file: File, index: number): File {
  if (hasAllowedExtension(file.name)) {
    return file;
  }

  const inferredExtension =
    file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : null;

  if (!inferredExtension) {
    return file;
  }

  const baseName = file.name.replace(/\.[^./\\]+$/, '').trim();
  const fallbackName = `imagen-pegada-${Date.now()}-${index + 1}`;

  return new File([file], `${baseName || fallbackName}.${inferredExtension}`, {
    type: file.type,
    lastModified: file.lastModified,
  });
}

function getExtensionForMimeType(mimeType: string): string {
  if (mimeType === 'image/jpeg') {
    return 'jpg';
  }

  if (mimeType === 'image/png') {
    return 'png';
  }

  const subtype = mimeType.split('/')[1] ?? 'png';
  return subtype.replace(/\+.*$/, '') || 'png';
}

/**
 * Convierte las imágenes expuestas por la Clipboard API en archivos, que es lo
 * que consume el resto del formulario.
 */
async function getClipboardApiImageFiles(
  items: readonly ClipboardItem[],
): Promise<File[]> {
  const timestamp = Date.now();
  const files: File[] = [];

  for (const item of items) {
    const imageType = item.types.find((type) => type.startsWith('image/'));

    if (!imageType) {
      continue;
    }

    const blob = await item.getType(imageType);
    const extension = getExtensionForMimeType(imageType);

    files.push(
      new File([blob], `imagen-pegada-${timestamp}-${files.length + 1}.${extension}`, {
        type: imageType,
      }),
    );
  }

  return files;
}

/** Obtiene las imágenes del portapapeles, ignorando texto u otros formatos. */
function getClipboardImageFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) {
    return [];
  }

  const filesFromItems = Array.from(clipboardData.items ?? [])
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null);

  if (filesFromItems.length > 0) {
    return filesFromItems;
  }

  return Array.from(clipboardData.files ?? []).filter((file) =>
    file.type.startsWith('image/'),
  );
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
  const [isDragging, setIsDragging] = useState(false);
  const [isReadingClipboard, setIsReadingClipboard] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState<{
    readonly x: number;
    readonly y: number;
  } | null>(null);

  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<readonly string[]>([]);
  const isSubmittingRef = useRef(false);
  const addFilesRef = useRef<(newFiles: readonly File[]) => void>(() => {});
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const pasteMenuItemRef = useRef<HTMLButtonElement | null>(null);
  const inputElementRef = inputRef ?? internalInputRef;
  const isAtLimit = currentWorkCount >= MAX_PORTFOLIO_WORKS;
  const isBusy = isUploading || isSubmitting || isReadingClipboard;
  const hasValidationError = validationError !== null;
  const isDropDisabled = isBusy || isAtLimit;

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

  const processSelectedFiles = (selectedFiles: readonly File[]) => {
    setValidationError(null);

    if (selectedFiles.length === 0) {
      replaceSelectedFiles([]);
      return;
    }

    const workLimit = validatePortfolioWorkLimit(currentWorkCount);
    if (!workLimit.valid) {
      replaceSelectedFiles([]);
      showValidationError(workLimit.message ?? 'No se pudo validar el cupo de trabajos.');
      return;
    }

    const filesValidation = validatePortfolioFiles(selectedFiles);
    if (!filesValidation.valid) {
      replaceSelectedFiles([]);
      showValidationError(
        filesValidation.message ?? 'No se pudieron validar los archivos seleccionados.',
      );
      return;
    }

    replaceSelectedFiles(selectedFiles);
  };

  /**
   * Suma fotos a la selección actual respetando el cupo. Se usa tanto para el
   * pegado con Ctrl+V como para el pegado desde el menú contextual.
   */
  const addFiles = (newFiles: readonly File[]) => {
    if (newFiles.length === 0) {
      return;
    }

    const workLimit = validatePortfolioWorkLimit(currentWorkCount);
    if (!workLimit.valid) {
      showValidationError(workLimit.message ?? 'No se pudo validar el cupo de trabajos.');
      return;
    }

    if (files.length + newFiles.length > MAX_PHOTOS_PER_WORK) {
      showValidationError(
        `Podés subir hasta ${MAX_PHOTOS_PER_WORK} fotos por trabajo.`,
      );
      return;
    }

    processSelectedFiles([...files, ...newFiles]);
  };

  useEffect(() => {
    addFilesRef.current = addFiles;
  });

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isDropDisabled || event.defaultPrevented) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Mientras hay un diálogo abierto (fotos o confirmación) el pegado no
      // debe modificar el formulario de alta que queda detrás.
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      const pastedFiles = getClipboardImageFiles(event.clipboardData).map(
        normalizePastedFile,
      );

      if (pastedFiles.length === 0) {
        return;
      }

      event.preventDefault();
      addFilesRef.current(pastedFiles);
    };

    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [isDropDisabled]);

  useEffect(() => {
    if (!contextMenuPosition) {
      return;
    }

    pasteMenuItemRef.current?.focus();

    const handlePointerDown = (event: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(event.target as Node)
      ) {
        setContextMenuPosition(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setContextMenuPosition(null);
      }
    };

    const handleScroll = () => setContextMenuPosition(null);

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [contextMenuPosition]);

  const resetForm = () => {
    replaceSelectedFiles([]);
    setTitle('');
    setDescription('');
    setValidationError(null);
    setIsDragging(false);
    if (inputElementRef.current) {
      inputElementRef.current.value = '';
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    const workLimit = validatePortfolioWorkLimit(currentWorkCount);

    if (!workLimit.valid || validatePortfolioFiles(selectedFiles).valid === false) {
      event.target.value = '';
    }

    processSelectedFiles(selectedFiles);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isDropDisabled) {
      return;
    }

    const droppedFiles = Array.from(event.dataTransfer.files ?? []);
    processSelectedFiles(droppedFiles);
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!isDropDisabled) {
      setIsDragging(true);
    }
  };

  const handleContextMenu = (event: ReactMouseEvent<HTMLLabelElement>) => {
    if (isDropDisabled) {
      return;
    }

    event.preventDefault();

    const menuWidth = 208;
    const menuHeight = 100;

    setContextMenuPosition({
      x: Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8)),
      y: Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8)),
    });
  };

  const handleContextPaste = async () => {
    setContextMenuPosition(null);

    if (isDropDisabled) {
      return;
    }

    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      showValidationError(
        'Tu navegador no permite pegar desde el menú. Usá Ctrl+V o elegí un archivo.',
      );
      return;
    }

    setIsReadingClipboard(true);

    try {
      const clipboardItems = await navigator.clipboard.read();
      const pastedFiles = await getClipboardApiImageFiles(clipboardItems);

      if (pastedFiles.length === 0) {
        showValidationError(
          'No hay una imagen en el portapapeles. Copiá una imagen e intentá de nuevo.',
        );
        return;
      }

      addFiles(pastedFiles.map(normalizePastedFile));
    } catch (error) {
      const permissionDenied =
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'SecurityError');

      showValidationError(
        permissionDenied
          ? 'El navegador no permitió leer el portapapeles. Usá Ctrl+V o elegí un archivo.'
          : 'No se pudo leer el portapapeles. Usá Ctrl+V o elegí un archivo.',
      );
    } finally {
      setIsReadingClipboard(false);
    }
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
        resetForm();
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
      className="space-y-4"
      aria-label="Formulario para crear un trabajo del portfolio"
      onSubmit={handleSubmit}
    >
      <label
        htmlFor="portfolio-files"
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onContextMenu={handleContextMenu}
        aria-disabled={isDropDisabled}
        className={`${DROPZONE_BASE_CLASSES} ${
          isDragging
            ? 'border-brand-cyan bg-brand-blue-tint'
            : 'border-brand-cyan/70 bg-[#EDF5FB] hover:bg-brand-blue-tint'
        } ${isDropDisabled ? 'cursor-not-allowed opacity-70' : ''}`}
      >
        <input
          id="portfolio-files"
          ref={inputElementRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          disabled={isDropDisabled}
          onChange={handleFileChange}
          aria-label="Fotos"
          className="sr-only"
        />
        <Upload className="h-7 w-7 text-brand-blue" aria-hidden="true" />
        <span className="text-sm font-bold text-brand-ink">
          Arrastrá tus fotos, pegalas con Ctrl+V o clic derecho, o hacé clic para subirlas
        </span>
        <span className="text-xs text-brand-muted">
          JPG, PNG o JPEG · hasta 5 MB por archivo · máximo {MAX_PHOTOS_PER_WORK} fotos
        </span>
        {isAtLimit && (
          <span className="mt-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Límite de {MAX_PORTFOLIO_WORKS} trabajos alcanzado
          </span>
        )}
      </label>

      {isReadingClipboard && (
        <p role="status" className="text-xs font-medium text-brand-blue">
          Leyendo el portapapeles...
        </p>
      )}

      {contextMenuPosition && (
        <div
          ref={contextMenuRef}
          role="menu"
          aria-label="Opciones para agregar fotos"
          style={{ left: contextMenuPosition.x, top: contextMenuPosition.y }}
          className="fixed z-50 w-52 rounded-[12px] border border-brand-line bg-white p-1 shadow-xl"
        >
          <button
            ref={pasteMenuItemRef}
            type="button"
            role="menuitem"
            onClick={() => {
              void handleContextPaste();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-brand-ink transition hover:bg-brand-ice focus:bg-brand-ice focus:outline-none"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
            Pegar imagen
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setContextMenuPosition(null);
              inputElementRef.current?.click();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-brand-ink transition hover:bg-brand-ice focus:bg-brand-ice focus:outline-none"
          >
            <FolderOpen className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
            Elegir archivo...
          </button>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[10px] bg-brand-red-tint px-4 py-3 text-sm font-medium text-[#B42318]"
        >
          <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {files.length > 0 && (
        <section
          aria-label="Fotos seleccionadas"
          className="space-y-5 rounded-[18px] border border-brand-line bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-brand-ink">Fotos seleccionadas</h2>
            <span className="text-xs font-medium text-brand-muted">
              {files.length}/{MAX_PHOTOS_PER_WORK} seleccionadas
            </span>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="group relative overflow-hidden rounded-[12px] border border-brand-line bg-brand-ice"
              >
                <img
                  src={previewUrls[index]}
                  alt={`Previsualización de ${file.name}`}
                  className="h-24 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFile(index)}
                  disabled={isBusy}
                  aria-label={`Quitar ${file.name}`}
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  className="block truncate px-2 py-1.5 text-[11px] font-medium text-brand-muted"
                  title={file.name}
                >
                  {file.name}
                </span>
              </li>
            ))}
          </ul>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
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
                className="w-full rounded-[10px] border border-brand-line px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-gray-50"
              />
            </div>

            <div className="space-y-1.5">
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
              <input
                id="portfolio-description"
                type="text"
                value={description}
                maxLength={MAX_TEXT_LENGTH}
                disabled={isBusy}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setValidationError(null);
                }}
                className="w-full rounded-[10px] border border-brand-line px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-gray-50"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={resetForm}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              isLoading={isBusy}
              disabled={files.length === 0 || isAtLimit || isBusy || hasValidationError}
              aria-busy={isBusy}
            >
              {isBusy ? 'Creando...' : 'Crear trabajo'}
            </Button>
          </div>
        </section>
      )}
    </form>
  );
}
