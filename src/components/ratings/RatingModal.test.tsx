import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RatingModal, EMPTY_RATING_MESSAGE } from './RatingModal';

const baseProps = {
  title: 'Calificar profesional',
  contextText: 'Vas a calificar a Juan Pérez por Reparación de canaleta.',
  visibilityNotice: 'Tu reseña será pública en el perfil del profesional.',
  isSubmitting: false,
  apiError: null,
  onCancel: vi.fn(),
  onSubmit: vi.fn(),
};

describe('RatingModal (US 6/7/25)', () => {
  it('renderiza título, contexto y aviso de visibilidad', () => {
    render(<RatingModal {...baseProps} />);

    expect(screen.getByRole('dialog', { name: /calificar profesional/i })).toBeInTheDocument();
    expect(screen.getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();
    expect(screen.getByTestId('rating-visibility-notice')).toHaveTextContent(
      'Tu reseña será pública',
    );
  });

  it('rechaza el formulario completamente vacío sin llamar a onSubmit', async () => {
    const user = userEvent.setup();
    render(<RatingModal {...baseProps} />);

    await user.click(screen.getByRole('button', { name: /publicar calificación/i }));

    expect(screen.getByTestId('rating-empty-error')).toHaveTextContent(EMPTY_RATING_MESSAGE);
    expect(baseProps.onSubmit).not.toHaveBeenCalled();
  });

  it('envía solo estrellas cuando no hay reseña', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RatingModal {...baseProps} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('radio', { name: /5 estrellas/ }));
    await user.click(screen.getByRole('button', { name: /publicar calificación/i }));

    expect(onSubmit).toHaveBeenCalledWith({ rating: 5 });
  });

  it('envía solo reseña cuando no hay estrellas, con contador', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RatingModal {...baseProps} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/Reseña \(opcional\)/), 'Todo perfecto');
    expect(screen.getByTestId('rating-comment-counter')).toHaveTextContent('13/500');

    await user.click(screen.getByRole('button', { name: /publicar calificación/i }));

    expect(onSubmit).toHaveBeenCalledWith({ comment: 'Todo perfecto' });
  });

  it('envía estrellas y reseña juntas', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RatingModal {...baseProps} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('radio', { name: /4 estrellas/ }));
    await user.type(screen.getByLabelText(/Reseña \(opcional\)/), 'Muy bueno');
    await user.click(screen.getByRole('button', { name: /publicar calificación/i }));

    expect(onSubmit).toHaveBeenCalledWith({ rating: 4, comment: 'Muy bueno' });
  });

  it('cancela con Escape y llama a onCancel', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<RatingModal {...baseProps} onCancel={onCancel} />);

    await user.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalled();
  });

  it('muestra el error del backend con botón Reintentar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <RatingModal
        {...baseProps}
        onSubmit={onSubmit}
        apiError="Ya calificaste este servicio."
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Ya calificaste este servicio.');

    await user.click(screen.getByRole('radio', { name: /5 estrellas/ }));
    await user.click(screen.getByRole('button', { name: /reintentar/i }));
    expect(onSubmit).toHaveBeenCalledWith({ rating: 5 });
  });
});
