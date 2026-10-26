import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ProfessionalServiceRequestPhoto } from '../../types/professionalSolicitud';
import { SolicitudPhotoGallery } from './SolicitudPhotoGallery';

function createPhoto(
  id: string,
  displayOrder: number,
  imageUrl = `https://cdn.altoque.com/${id}.jpg`,
): ProfessionalServiceRequestPhoto {
  return { id, imageUrl, displayOrder };
}

describe('SolicitudPhotoGallery', () => {
  it('ordena una copia por displayOrder sin mutar el array original', () => {
    const photos = [
      createPhoto('tres', 2),
      createPhoto('uno', 0),
      createPhoto('dos', 1),
    ];
    const snapshot = photos.map((photo) => photo.id);

    render(
      <SolicitudPhotoGallery photos={photos} solicitudTitle="Pérdida de agua" />,
    );

    const images = screen.getAllByRole('img');
    expect(images.map((image) => image.getAttribute('src'))).toEqual([
      'https://cdn.altoque.com/uno.jpg',
      'https://cdn.altoque.com/dos.jpg',
      'https://cdn.altoque.com/tres.jpg',
    ]);
    expect(
      screen.getByRole('img', {
        name: 'Foto 1 de la solicitud: Pérdida de agua',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Foto 3 de la solicitud: Pérdida de agua',
      }),
    ).toBeInTheDocument();
    expect(photos.map((photo) => photo.id)).toEqual(snapshot);
  });

  it('usa textos alternativos con carga diferida y decodificación asíncrona', () => {
    render(
      <SolicitudPhotoGallery
        photos={[createPhoto('uno', 0)]}
        solicitudTitle="  "
      />,
    );

    const image = screen.getByRole('img', {
      name: 'Foto 1 de la solicitud: Sin título',
    });

    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
  });

  it('muestra el mensaje cuando no hay fotos y no renderiza grid', () => {
    render(<SolicitudPhotoGallery photos={[]} solicitudTitle="Solicitud" />);

    expect(
      screen.getByText('Esta solicitud no incluye fotos.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('reemplaza solo la foto rota y mantiene visibles las demás', () => {
    const photos = [
      createPhoto('uno', 0),
      createPhoto('dos', 1),
      createPhoto('tres', 2),
    ];

    render(
      <SolicitudPhotoGallery photos={photos} solicitudTitle="Solicitud" />,
    );

    fireEvent.error(
      screen.getByRole('img', {
        name: 'Foto 2 de la solicitud: Solicitud',
      }),
    );

    expect(
      screen.getByRole('img', { name: 'No se pudo cargar la imagen' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('No se pudo cargar la imagen.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Foto 1 de la solicitud: Solicitud',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Foto 3 de la solicitud: Solicitud',
      }),
    ).toBeInTheDocument();
  });

  it('mantiene el layout cuando todas las fotos fallan', () => {
    const photos = [createPhoto('uno', 0), createPhoto('dos', 1)];

    render(
      <SolicitudPhotoGallery photos={photos} solicitudTitle="Solicitud" />,
    );

    photos.forEach((photo, index) => {
      fireEvent.error(
        screen.getByRole('img', {
          name: `Foto ${index + 1} de la solicitud: Solicitud`,
        }),
      );
    });

    expect(
      screen.getAllByRole('img', { name: 'No se pudo cargar la imagen' }),
    ).toHaveLength(2);
  });

  it('resetea el error local cuando cambia imageUrl', () => {
    const photo = createPhoto('uno', 0, 'https://cdn.altoque.com/rota.jpg');

    const { rerender } = render(
      <SolicitudPhotoGallery photos={[photo]} solicitudTitle="Solicitud" />,
    );

    fireEvent.error(
      screen.getByRole('img', {
        name: 'Foto 1 de la solicitud: Solicitud',
      }),
    );

    expect(
      screen.getByRole('img', { name: 'No se pudo cargar la imagen' }),
    ).toBeInTheDocument();

    rerender(
      <SolicitudPhotoGallery
        photos={[createPhoto('uno', 0, 'https://cdn.altoque.com/nueva.jpg')]}
        solicitudTitle="Solicitud"
      />,
    );

    expect(
      screen.getByRole('img', {
        name: 'Foto 1 de la solicitud: Solicitud',
      }),
    ).toHaveAttribute('src', 'https://cdn.altoque.com/nueva.jpg');
  });
});
