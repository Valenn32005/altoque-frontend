import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ImageOff,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import type { PortfolioWork } from '../../types/professional';
import type { UpdatePortfolioWorkRequest } from '../../types/portfolio';
import {
  MAX_TEXT_LENGTH,
  normalizePortfolioText,
  validatePortfolioText,
} from '../../utils/portfolioValidation';
import { toMediaSrc } from '../../utils/mediaUrl';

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
  readonly onManagePhotos: (work: PortfolioWork) => void;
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
  onManagePhotos,
}: PortfolioWorkCardProps) {
  const [titleDraft, setTitleDraft] = useState(work.title ?? '');
  const [descriptionDraft, setDescriptionDraft] = useState(work.description ?? '');
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isSavingTitle, setIsSavingTitle] = useState(false);
  const [isSavingDescription, setIsSavingDescription] = useState(false);
  const [isMoveMenuOpen, setIsMoveMenuOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [hasImageError, setHasImageError] = useState(false);

  const photos = [...work.photos].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const coverPhoto = photos[0] ?? null;
  const displayTitle = work.title?.trim() || null;
  const displayDescription = work.description?.trim() || null;
  const isInteractionBlocked = isBusy || isSavingTitle || isSavingDescription;

  useEffect(() => {
    setTitleDraft(work.title ?? '');
  }, [work.title]);

  useEffect(() => {
    setDescriptionDraft(work.description ?? '');
  }, [work.description]);

  useEffect(() => {
    setHasImageError(false);
  }, [coverPhoto?.imageUrl]);

  const saveTitle = async () => {
    if (isInteractionBlocked) {
      return;
    }

    const titleValidation = validatePortfolioText(titleDraft);
    if (!titleValidation.valid) {
      setValidationError(titleValidation.message ?? 'El título no es válido.');
      return;
    }

    const titlePayload = buildFieldPayload(work.title, titleDraft);
    if (titlePayload === null) {
      setTitleDraft(work.title ?? '');
      setValidationError(null);
      return;
    }

    setIsSavingTitle(true);
    try {
      const success = await onUpdate(work.id, {
        title: titlePayload,
        description: null,
      });
      if (success) {
        setValidationError(null);
      }
    } catch {
      // La página muestra el error de la operación; se conserva el borrador.
    } finally {
      setIsSavingTitle(false);
    }
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setTitleDraft(work.title ?? '');
      setValidationError(null);
      event.currentTarget.blur();
    }
  };

  const startEditingDescription = () => {
    setDescriptionDraft(work.description ?? '');
    setValidationError(null);
    setIsEditingDescription(true);
  };

  const cancelEditingDescription = () => {
    setDescriptionDraft(work.description ?? '');
    setValidationError(null);
    setIsEditingDescription(false);
  };

  const saveDescription = async () => {
    if (isInteractionBlocked) {
      return;
    }

    const descriptionValidation = validatePortfolioText(descriptionDraft);
    if (!descriptionValidation.valid) {
      setValidationError(descriptionValidation.message ?? 'La descripción no es válida.');
      return;
    }

    const descriptionPayload = buildFieldPayload(work.description, descriptionDraft);
    if (descriptionPayload === null) {
      setIsEditingDescription(false);
      return;
    }

    setIsSavingDescription(true);
    try {
      const success = await onUpdate(work.id, {
        title: null,
        description: descriptionPayload,
      });
      if (success) {
        setIsEditingDescription(false);
        setValidationError(null);
      }
    } catch {
      // La página muestra el error de la operación; se conserva la edición.
    } finally {
      setIsSavingDescription(false);
    }
  };

  return (
    <article
      aria-busy={isInteractionBlocked}
      className="flex h-full flex-col rounded-[18px] border border-brand-line bg-white p-3 shadow-sm"
    >
      <button
        type="button"
        onClick={() => onManagePhotos(work)}
        disabled={isInteractionBlocked}
        aria-label={`Gestionar fotos de ${displayTitle ?? 'trabajo sin título'}`}
        className="group relative block aspect-[16/10] w-full overflow-hidden rounded-[13px] bg-brand-blue-tint text-left disabled:cursor-not-allowed"
      >
        {coverPhoto && !hasImageError ? (
          <img loading="lazy"
            src={toMediaSrc(coverPhoto.imageUrl)}
            alt={`${displayTitle ?? 'Trabajo del portfolio'} - foto 1`}
            onError={() => setHasImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-brand-muted">
            <ImageOff className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs font-medium">
              {hasImageError ? 'Imagen no disponible' : 'Sin fotos'}
            </span>
          </span>
        )}

        {photos.length > 0 && (
          <span className="absolute bottom-2 right-2 rounded-full bg-brand-night/65 px-2 py-0.5 text-xs font-semibold text-white">
            {photos.length === 1 ? '1 foto' : `${photos.length} fotos`}
          </span>
        )}

        <span className="absolute inset-0 flex items-center justify-center bg-brand-blue/0 opacity-0 transition group-hover:bg-brand-blue/45 group-hover:opacity-100 group-focus-visible:bg-brand-blue/45 group-focus-visible:opacity-100">
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-brand-blue">
            Gestionar fotos
          </span>
        </span>
      </button>

      <div className="mt-2.5">
        <input
          type="text"
          value={titleDraft}
          maxLength={MAX_TEXT_LENGTH}
          disabled={isInteractionBlocked}
          aria-label="Título"
          placeholder="Sin título"
          onChange={(event) => {
            setTitleDraft(event.target.value);
            setValidationError(null);
          }}
          onBlur={() => {
            void saveTitle();
          }}
          onKeyDown={handleTitleKeyDown}
          className="w-full rounded-[10px] border border-brand-line bg-white px-3 py-2 text-sm font-medium text-brand-ink placeholder:text-brand-muted focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-brand-ice"
        />
        {!isEditingDescription && displayDescription && (
          <p className="mt-1 truncate px-1 text-xs text-brand-muted" title={displayDescription}>
            {displayDescription}
          </p>
        )}
      </div>

      {isEditingDescription && (
        <div className="mt-2 space-y-2 rounded-[12px] bg-brand-ice p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`description-${work.id}`} className="text-xs font-semibold text-brand-ink">
              Descripción
            </label>
            <span className="text-xs text-brand-muted">
              {descriptionDraft.length}/{MAX_TEXT_LENGTH}
            </span>
          </div>
          <textarea
            id={`description-${work.id}`}
            value={descriptionDraft}
            maxLength={MAX_TEXT_LENGTH}
            rows={2}
            disabled={isInteractionBlocked}
            aria-label="Descripción"
            onChange={(event) => {
              setDescriptionDraft(event.target.value);
              setValidationError(null);
            }}
            className="w-full rounded-[8px] border border-brand-line px-2.5 py-1.5 text-xs text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:bg-brand-ice"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isInteractionBlocked}
              onClick={cancelEditingDescription}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              isLoading={isSavingDescription}
              disabled={isInteractionBlocked}
              onClick={() => {
                void saveDescription();
              }}
            >
              Guardar
            </Button>
          </div>
        </div>
      )}

      {validationError && (
        <p role="alert" className="mt-2 px-1 text-xs font-medium text-brand-red">
          {validationError}
        </p>
      )}

      <footer className="mt-auto flex items-center justify-between gap-1 pt-2.5">
        <div className="relative">
          <button
            type="button"
            aria-label="Mover trabajo"
            aria-haspopup="menu"
            aria-expanded={isMoveMenuOpen}
            disabled={isInteractionBlocked}
            onClick={() => setIsMoveMenuOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-medium text-brand-muted transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-50"
          >
            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
            Mover
          </button>

          {isMoveMenuOpen && (
            <div
              role="menu"
              aria-label="Mover trabajo"
              className="absolute bottom-full left-0 z-20 mb-1 w-48 rounded-[12px] border border-brand-line bg-white p-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                disabled={!canMoveLeft}
                onClick={() => {
                  setIsMoveMenuOpen(false);
                  onMoveLeft(work.id);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-brand-ink transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Mover a la izquierda
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!canMoveRight}
                onClick={() => {
                  setIsMoveMenuOpen(false);
                  onMoveRight(work.id);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-brand-ink transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                Mover a la derecha
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Editar textos"
            disabled={isInteractionBlocked}
            onClick={startEditingDescription}
            className="rounded-full p-1.5 text-brand-muted transition hover:bg-brand-ice hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Eliminar trabajo"
            disabled={isInteractionBlocked}
            onClick={() => onDeleteRequest(work)}
            className="rounded-full p-1.5 text-brand-red transition hover:bg-brand-red-tint disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
}
