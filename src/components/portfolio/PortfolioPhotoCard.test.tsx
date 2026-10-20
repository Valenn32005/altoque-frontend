import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioPhotoCard } from './PortfolioPhotoCard';
import type { PortfolioItem } from '../../types/professional';
import type { UpdatePortfolioItemRequest } from '../../types/portfolio';

const item: PortfolioItem = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Trabajo',
  description: 'Descripción',
  imageUrl: 'https://cdn.altoque.com/portfolio/trabajo.jpg',
  displayOrder: 0,
};

describe('PortfolioPhotoCard', () => {
  const onUpdate = vi.fn<
    (id: string, payload: UpdatePortfolioItemRequest) => Promise<boolean>
  >();
  const onDeleteRequest = vi.fn<(portfolioItem: PortfolioItem) => void>();
  const onMoveLeft = vi.fn<(id: string) => void>();
  const onMoveRight = vi.fn<(id: string) => void>();

  beforeEach(() => {
    vi.clearAllMocks();
    onUpdate.mockResolvedValue(true);
  });

  function renderCard(overrides: Partial<PortfolioItem> = {}) {
    const renderedItem = { ...item, ...overrides };

    return render(
      <PortfolioPhotoCard
        item={renderedItem}
        canMoveLeft
        canMoveRight
        isBusy={false}
        onUpdate={onUpdate}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );
  }

  it('muestra la imagen, el título y la descripción', () => {
    renderCard();

    expect(screen.getByRole('img', { name: 'Trabajo' })).toHaveAttribute(
      'src',
      item.imageUrl,
    );
    expect(screen.getByText('Trabajo')).toBeInTheDocument();
    expect(screen.getByText('Descripción')).toBeInTheDocument();
  });

  it('no muestra null ni cajas vacías para título o descripción ausentes', () => {
    renderCard({ title: null, description: '   ' });

    expect(screen.queryByText('null')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Trabajo del portfolio' })).toBeInTheDocument();
  });

  it('muestra el fallback cuando la imagen falla', () => {
    renderCard();

    fireEvent.error(screen.getByRole('img', { name: 'Trabajo' }));

    expect(screen.getByText('Imagen no disponible')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('edita el título y envía null para la descripción sin cambios', async () => {
    const { rerender } = renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: 'Título nuevo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(item.id, {
        title: 'Título nuevo',
        description: null,
      }),
    );
    await waitFor(() => expect(screen.queryByLabelText('Título')).not.toBeInTheDocument());

    rerender(
      <PortfolioPhotoCard
        item={{ ...item, title: 'Título nuevo' }}
        canMoveLeft
        canMoveRight
        isBusy={false}
        onUpdate={onUpdate}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );

    expect(screen.getByText('Título nuevo')).toBeInTheDocument();
  });

  it('envía cadena vacía cuando se borra la descripción', async () => {
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.change(screen.getByLabelText('Descripción'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(item.id, {
        title: null,
        description: '',
      }),
    );
  });

  it('no llama al servicio cuando no hay cambios', async () => {
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(screen.queryByLabelText('Título')).not.toBeInTheDocument());
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('muestra los contadores de los textos en edición', () => {
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    expect(screen.getByText(`${item.title?.length ?? 0}/200`)).toBeInTheDocument();
    expect(screen.getByText(`${item.description?.length ?? 0}/200`)).toBeInTheDocument();
  });

  it('emite los movimientos y la solicitud de eliminación', () => {
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: 'Mover izquierda' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mover derecha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(onMoveLeft).toHaveBeenCalledWith(item.id);
    expect(onMoveRight).toHaveBeenCalledWith(item.id);
    expect(onDeleteRequest).toHaveBeenCalledWith(item);
  });

  it('deshabilita los movimientos en los extremos', () => {
    render(
      <PortfolioPhotoCard
        item={item}
        canMoveLeft={false}
        canMoveRight={false}
        isBusy={false}
        onUpdate={onUpdate}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );

    expect(screen.getByRole('button', { name: 'Mover izquierda' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover derecha' })).toBeDisabled();
  });

  it('deshabilita las acciones mientras hay una operación en curso', () => {
    render(
      <PortfolioPhotoCard
        item={item}
        canMoveLeft
        canMoveRight
        isBusy
        onUpdate={onUpdate}
        onDeleteRequest={onDeleteRequest}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
      />,
    );

    expect(screen.getByRole('button', { name: 'Editar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover izquierda' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover derecha' })).toBeDisabled();
  });
});
