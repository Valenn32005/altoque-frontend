import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfessionalClientRatingActions } from './ProfessionalClientRatingActions';
import { ratingService } from '../../services/ratingService';
import type { PendingReviewDto } from '../../types/rating';

vi.mock('../../services/ratingService', () => ({
  ratingService: {
    getClientReviewStatus: vi.fn(),
    getCommunityReviewStatus: vi.fn(),
    submitClientReview: vi.fn(),
    submitCommunityReview: vi.fn(),
  },
}));

vi.mock('../../hooks/usePendingReviews', () => {
  const pending: PendingReviewDto[] = [];
  return {
    usePendingReviews: () => ({
      pending,
      status: 'success' as const,
      reload: vi.fn(),
      remove: vi.fn(),
    }),
  };
});

vi.mock('../../hooks/useSubmitRating', () => ({
  useSubmitRating: () => ({
    submit: vi.fn(),
    status: 'idle' as const,
    error: null,
    reset: vi.fn(),
  }),
}));

const mockedGetClientReviewStatus = vi.mocked(
  ratingService.getClientReviewStatus,
);

describe('ProfessionalClientRatingActions (US 7)', () => {
  beforeEach(() => {
    mockedGetClientReviewStatus.mockReset();
    mockedGetClientReviewStatus.mockResolvedValue({
      alreadyRated: false,
      reviewId: null,
      rating: null,
      comment: null,
      createdAt: null,
      clientName: 'Ana Gómez',
    });
  });

  it('marca las estrellas como obligatorias y la reseña como opcional al profesional', async () => {
    const user = userEvent.setup();
    render(
      <ProfessionalClientRatingActions
        serviceRequestId={1}
        serviceRequestStatus="COMPLETED"
        serviceRequestTitle="Cambio de tablero"
        serviceTradeName="Electricidad"
        serviceCompletedAt="2026-01-10T15:00:00Z"
        clientName="Ana Gómez"
      />,
    );

    await user.click(
      screen.getByRole('button', { name: /calificar cliente/i }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('group', { name: /calificación.*obligatorio/i }),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Reseña \(opcional\)/)).toBeInTheDocument();
    const jobCard = within(dialog).getByTestId('rating-job-card');
    expect(jobCard).toHaveTextContent('Cambio de tablero');
    expect(jobCard).toHaveTextContent('Electricidad');
    expect(jobCard).toHaveTextContent('10/01/2026');
  });

  it('mantiene la tarjeta con sólo el título cuando faltan los datos opcionales', async () => {
    const user = userEvent.setup();
    render(
      <ProfessionalClientRatingActions
        serviceRequestId={1}
        serviceRequestStatus="COMPLETED"
        serviceRequestTitle="Cambio de tablero"
        clientName="Ana Gómez"
      />,
    );

    await user.click(screen.getByRole('button', { name: /calificar cliente/i }));

    const dialog = await screen.findByRole('dialog');
    const jobCard = within(dialog).getByTestId('rating-job-card');
    expect(jobCard).toHaveTextContent('Cambio de tablero');
    expect(jobCard).not.toHaveTextContent(/undefined|null|Fecha no disponible/i);
  });
});
