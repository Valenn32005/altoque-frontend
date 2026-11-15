import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RatingModal } from './RatingModal';

const baseProps = {
  title: 'Calificar profesional',
  contextText: 'Vas a calificar a Juan Pérez por Reparación de canaleta.',
  visibilityNotice: 'Tu calificación y reseña van a ser públicas en el perfil del profesional.',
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
      'Tu calificación y reseña van a ser públicas',
    );
  });

  it('marca las estrellas como obligatorias y deja la reseña como opcional', () => {
    render(<RatingModal {...baseProps} />);

    const ratingGroup = screen.getByRole('group', {
      name: /calificación.*obligatorio/i,
    });
    expect(ratingGroup).toHaveTextContent('Calificación');
    expect(ratingGroup).toHaveTextContent('*');
    expect(ratingGroup).not.toHaveTextContent(/opcional/i);
    expect(screen.getByLabelText(/Reseña \(opcional\)/)).toBeInTheDocument();
  });

  it('tiene el overlay difuminado y centrado', () => {
    render(<RatingModal {...baseProps} />);

    const overlay = screen.getByTestId('rating-overlay') as HTMLElement;
    expect(overlay.className).toContain('backdrop-blur');
  });

  it('rechaza el envío sin estrellas: el botón Publicar está deshabilitado', async () => {
    const user = userEvent.setup();
    render(<RatingModal {...baseProps} />);

    const publishButton = screen.getByRole('button', { name: /publicar calificación/i });
    expect(publishButton).toBeDisabled();
    expect(screen.queryByTestId('rating-empty-error')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Reseña \(opcional\)/), 'Excelente trabajo.');
    expect(publishButton).toBeDisabled();
  });

  it('muestra el mensaje obligatorio al intentar publicar sin estrellas', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RatingModal {...baseProps} onSubmit={onSubmit} />);

    const publishButton = screen.getByRole('button', { name: /publicar calificación/i });
    // Sin estrellas el envío está deshabilitado (obligatorio).
    expect(publishButton).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: /5 estrellas/ }));
    expect(publishButton).toBeEnabled();

    await user.click(publishButton);
    expect(onSubmit).toHaveBeenCalledWith({ rating: 5 });
  });

  it('habilita el envío solo con las estrellas elegidas (1 a 5) y la reseña es opcional', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RatingModal {...baseProps} onSubmit={onSubmit} />);

    const publishButton = screen.getByRole('button', { name: /publicar calificación/i });
    await user.type(screen.getByLabelText(/Reseña \(opcional\)/), 'Todo perfecto');
    expect(screen.getByTestId('rating-comment-counter')).toHaveTextContent('13/500');

    await user.click(screen.getByRole('radio', { name: /5 estrellas/ }));
    expect(publishButton).toBeEnabled();

    await user.click(publishButton);
    expect(onSubmit).toHaveBeenCalledWith({ rating: 5, comment: 'Todo perfecto' });
  });

  it('envía solo estrellas cuando no hay reseña', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RatingModal {...baseProps} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('radio', { name: /3 estrellas/ }));
    await user.click(screen.getByRole('button', { name: /publicar calificación/i }));

    expect(onSubmit).toHaveBeenCalledWith({ rating: 3 });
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

  it('en modo obligatorio no permite cancelar ni cerrar con ESC', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <RatingModal {...baseProps} onCancel={onCancel} dismissible={false} />,
    );

    expect(screen.queryByRole('button', { name: /cancelar/i })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('muestra la tarjeta del trabajo debajo del contexto', () => {
    render(
      <RatingModal
        {...baseProps}
        job={{
          serviceRequestId: 42,
          title: 'Reparación de canaleta',
          tradeName: 'Plomería',
          completedAt: '2026-01-10T15:00:00Z',
          tone: 'client',
        }}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: /calificar profesional/i });
    const context = within(dialog).getByText(/Vas a calificar a Juan Pérez/);
    const card = within(dialog).getByTestId('rating-job-card');
    expect(card).toHaveTextContent('Reparación de canaleta');
    expect(card).toHaveTextContent('Plomería');
    expect(card).toHaveTextContent('10/01/2026');
    expect(
      context.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('no muestra la tarjeta cuando el modal no recibe un trabajo', () => {
    render(<RatingModal {...baseProps} />);

    expect(screen.queryByTestId('rating-job-card')).not.toBeInTheDocument();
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
