/**
 * Galería tolerante a fotos ausentes o rotas (US-4A).
 */
import { useEffect, useState } from 'react';
import type { ProfessionalServiceRequestPhoto } from '../../types/professionalSolicitud';
import { getSolicitudTitle } from '../../utils/solicitudFormat';
import { toMediaSrc } from '../../utils/mediaUrl';

export interface SolicitudPhotoGalleryProps {
  readonly photos: readonly ProfessionalServiceRequestPhoto[];
  readonly solicitudTitle: string;
}

interface SolicitudPhotoItemProps {
  readonly photo: ProfessionalServiceRequestPhoto;
  readonly alt: string;
}

function SolicitudPhotoItem({ photo, alt }: SolicitudPhotoItemProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [photo.imageUrl]);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label="No se pudo cargar la imagen"
        className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-mark bg-brand-ice px-4 text-center text-sm text-brand-muted"
      >
        <span aria-hidden="true">⚠</span>
        <span>No se pudo cargar la imagen.</span>
      </div>
    );
  }

  return (
    <img
      src={toMediaSrc(photo.imageUrl)}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className="aspect-[4/3] w-full rounded-mark border border-brand-line object-cover"
    />
  );
}

export function SolicitudPhotoGallery({
  photos,
  solicitudTitle,
}: SolicitudPhotoGalleryProps) {
  const orderedPhotos = [...photos].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );

  if (orderedPhotos.length === 0) {
    return <p className="text-sm text-brand-muted">Esta solicitud no incluye fotos.</p>;
  }

  const title = getSolicitudTitle(solicitudTitle);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {orderedPhotos.map((photo, index) => (
        <SolicitudPhotoItem
          key={`${photo.id}-${photo.imageUrl}`}
          photo={photo}
          alt={`Foto ${index + 1} de la solicitud: ${title}`}
        />
      ))}
    </div>
  );
}
