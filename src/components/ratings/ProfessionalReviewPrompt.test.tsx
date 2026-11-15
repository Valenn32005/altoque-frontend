import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfessionalReviewPrompt } from './ProfessionalReviewPrompt';
import { resetRatingPromptSession } from './ratingPromptSuppression';
import { ratingService } from '../../services/ratingService';
import { RatingApiError } from '../../types/rating';

vi.mock('../../services/ratingService', () => ({
  ratingService: {
    getClientReviewStatus: vi.fn(),
    submitClientReview: vi.fn(),
  },
}));

const mockedGetClientReviewStatus = vi.mocked(
  ratingService.getClientReviewStatus,
);
const mockedSubmitClientReview = vi.mocked(ratingService.submitClientReview);

const reviewCreated = {
  reviewId: 'client-9',
  rating: 5,
  comment: null,
  createdAt: '2026-01-11T10:00:00Z',
  resumen: {
    averageRating: 5,
    totalReviews: 1,
    hasReviews: true,
    ratingDistribution: [
      { rating: 5, count: 1 },
      { rating: 4, count: 0 },
      { rating: 3, count: 0 },
      { rating: 2, count: 0 },
      { rating: 1, count: 0 },
    ],
  },
};

function renderPrompt(
  onClose = vi.fn(),
  overrides: {
    readonly tradeName?: string | null;
    readonly completedAt?: string | null;
  } = {},
) {
  render(
    <ProfessionalReviewPrompt
      serviceRequestId={9}
      serviceTitle="Trabajo aceptado"
      tradeName={overrides.tradeName}
      completedAt={overrides.completedAt}
      clientName="Ana Martínez"
      onClose={onClose}
    />,
  );
  return onClose;
}

describe('ProfessionalReviewPrompt (US 7)', () => {
  beforeEach(() => {
    resetRatingPromptSession();
    mockedGetClientReviewStatus.mockReset();
    mockedSubmitClientReview.mockReset();
    mockedGetClientReviewStatus.mockResolvedValue({
      alreadyRated: false,
      reviewId: null,
      rating: null,
      comment: null,
      createdAt: null,
      clientName: 'Ana Martínez',
    });
    mockedSubmitClientReview.mockResolvedValue(reviewCreated);
  });

  it('abre el modal al finalizar el trabajo con las estrellas obligatorias', async () => {
    renderPrompt();

    const dialog = await screen.findByRole('dialog', { name: /calificar cliente/i });
    expect(within(dialog).getByText(/Vas a calificar a Ana Martínez/)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('group', { name: /calificación.*obligatorio/i }),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Reseña \(opcional\)/)).toBeInTheDocument();
    expect(mockedGetClientReviewStatus).toHaveBeenCalledWith(9);
  });

  it('muestra la tarjeta con el trabajo, el oficio y la fecha de finalización', async () => {
    renderPrompt(vi.fn(), {
      tradeName: 'Electricidad',
      completedAt: '2026-01-10T15:00:00Z',
    });

    const dialog = await screen.findByRole('dialog', { name: /calificar cliente/i });
    const jobCard = within(dialog).getByTestId('rating-job-card');
    expect(jobCard).toHaveTextContent('Trabajo aceptado');
    expect(jobCard).toHaveTextContent('Electricidad');
    expect(jobCard).toHaveTextContent('#9');
    expect(jobCard).toHaveTextContent('10/01/2026');
  });

  it('permite omitir el modal sin publicar la reseña', async () => {
    const user = userEvent.setup();
    const onClose = renderPrompt();
    const dialog = await screen.findByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: /omitir por ahora/i }),
    );

    expect(onClose).toHaveBeenCalled();
    expect(mockedSubmitClientReview).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('publica la calificación del cliente y se cierra', async () => {
    const user = userEvent.setup();
    const onClose = renderPrompt();
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('radio', { name: /5 estrellas/i }));
    await user.click(
      within(dialog).getByRole('button', { name: /publicar reseña/i }),
    );

    await waitFor(() => {
      expect(mockedSubmitClientReview).toHaveBeenCalledWith(9, { rating: 5 });
      expect(onClose).toHaveBeenCalled();
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no abre el modal si el cliente ya fue calificado', async () => {
    const onClose = vi.fn();
    mockedGetClientReviewStatus.mockResolvedValue({
      alreadyRated: true,
      reviewId: 'client-9',
      rating: 5,
      comment: null,
      createdAt: '2026-01-11T10:00:00Z',
      clientName: 'Ana Martínez',
    });

    renderPrompt(onClose);

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('si falla la consulta de estado igual permite calificar', async () => {
    mockedGetClientReviewStatus.mockRejectedValue(new Error('Network Error'));

    renderPrompt();

    expect(
      await screen.findByRole('dialog', { name: /calificar cliente/i }),
    ).toBeInTheDocument();
  });

  it('se cierra si el backend responde duplicado', async () => {
    const user = userEvent.setup();
    const onClose = renderPrompt();
    const dialog = await screen.findByRole('dialog');
    mockedSubmitClientReview.mockRejectedValue(
      new RatingApiError('Ya calificaste este servicio.', 'DUPLICATE', 409),
    );

    await user.click(within(dialog).getByRole('radio', { name: /4 estrellas/i }));
    await user.click(
      within(dialog).getByRole('button', { name: /publicar reseña/i }),
    );

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
