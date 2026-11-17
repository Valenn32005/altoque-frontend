import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ClientReputationBlock } from './ClientReputationBlock';
import { ratingService } from '../../services/ratingService';
import type { CommunityReviewsResponse } from '../../types/rating';

vi.mock('../../services/ratingService', () => ({
  ratingService: {
    getClientCommunityReviews: vi.fn(),
  },
}));

const mockedFeed = vi.mocked(ratingService.getClientCommunityReviews);

const feed: CommunityReviewsResponse = {
  clientId: 1001,
  clientName: 'Mariana Gómez',
  ratingSummary: {
    averageRating: 3,
    totalReviews: 2,
    hasReviews: true,
    ratingDistribution: [
      { rating: 5, count: 0 },
      { rating: 4, count: 1 },
      { rating: 3, count: 0 },
      { rating: 2, count: 1 },
      { rating: 1, count: 0 },
    ],
  },
  comentarios: [
    {
      reviewId: 44,
      rating: 2,
      comment: 'Comentario interno para colegas.',
      createdAt: '2026-01-15T10:00:00Z',
      professionalName: 'Profesional Demo',
    },
  ],
};

describe('ClientReputationBlock (US 25)', () => {
  it('no renderiza nada sin clientId', () => {
    const { container } = render(<ClientReputationBlock clientId={null} />);

    expect(container).toBeEmptyDOMElement();
    expect(mockedFeed).not.toHaveBeenCalled();
  });

  it('carga y muestra promedio combinado, distribución y comentarios', async () => {
    mockedFeed.mockResolvedValue(feed);
    render(<ClientReputationBlock clientId={1001} />);

    await waitFor(() => {
      expect(screen.getByTestId('client-reputation-content')).toBeInTheDocument();
    });

    expect(screen.getByText('3,0')).toBeInTheDocument();
    expect(mockedFeed).toHaveBeenCalledWith(1001);
    expect(screen.getByTestId('client-community-comments').children.length).toBe(1);
    expect(screen.getByText('Comentario interno para colegas.')).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay comentarios de colegas', async () => {
    mockedFeed.mockResolvedValue({
      ...feed,
      comentarios: [],
    });
    render(<ClientReputationBlock clientId={1001} />);

    await waitFor(() => {
      expect(screen.getByTestId('client-community-empty')).toHaveTextContent(
        'Todavía no hay comentarios de otros profesionales',
      );
    });
  });

  it('muestra el error y permite reintentar', async () => {
    mockedFeed.mockRejectedValue(new Error('No tenés permiso'));
    render(<ClientReputationBlock clientId={1001} />);

    await waitFor(() => {
      expect(screen.getByTestId('client-reputation-error')).toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('No tenés permiso');

    mockedFeed.mockResolvedValue(feed);
    await userEvent.click(screen.getByRole('button', { name: /reintentar/i }));

    await waitFor(() => {
      expect(screen.getByTestId('client-reputation-content')).toBeInTheDocument();
    });
    expect(mockedFeed).toHaveBeenCalledTimes(2);
  });

  it('no explota cuando el backend devuelve ratingDistribution null sin reseñas', async () => {
    mockedFeed.mockResolvedValue({
      ...feed,
      ratingSummary: { averageRating: null, totalReviews: 0, hasReviews: false, ratingDistribution: null },
      comentarios: [],
    });

    render(<ClientReputationBlock clientId={1001} />);

    await waitFor(() => {
      expect(screen.getByTestId('client-reputation-content')).toBeInTheDocument();
    });
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText(/0 calificaciones/)).toBeInTheDocument();
    expect(screen.getByLabelText('Distribución de calificaciones')).toBeEmptyDOMElement();
    expect(screen.getByTestId('client-community-empty')).toBeInTheDocument();
  });
});
