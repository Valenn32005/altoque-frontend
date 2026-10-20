import { useState } from 'react';
import { ImageOff, X } from 'lucide-react';
import type { PortfolioItem } from '../../types/professional';

export interface PortfolioGalleryProps {
  portfolio: readonly PortfolioItem[];
}

interface PortfolioThumbnailProps {
  item: PortfolioItem;
  onOpen: (item: PortfolioItem) => void;
}

function getDisplayTitle(title: string | null): string | null {
  return title?.trim() || null;
}

function PortfolioThumbnail({ item, onOpen }: PortfolioThumbnailProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const displayTitle = getDisplayTitle(item.title);

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="group overflow-hidden rounded-mark border border-brand-line bg-brand-ice text-left focus:outline-none focus:ring-2 focus:ring-brand-blue"
      aria-label={`Ver proyecto ${displayTitle ?? 'sin título'}`}
    >
      <div className="aspect-[4/3] w-full overflow-hidden">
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
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>

      <div className="p-3">
        {displayTitle && (
          <p className="text-sm font-semibold text-brand-ink">{displayTitle}</p>
        )}
        {item.description && (
          <p className="mt-1 line-clamp-2 text-xs text-brand-muted">{item.description}</p>
        )}
      </div>
    </button>
  );
}

export function PortfolioGallery({ portfolio }: PortfolioGalleryProps) {
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const orderedPortfolio = [...portfolio].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const selectedDisplayTitle = selectedItem ? getDisplayTitle(selectedItem.title) : null;

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-brand-ink">Trabajos previos</h2>

      {orderedPortfolio.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-mark bg-brand-ice px-4 py-8 text-center">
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
          {orderedPortfolio.map((item) => (
            <PortfolioThumbnail key={item.id} item={item} onOpen={setSelectedItem} />
          ))}
        </div>
      )}

      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Proyecto ${selectedDisplayTitle ?? 'sin título'}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedItem(null);
            }
          }}
        >
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-card bg-white p-4 shadow-xl">
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label="Cerrar imagen ampliada"
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-brand-ink shadow hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <img
              src={selectedItem.imageUrl}
              alt={selectedDisplayTitle ?? 'Trabajo del portfolio'}
              className="max-h-[60vh] w-full rounded-mark object-contain"
            />

            <div className="p-2">
              <h3 className="font-heading text-xl font-bold text-brand-ink">
                {selectedDisplayTitle ?? 'Trabajo del portfolio'}
              </h3>
              {selectedItem.description && (
                <p className="mt-2 text-sm text-brand-muted">{selectedItem.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
