import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Trash2 } from 'lucide-react';
import type { PortfolioPhoto } from '../../types/professional';
import { toMediaSrc } from '../../utils/mediaUrl';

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
      className="overflow-hidden rounded-[14px] border border-brand-line bg-white"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-brand-ice">
        <span className="absolute left-2 top-2 z-10 rounded-full bg-brand-night/65 px-2 py-0.5 text-xs font-semibold text-white">
          Foto {position}
        </span>
        {hasImageError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-muted">
            <ImageOff className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs">Imagen no disponible</span>
          </div>
        ) : (
          <img loading="lazy"
            src={toMediaSrc(photo.imageUrl)}
            alt={`${displayTitle ?? 'Trabajo del portfolio'} - foto ${position}`}
            onError={() => setHasImageError(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="flex items-center gap-1 p-1.5">
        <button
          type="button"
          aria-label="Mover foto a la izquierda"
          disabled={!canMoveLeft || isBusy}
          onClick={() => onMoveLeft(photo.id)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-brand-muted transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Mover foto a la derecha"
          disabled={!canMoveRight || isBusy}
          onClick={() => onMoveRight(photo.id)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-brand-muted transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Eliminar foto"
          disabled={isBusy}
          onClick={() => onDeleteRequest(photo)}
          className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-brand-red transition hover:bg-brand-red-tint disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
