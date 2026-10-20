import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Pencil, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import type { PortfolioItem } from '../../types/professional';
import type { UpdatePortfolioItemRequest } from '../../types/portfolio';
import { MAX_TEXT_LENGTH, normalizePortfolioText } from '../../utils/portfolioValidation';

export interface PortfolioPhotoCardProps {
  readonly item: PortfolioItem;
  readonly canMoveLeft: boolean;
  readonly canMoveRight: boolean;
  readonly isBusy: boolean;
  readonly onUpdate: (
    id: string,
    payload: UpdatePortfolioItemRequest,
  ) => Promise<boolean>;
  readonly onDeleteRequest: (item: PortfolioItem) => void;
  readonly onMoveLeft: (id: string) => void;
  readonly onMoveRight: (id: string) => void;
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

export function PortfolioPhotoCard({
  item,
  canMoveLeft,
  canMoveRight,
  isBusy,
  onUpdate,
  onDeleteRequest,
  onMoveLeft,
  onMoveRight,
}: PortfolioPhotoCardProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draftTitle, setDraftTitle] = useState(item.title ?? '');
  const [draftDescription, setDraftDescription] = useState(item.description ?? '');

  const titleInputId = useId();
  const descriptionInputId = useId();
  const isInteractionBlocked = isBusy || isSaving;
  const displayTitle = item.title?.trim() || null;
  const displayDescription = item.description?.trim() || null;

  useEffect(() => {
    setHasImageError(false);
  }, [item.imageUrl]);

  const startEditing = () => {
    setDraftTitle(item.title ?? '');
    setDraftDescription(item.description ?? '');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftTitle(item.title ?? '');
    setDraftDescription(item.description ?? '');
    setIsEditing(false);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isInteractionBlocked) {
      return;
    }

    const payload: UpdatePortfolioItemRequest = {
      title: buildFieldPayload(item.title, draftTitle),
      description: buildFieldPayload(item.description, draftDescription),
    };

    if (payload.title === null && payload.description === null) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      const success = await onUpdate(item.id, payload);
      if (success) {
        setIsEditing(false);
      }
    } catch {
      // La página muestra el error de la operación; la tarjeta conserva la edición.
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <article
      aria-busy={isInteractionBlocked}
      className="overflow-hidden rounded-card border border-brand-line bg-white shadow-sm"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-brand-ice">
        {hasImageError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-muted">
            <ImageOff className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs">Imagen no disponible</span>
          </div>
        ) : (
          <img
            src={item.imageUrl}
            alt={displayTitle ?? 'Trabajo del portfolio'}
            onError={() => setHasImageError(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="p-4">
        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={titleInputId}
                  className="text-sm font-semibold text-brand-ink"
                >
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
                onChange={(event) => setDraftTitle(event.target.value)}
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
                onChange={(event) => setDraftDescription(event.target.value)}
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
          <>
            {displayTitle && (
              <h3 className="font-heading text-base font-bold text-brand-ink">{displayTitle}</h3>
            )}
            {displayDescription && (
              <p className="mt-1 text-sm text-brand-muted">{displayDescription}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="px-2"
                aria-label="Mover izquierda"
                disabled={!canMoveLeft || isInteractionBlocked}
                onClick={() => onMoveLeft(item.id)}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="px-2"
                aria-label="Mover derecha"
                disabled={!canMoveRight || isInteractionBlocked}
                onClick={() => onMoveRight(item.id)}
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
                Editar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={isInteractionBlocked}
                onClick={() => onDeleteRequest(item)}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                Eliminar
              </Button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
