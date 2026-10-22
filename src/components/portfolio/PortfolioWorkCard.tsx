import { useId, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { PortfolioPhotoCard } from './PortfolioPhotoCard';
import type { PortfolioPhoto, PortfolioWork } from '../../types/professional';
import type { UpdatePortfolioWorkRequest } from '../../types/portfolio';
import {
  MAX_PHOTOS_PER_WORK,
  MAX_TEXT_LENGTH,
  normalizePortfolioText,
  validatePortfolioFile,
  validatePortfolioText,
} from '../../utils/portfolioValidation';

export interface PortfolioWorkCardProps {
  readonly work: PortfolioWork;
  readonly canMoveLeft: boolean;
  readonly canMoveRight: boolean;
  readonly isBusy: boolean;
  readonly onUpdate: (
    workId: string,
    payload: UpdatePortfolioWorkRequest,
  ) => Promise<boolean>;
  readonly onDeleteRequest: (work: PortfolioWork) => void;
  readonly onMoveLeft: (workId: string) => void;
  readonly onMoveRight: (workId: string) => void;
  readonly onAddPhoto: (workId: string, file: File) => Promise<boolean>;
  readonly onDeletePhotoRequest: (work: PortfolioWork, photo: PortfolioPhoto) => void;
  readonly onMovePhotoLeft: (workId: string, photoId: string) => void;
  readonly onMovePhotoRight: (workId: string, photoId: string) => void;
  readonly onError: (message: string) => void;
}

function buildFieldPayload(
  originalValue: string | null | undefined,
  draftValue: string,
): string | null {
  const original = normalizePortfolioText(originalValue ?? '');
  const draft = normalizePortfolioText(draftValue);

  if (draft === original) {
    return null;
  }

  return draft ?? '';
}

export function PortfolioWorkCard({
  work,
  canMoveLeft,
  canMoveRight,
  isBusy,
  onUpdate,
  onDeleteRequest,
  onMoveLeft,
  onMoveRight,
  onAddPhoto,
  onDeletePhotoRequest,
  onMovePhotoLeft,
  onMovePhotoRight,
  onError,
}: PortfolioWorkCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingPhoto, setIsAddingPhoto] = useState(false);
  const [draftTitle, setDraftTitle] = useState(work.title ?? '');
  const [draftDescription, setDraftDescription] = useState(work.description ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const titleInputId = useId();
  const descriptionInputId = useId();
  const photoInputId = useId();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const isInteractionBlocked = isBusy || isSaving || isAddingPhoto;
  const displayTitle = work.title?.trim() || null;
  const displayDescription = work.description?.trim() || null;
  const photos = [...work.photos].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const isAtPhotoLimit = photos.length >= MAX_PHOTOS_PER_WORK;

  const startEditing = () => {
    setDraftTitle(work.title ?? '');
    setDraftDescription(work.description ?? '');
    setValidationError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftTitle(work.title ?? '');
    setDraftDescription(work.description ?? '');
    setValidationError(null);
    setIsEditing(false);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isInteractionBlocked) {
      return;
    }

    const titleValidation = validatePortfolioText(draftTitle);
    if (!titleValidation.valid) {
      const message = titleValidation.message ?? 'El título no es válido.';
      setValidationError(message);
      onError(message);
      return;
    }

    const descriptionValidation = validatePortfolioText(draftDescription);
    if (!descriptionValidation.valid) {
      const message = descriptionValidation.message ?? 'La descripción no es válida.';
      setValidationError(message);
      onError(message);
      return;
    }

    const payload: UpdatePortfolioWorkRequest = {
      title: buildFieldPayload(work.title, draftTitle),
      description: buildFieldPayload(work.description, draftDescription),
    };

    if (payload.title === null && payload.description === null) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      const success = await onUpdate(work.id, payload);
      if (success) {
        setIsEditing(false);
      }
    } catch {
      // La página muestra el error de la operación; la tarjeta conserva la edición.
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setValidationError(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validation = validatePortfolioFile(file, photos.length);
    if (!validation.valid) {
      setSelectedFile(null);
      event.target.value = '';
      const message = validation.message ?? 'No se pudo validar el archivo seleccionado.';
      setValidationError(message);
      onError(message);
      return;
    }

    setSelectedFile(file);
  };

  const handleAddPhoto = async () => {
    if (!selectedFile || isAtPhotoLimit || isInteractionBlocked) {
      return;
    }

    setIsAddingPhoto(true);
    try {
      const success = await onAddPhoto(work.id, selectedFile);
      if (success) {
        setSelectedFile(null);
        setValidationError(null);
        if (photoInputRef.current) {
          photoInputRef.current.value = '';
        }
      }
    } catch {
      onError('No se pudo agregar la foto. Intentá nuevamente.');
    } finally {
      setIsAddingPhoto(false);
    }
  };

  return (
    <article
      aria-busy={isInteractionBlocked}
      className="rounded-card border border-brand-line bg-white p-4 shadow-sm"
    >
      {isEditing ? (
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={titleInputId} className="text-sm font-semibold text-brand-ink">
                Título
              </label>
              <span className="text-xs text-brand-muted">
                {draftTitle.length}/{MAX_TEXT_LENGTH}
              </span>
            </div>
            <input
              id={titleInputId}
              type="text"
              value={draftTitle}
              maxLength={MAX_TEXT_LENGTH}
              disabled={isInteractionBlocked}
              onChange={(event) => {
                setDraftTitle(event.target.value);
                setValidationError(null);
              }}
              className="mt-1 w-full rounded-md border border-brand-line px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-gray-50"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={descriptionInputId}
                className="text-sm font-semibold text-brand-ink"
              >
                Descripción
              </label>
              <span className="text-xs text-brand-muted">
                {draftDescription.length}/{MAX_TEXT_LENGTH}
              </span>
            </div>
            <textarea
              id={descriptionInputId}
              value={draftDescription}
              maxLength={MAX_TEXT_LENGTH}
              rows={2}
              disabled={isInteractionBlocked}
              onChange={(event) => {
                setDraftDescription(event.target.value);
                setValidationError(null);
              }}
              className="mt-1 w-full rounded-md border border-brand-line px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-gray-50"
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" size="sm" isLoading={isSaving} disabled={isInteractionBlocked}>
              Guardar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isInteractionBlocked}
              onClick={cancelEditing}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {displayTitle ? (
              <h3 className="font-heading text-lg font-bold text-brand-ink">
                {displayTitle}
              </h3>
            ) : (
              <h3 className="font-heading text-lg font-bold text-brand-muted">
                Trabajo sin título
              </h3>
            )}
            {displayDescription && (
              <p className="mt-1 text-sm text-brand-muted">{displayDescription}</p>
            )}
            <p className="mt-2 text-xs font-medium text-brand-muted">
              {photos.length}/{MAX_PHOTOS_PER_WORK} fotos
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="px-2"
              aria-label="Mover trabajo a la izquierda"
              disabled={!canMoveLeft || isInteractionBlocked}
              onClick={() => onMoveLeft(work.id)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="px-2"
              aria-label="Mover trabajo a la derecha"
              disabled={!canMoveRight || isInteractionBlocked}
              onClick={() => onMoveRight(work.id)}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isInteractionBlocked}
              onClick={startEditing}
            >
              <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Editar textos
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={isInteractionBlocked}
              onClick={() => onDeleteRequest(work)}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Eliminar trabajo
            </Button>
          </div>
        </header>
      )}

      {validationError && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {validationError}
        </p>
      )}

      <div className="mt-4">
        {photos.length === 0 ? (
          <div className="flex flex-col items-center rounded-mark bg-brand-ice px-4 py-6 text-center">
            <ImageOff className="h-6 w-6 text-brand-muted" aria-hidden="true" />
            <p className="mt-2 text-sm text-brand-muted">
              Este trabajo todavía no tiene fotos.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => (
              <PortfolioPhotoCard
                key={photo.id}
                photo={photo}
                workTitle={displayTitle}
                position={index + 1}
                canMoveLeft={index > 0}
                canMoveRight={index < photos.length - 1}
                isBusy={isInteractionBlocked}
                onDeleteRequest={(targetPhoto) => onDeletePhotoRequest(work, targetPhoto)}
                onMoveLeft={(photoId) => onMovePhotoLeft(work.id, photoId)}
                onMoveRight={(photoId) => onMovePhotoRight(work.id, photoId)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 rounded-mark border border-dashed border-brand-line p-3">
        {isAtPhotoLimit ? (
          <p role="status" className="text-sm font-medium text-amber-800">
            Límite de {MAX_PHOTOS_PER_WORK} fotos alcanzado para este trabajo.
          </p>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
              <label
                htmlFor={photoInputId}
                className="block text-sm font-semibold text-brand-ink"
              >
                Agregar foto al trabajo
              </label>
              <input
                id={photoInputId}
                ref={photoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                disabled={isInteractionBlocked}
                onChange={handlePhotoChange}
                className="block w-full cursor-pointer rounded-md border border-brand-line bg-white p-2 text-sm text-brand-ink file:mr-3 file:rounded-md file:border-0 file:bg-brand-ice file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-ink disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
            <Button
              type="button"
              size="sm"
              isLoading={isAddingPhoto}
              disabled={!selectedFile || isInteractionBlocked}
              onClick={() => {
                void handleAddPhoto();
              }}
            >
              <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              {isAddingPhoto ? 'Agregando...' : 'Agregar foto'}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
