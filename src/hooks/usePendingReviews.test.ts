import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePendingReviews } from './usePendingReviews';
import { ratingService } from '../services/ratingService';
import { subscribeChatStream } from '../services/chatStream';
import type { PendingReviewDto } from '../types/rating';

vi.mock('../services/ratingService', () => ({
  ratingService: {
    getPendingReviews: vi.fn(),
  },
}));

vi.mock('../services/chatStream', () => ({
  subscribeChatStream: vi.fn(() => () => {}),
}));

const mockedGetPendingReviews = vi.mocked(ratingService.getPendingReviews);
const mockedSubscribeChatStream = vi.mocked(subscribeChatStream);

describe('usePendingReviews (US 6/7/25)', () => {
  beforeEach(() => {
    mockedGetPendingReviews.mockReset();
    mockedSubscribeChatStream.mockReset();
    mockedSubscribeChatStream.mockImplementation(() => () => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('carga las pendientes del usuario autenticado al montar', async () => {
    const pending: PendingReviewDto[] = [
      {
        serviceRequestId: 5,
        serviceTitle: 'Cerradura de puerta',
        role: 'CLIENT',
        targetName: 'Juan Pérez',
        closedAt: '2026-01-10T10:00:00Z',
      },
    ];
    mockedGetPendingReviews.mockResolvedValue(pending);

    const { result } = renderHook(() => usePendingReviews());

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.pending).toEqual(pending);
  });

  it('expone error cuando falla la carga', async () => {
    mockedGetPendingReviews.mockRejectedValue(new Error('Network Error'));

    const { result } = renderHook(() => usePendingReviews());

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.pending).toEqual([]);
  });

  it('reordena las pendientes de forma cronológica', async () => {
    const pending = [
      {
        serviceRequestId: 9,
        serviceTitle: 'Pintura',
        role: 'PROFESSIONAL',
        targetName: 'Ana Gómez',
        closedAt: '2026-02-01T10:00:00Z',
      },
      {
        serviceRequestId: 3,
        serviceTitle: 'Plomería',
        role: 'PROFESSIONAL',
        targetName: 'Luis Pérez',
        closedAt: '2026-01-01T10:00:00Z',
      },
    ] as PendingReviewDto[];
    mockedGetPendingReviews.mockResolvedValue(pending);

    const { result } = renderHook(() => usePendingReviews());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.pending[0]?.serviceRequestId).toBe(3);
    expect(result.current.pending[1]?.serviceRequestId).toBe(9);
  });

  it('se suscribe al stream y maneja rating-submitted para limpiar', async () => {
    mockedGetPendingReviews.mockResolvedValue([]);
    mockedSubscribeChatStream.mockImplementation(
      (listener: (event: import('../services/chatStream').ChatStreamEvent) => void) => {
        listener({
          type: 'rating-submitted',
          payload: { serviceRequestId: 7, role: 'CLIENT' },
        });
        return () => {};
      },
    );

    const { result } = renderHook(() => usePendingReviews());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.pending).toEqual([]);
  });
});
