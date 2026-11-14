import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ImageOff, Plus, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { PortfolioPhotoCard } from './PortfolioPhotoCard';
import type { PortfolioPhoto, PortfolioWork } from '../../types/professional';
import {
  MAX_PHOTOS_PER_WORK,
  validatePortfolioFile,
} from '../../utils/portfolioValidation';
import {
  getClipboardFiles,
  isImageFile,
  isTextEntryTarget,
  normalizePastedFile,
} from '../../utils/fileUpload';

export interface PortfolioPhotosDialogProps {
  readonly work: PortfolioWork;
  readonly isBusy: boolean;
  readonly onClose: () => void;
  readonly onAddPhoto: (workId: string, file: File) => Promise<boolean>;
  readonly onDeletePhotoRequest: (work: PortfolioWork, photo: PortfolioPhoto) => void;
  readonly onMovePhotoLeft: (workId: string, photoId: string) => void;
  readonly onMovePhotoRight: (workId: string, photoId: string) => void;
  readonly onError: (message: string) => void;
}

export function PortfolioPhotosDialog({
  work,
  isBusy,
  onClose,
  onAddPhoto,
  onDeletePhotoRequest,
  onMovePhotoLeft,
  onMovePhotoRight,
  onError,
}: PortfolioPhotosDialogProps) {
  const [selectedFiles, setSelectedFiles] = useState<readonly File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<readonly string[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [fileErrors, setFileErrors] = useState<readonly string[]>([]);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  const photos = [...work.photos].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const displayTitle = work.title?.trim() || 'trabajo sin título';
  const isAtPhotoLimit = photos.length >= MAX_PHOTOS_PER_WORK;
  const isInteractionBlocked = isBusy || isAdding;

  useEffect(() => {
    const urls = selectedFiles.map((file) =>
      typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '',
    );
    setPreviewUrls(urls);
    return () => {
      urls.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [selectedFiles]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, []);

  /**
   * Aplica una foto elegida, pegada o arrastrada con la misma validación de
   * formato, tamaño y cupo. Devuelve `false` cuando el archivo es inválido.
   */
  const applySelectedFiles = (incomingFiles: readonly File[]): void => {
    setFileErrors([]);
    const accepted = [...selectedFiles];
    const errors: string[] = [];

    for (const file of incomingFiles) {
      const validation = validatePortfolioFile(file, photos.length + accepted.length);
      if (!validation.valid) {
        errors.push(`${file.name}: ${validation.message ?? 'No se pudo validar el archivo.'}`);
        continue;
      }
      accepted.push(file);
    }

    setSelectedFiles(accepted);
    setFileErrors(errors);
    if (errors.length > 0) {
      onError(errors.join(' '));
    }
  };

  const applySelectedFilesRef = useRef(applySelectedFiles);
  useEffect(() => {
    applySelectedFilesRef.current = applySelectedFiles;
  });

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isInteractionBlocked || isAtPhotoLimit || event.defaultPrevented) {
        return;
      }

      // Si se abrió otro diálogo encima (por ejemplo, confirmar borrado), el
      // pegado no debe modificar esta selección.
      if (document.querySelectorAll('[role="dialog"]').length > 1) {
        return;
      }

      if (isTextEntryTarget(event.target)) {
        return;
      }

      const [file] = getClipboardFiles(event.clipboardData, isImageFile);
      if (!file) {
        return;
      }

      event.preventDefault();
      applySelectedFilesRef.current([normalizePastedFile(file, 0)]);
    };

    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [isAtPhotoLimit, isInteractionBlocked]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    applySelectedFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isInteractionBlocked && !isAtPhotoLimit) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isInteractionBlocked || isAtPhotoLimit) {
      return;
    }

    applySelectedFiles(Array.from(event.dataTransfer.files ?? []));
  };

  const handleAddPhoto = async () => {
    if (selectedFiles.length === 0 || isAtPhotoLimit || isInteractionBlocked) {
      return;
    }

    setIsAdding(true);
    setUploadProgress(0);
    setFileErrors([]);
    try {
      const failedFiles: File[] = [];
      for (let index = 0; index < selectedFiles.length; index += 1) {
        const file = selectedFiles[index];
        const success = await onAddPhoto(work.id, file);
        if (!success) {
          failedFiles.push(file);
        }
        setUploadProgress(index + 1);
      }

      setSelectedFiles(failedFiles);
      if (failedFiles.length > 0) {
        const errors = failedFiles.map((file) =>
          `${file.name}: no se pudo subir. Revisá el error y volvé a intentarlo.`,
        );
        setFileErrors(errors);
        onError(errors.join(' '));
      } else if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo agregar la foto. Intentá nuevamente.';
      onError(message);
    } finally {
      setIsAdding(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="portfolio-photos-dialog-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[20px] bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-brand-line px-6 py-4">
          <div>
            <h2
              id="portfolio-photos-dialog-title"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              Fotos de {displayTitle}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              {photos.length}/{MAX_PHOTOS_PER_WORK} fotos · usá las flechas para ordenarlas
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="flex h-8 w-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted transition hover:bg-brand-line focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {photos.length === 0 && selectedFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[14px] bg-brand-ice px-4 py-10 text-center">
              <ImageOff className="h-8 w-8 text-brand-muted" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-brand-muted">
                Este trabajo todavía no tiene fotos.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo, index) => (
                <PortfolioPhotoCard
                  key={photo.id}
                  photo={photo}
                  workTitle={work.title}
                  position={index + 1}
                  canMoveLeft={index > 0}
                  canMoveRight={index < photos.length - 1}
                  isBusy={isInteractionBlocked}
                  onDeleteRequest={(targetPhoto) => onDeletePhotoRequest(work, targetPhoto)}
                  onMoveLeft={(photoId) => onMovePhotoLeft(work.id, photoId)}
                  onMoveRight={(photoId) => onMovePhotoRight(work.id, photoId)}
                />
              ))}
              {selectedFiles.map((file, index) => (
                <article key={`${file.name}-${file.lastModified}-${index}`} className="overflow-hidden rounded-[14px] border border-dashed border-brand-cyan bg-white">
                  <div className="relative aspect-[16/10] overflow-hidden bg-brand-ice">
                    {previewUrls[index] && (
                      <img loading="lazy"
                        src={previewUrls[index]}
                        alt={`Vista previa de ${file.name}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute bottom-2 left-2 right-2 truncate rounded bg-brand-night/70 px-2 py-1 text-xs text-white">
                      {file.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Quitar ${file.name} de la selección`}
                    disabled={isInteractionBlocked}
                    onClick={() => setSelectedFiles((current) => current.filter((_, i) => i !== index))}
                    className="w-full px-2 py-1.5 text-xs font-medium text-brand-muted hover:bg-brand-ice"
                  >
                    Quitar de la selección
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>

        <footer className="border-t border-brand-line px-6 py-4">
          {isAtPhotoLimit ? (
            <p role="status" className="text-sm font-medium text-brand-warning-ink">
              Límite de {MAX_PHOTOS_PER_WORK} fotos alcanzado para este trabajo.
            </p>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div
                data-testid="portfolio-photo-dropzone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex-1 space-y-1 rounded-[10px] border-2 border-dashed p-2 transition-colors ${
                  isDragging
                    ? 'border-brand-cyan bg-brand-blue-tint'
                    : 'border-brand-line/70 bg-brand-ice/40'
                }`}
              >
                <label
                  htmlFor="portfolio-work-photo"
                  className="block text-xs font-semibold text-brand-ink"
                >
                  Agregar fotos al trabajo
                </label>
                <input
                  id="portfolio-work-photo"
                  ref={photoInputRef}
                  type="file"
                  multiple
                  aria-label="Agregar fotos al trabajo"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  disabled={isInteractionBlocked}
                  onChange={handleFileChange}
                  className="block w-full cursor-pointer rounded-[10px] border border-brand-line bg-white px-2 py-1.5 text-xs text-brand-ink file:mr-3 file:rounded-lg file:border-0 file:bg-brand-ice file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-ink disabled:cursor-not-allowed disabled:opacity-60"
                />
                <p className="text-xs text-brand-muted">
                  Elegí o arrastrá varias fotos · hasta 5 MB cada una · máximo {MAX_PHOTOS_PER_WORK} fotos por trabajo.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                isLoading={isAdding}
                disabled={selectedFiles.length === 0 || isInteractionBlocked}
                onClick={() => {
                  void handleAddPhoto();
                }}
              >
                <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                {isAdding
                  ? `Subiendo ${uploadProgress}/${selectedFiles.length || uploadProgress}`
                  : `Agregar ${selectedFiles.length || ''} ${selectedFiles.length === 1 ? 'foto' : 'fotos'}`}
              </Button>
            </div>
          )}

          {fileErrors.length > 0 && (
            <ul role="alert" className="mt-2 space-y-1 text-xs font-medium text-brand-red">
              {fileErrors.map((message, index) => <li key={`${message}-${index}`}>{message}</li>)}
            </ul>
          )}

          <div className="mt-4 flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Listo
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
