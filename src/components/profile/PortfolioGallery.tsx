import { useState } from 'react';
import { ImageOff, X } from 'lucide-react';
import type { PortfolioPhoto, PortfolioWork } from '../../types/professional';
import { toMediaSrc } from '../../utils/mediaUrl';

export interface PortfolioGalleryProps {
  readonly portfolio: readonly PortfolioWork[];
}

interface PortfolioThumbnailProps {
  work: PortfolioWork;
  onOpen: (work: PortfolioWork) => void;
}

function getDisplayTitle(title: string | null): string | null {
  return title?.trim() || null;
}

function orderedPhotos(work: PortfolioWork): readonly PortfolioPhoto[] {
  return [...work.photos].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
}

function PortfolioThumbnail({ work, onOpen }: PortfolioThumbnailProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const displayTitle = getDisplayTitle(work.title);
  const photos = orderedPhotos(work);
  const cover = photos[0];

  return (
    <button
      type="button"
      onClick={() => onOpen(work)}
      className="group overflow-hidden rounded-card border border-brand-line bg-brand-ice text-left focus:outline-none focus:ring-2 focus:ring-brand-blue"
      aria-label={`Ver proyecto ${displayTitle ?? 'sin título'}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {!cover || hasImageError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-muted">
            <ImageOff className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs">Imagen no disponible</span>
          </div>
        ) : (
          <img loading="lazy"
            src={toMediaSrc(cover.imageUrl)}
            alt={displayTitle ?? 'Trabajo del portfolio'}
            onError={() => setHasImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        {photos.length > 1 && (
          <span className="absolute right-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">
            {photos.length} fotos
          </span>
        )}
      </div>

      <div className="p-3">
        {displayTitle && (
          <p className="text-sm font-semibold text-brand-ink">{displayTitle}</p>
        )}
        {work.description && (
          <p className="mt-1 line-clamp-2 text-xs text-brand-muted">
            {work.description}
          </p>
        )}
      </div>
    </button>
  );
}

export function PortfolioGallery({ portfolio }: PortfolioGalleryProps) {
  const [selectedWork, setSelectedWork] = useState<PortfolioWork | null>(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const orderedPortfolio = [...portfolio].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const selectedDisplayTitle = selectedWork ? getDisplayTitle(selectedWork.title) : null;
  const selectedPhotos = selectedWork ? orderedPhotos(selectedWork) : [];
  const selectedPhoto = selectedPhotos[selectedPhotoIndex] ?? selectedPhotos[0] ?? null;

  const openWork = (work: PortfolioWork) => {
    setSelectedWork(work);
    setSelectedPhotoIndex(0);
  };

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-brand-ink">Trabajos previos</h2>

      {orderedPortfolio.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-card bg-brand-ice px-4 py-8 text-center">
          <ImageOff className="h-8 w-8 text-brand-muted" aria-hidden="true" />
          <p className="mt-3 font-semibold text-brand-ink">
            Este profesional todavía no cargó proyectos en su portfolio
          </p>
          <p className="mt-1 max-w-sm text-sm text-brand-muted">
            Cuando sume fotos de trabajos anteriores las vas a poder ver acá.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orderedPortfolio.map((work) => (
            <PortfolioThumbnail key={work.id} work={work} onOpen={openWork} />
          ))}
        </div>
      )}

      {selectedWork && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Proyecto ${selectedDisplayTitle ?? 'sin título'}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedWork(null);
            }
          }}
        >
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-card bg-white p-4 shadow-xl">
            <button
              type="button"
              onClick={() => setSelectedWork(null)}
              aria-label="Cerrar imagen ampliada"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-ice/90 text-brand-ink shadow hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {selectedPhoto ? (
              <img loading="lazy"
                src={toMediaSrc(selectedPhoto.imageUrl)}
                alt={selectedDisplayTitle ?? 'Trabajo del portfolio'}
                className="max-h-[60vh] w-full rounded-card object-contain"
              />
            ) : (
              <div className="flex h-64 w-full items-center justify-center rounded-card bg-brand-ice text-brand-muted">
                <ImageOff className="h-8 w-8" aria-hidden="true" />
              </div>
            )}

            {selectedPhotos.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedPhotos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    aria-label={`Ver foto ${index + 1}`}
                    aria-pressed={index === selectedPhotoIndex}
                    onClick={() => setSelectedPhotoIndex(index)}
                    className={`h-14 w-20 overflow-hidden rounded border-2 ${
                      index === selectedPhotoIndex
                        ? 'border-brand-blue'
                        : 'border-transparent'
                    }`}
                  >
                    <img loading="lazy"
                      src={toMediaSrc(photo.imageUrl)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="p-2">
              <h3 className="font-heading text-xl font-bold text-brand-ink">
                {selectedDisplayTitle ?? 'Trabajo del portfolio'}
              </h3>
              {selectedWork.description && (
                <p className="mt-2 text-sm text-brand-muted">
                  {selectedWork.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
