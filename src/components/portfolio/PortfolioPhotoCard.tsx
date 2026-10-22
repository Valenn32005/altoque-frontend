import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import type { PortfolioPhoto } from '../../types/professional';

export interface PortfolioPhotoCardProps {
  readonly photo: PortfolioPhoto;
  readonly workTitle: string | null;
  readonly position: number;
  readonly canMoveLeft: boolean;
  readonly canMoveRight: boolean;
  readonly isBusy: boolean;
  readonly onDeleteRequest: (photo: PortfolioPhoto) => void;
  readonly onMoveLeft: (photoId: string) => void;
  readonly onMoveRight: (photoId: string) => void;
}

export function PortfolioPhotoCard({
  photo,
  workTitle,
  position,
  canMoveLeft,
  canMoveRight,
  isBusy,
  onDeleteRequest,
  onMoveLeft,
  onMoveRight,
}: PortfolioPhotoCardProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const displayTitle = workTitle?.trim() || null;

  useEffect(() => {
    setHasImageError(false);
  }, [photo.imageUrl]);

  return (
    <article
      aria-busy={isBusy}
      className="overflow-hidden rounded-mark border border-brand-line bg-white"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-ice">
        <span className="absolute left-2 top-2 z-10 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
          Foto {position}
        </span>
        {hasImageError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-muted">
            <ImageOff className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs">Imagen no disponible</span>
          </div>
        ) : (
          <img
            src={photo.imageUrl}
            alt={`${displayTitle ?? 'Trabajo del portfolio'} - foto ${position}`}
            onError={() => setHasImageError(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 p-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="px-2"
          aria-label="Mover foto a la izquierda"
          disabled={!canMoveLeft || isBusy}
          onClick={() => onMoveLeft(photo.id)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="px-2"
          aria-label="Mover foto a la derecha"
          disabled={!canMoveRight || isBusy}
          onClick={() => onMoveRight(photo.id)}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="danger"
          className="ml-auto"
          aria-label="Eliminar foto"
          disabled={isBusy}
          onClick={() => onDeleteRequest(photo)}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}
