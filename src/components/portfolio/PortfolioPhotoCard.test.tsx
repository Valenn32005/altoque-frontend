import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioPhotoCard } from './PortfolioPhotoCard';
import type { PortfolioPhoto } from '../../types/professional';

const photo: PortfolioPhoto = {
  id: '11111111-1111-4111-8111-111111111111',
  imageUrl: 'https://cdn.altoque.com/portfolio/trabajo.jpg',
  displayOrder: 0,
};

describe('PortfolioPhotoCard', () => {
  const onDeleteRequest = vi.fn<(targetPhoto: PortfolioPhoto) => void>();
  const onMoveLeft = vi.fn<(id: string) => void>();
  const onMoveRight = vi.fn<(id: string) => void>();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  function renderCard(overrides: Partial<PortfolioPhoto> = {}) {
    const renderedPhoto = { ...photo, ...overrides };

    return render(
      <PortfolioPhotoCard
        photo={renderedPhoto}
        workTitle="Trabajo"
        position={1}
        canMoveLeft
        canMoveRight
        isBusy={false}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );
  }

  it('muestra la imagen, la posición y el título del trabajo en el alt', () => {
    renderCard();

    expect(screen.getByRole('img', { name: 'Trabajo - foto 1' })).toHaveAttribute(
      'src',
      photo.imageUrl,
    );
    expect(screen.getByText('Foto 1')).toBeInTheDocument();
  });

  it('usa un alt genérico cuando el trabajo no tiene título', () => {
    render(
      <PortfolioPhotoCard
        photo={photo}
        workTitle={null}
        position={2}
        canMoveLeft
        canMoveRight
        isBusy={false}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );

    expect(
      screen.getByRole('img', { name: 'Trabajo del portfolio - foto 2' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });

  it('muestra el fallback cuando la imagen falla', () => {
    renderCard();

    fireEvent.error(screen.getByRole('img', { name: 'Trabajo - foto 1' }));

    expect(screen.getByText('Imagen no disponible')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('emite los movimientos y la solicitud de eliminación', () => {
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Mover foto a la izquierda' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mover foto a la derecha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar foto' }));

    expect(onMoveLeft).toHaveBeenCalledWith(photo.id);
    expect(onMoveRight).toHaveBeenCalledWith(photo.id);
    expect(onDeleteRequest).toHaveBeenCalledWith(photo);
  });

  it('deshabilita los movimientos en los extremos', () => {
    render(
      <PortfolioPhotoCard
        photo={photo}
        workTitle="Trabajo"
        position={1}
        canMoveLeft={false}
        canMoveRight={false}
        isBusy={false}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );

    expect(screen.getByRole('button', { name: 'Mover foto a la izquierda' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover foto a la derecha' })).toBeDisabled();
  });

  it('deshabilita las acciones mientras hay una operación en curso', () => {
    render(
      <PortfolioPhotoCard
        photo={photo}
        workTitle="Trabajo"
        position={1}
        canMoveLeft
        canMoveRight
        isBusy
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );

    expect(screen.getByRole('button', { name: 'Eliminar foto' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover foto a la izquierda' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover foto a la derecha' })).toBeDisabled();
  });
});
