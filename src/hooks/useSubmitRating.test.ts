import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSubmitRating } from './useSubmitRating';
import { ratingService } from '../services/ratingService';
import type { ReviewCreatedResponse } from '../types/rating';

vi.mock('../services/ratingService', () => ({
  ratingService: {
    submitServiceReview: vi.fn(),
    submitClientReview: vi.fn(),
    submitCommunityReview: vi.fn(),
  },
}));

const mockedSubmitService = vi.mocked(ratingService.submitServiceReview);
const mockedSubmitClient = vi.mocked(ratingService.submitClientReview);
const mockedSubmitCommunity = vi.mocked(ratingService.submitCommunityReview);

const created: ReviewCreatedResponse = {
  reviewId: '12',
  rating: 5,
  comment: 'Excelente',
  createdAt: '2026-01-01T00:00:00Z',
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

describe('useSubmitRating (US 6/7/25)', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('delega en la variante service y expone la reseña creada', async () => {
    mockedSubmitService.mockResolvedValue(created);
    const { result } = renderHook(() => useSubmitRating());

    await act(async () => {
      const review = await result.current.submit('service', 7, { rating: 5 });
      expect(review).toEqual(created);
    });

    expect(mockedSubmitService).toHaveBeenCalledWith(7, { rating: 5 });
    expect(result.current.status).toBe('success');
    expect(result.current.error).toBeNull();
  });

  it('delega en las variantes client y community', async () => {
    mockedSubmitClient.mockResolvedValue(created);
    mockedSubmitCommunity.mockResolvedValue(created);
    const { result } = renderHook(() => useSubmitRating());

    await act(async () => {
      await result.current.submit('client', 8, { rating: 4 });
      await result.current.submit('community', 8, { rating: 3, comment: 'Para colegas' });
    });

    expect(mockedSubmitClient).toHaveBeenCalledWith(8, { rating: 4 });
    expect(mockedSubmitCommunity).toHaveBeenCalledWith(8, { rating: 3, comment: 'Para colegas' });
  });

  it('expone el error del backend sin lanzar', async () => {
    mockedSubmitService.mockRejectedValue(
      new Error('Ya calificaste este servicio.'),
    );
    const { result } = renderHook(() => useSubmitRating());

    await act(async () => {
      const review = await result.current.submit('service', 9, { rating: 3 });
      expect(review).toBeNull();
    });

    expect(result.current.status).toBe('error');
    expect(result.current.error?.message).toBe('Ya calificaste este servicio.');
  });

  it('ignora un segundo envío concurrente', async () => {
    let resolveFirst!: (value: ReviewCreatedResponse) => void;
    mockedSubmitService.mockImplementation(
      () =>
        new Promise<ReviewCreatedResponse>((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const { result } = renderHook(() => useSubmitRating());

    await act(async () => {
      const first = result.current.submit('service', 10, { rating: 5 });
      const second = await result.current.submit('service', 10, { rating: 1 });
      expect(second).toBeNull();
      resolveFirst(created);
      await first;
    });

    expect(mockedSubmitService).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.status).toBe('success'));
  });

  it('reset limpia el estado', async () => {
    mockedSubmitService.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useSubmitRating());

    await act(async () => {
      await result.current.submit('service', 11, { rating: 2 });
    });
    expect(result.current.status).toBe('error');

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
  });
});
