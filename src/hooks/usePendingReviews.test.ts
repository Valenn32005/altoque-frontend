import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePendingReviews } from './usePendingReviews';
import { ratingService } from '../services/ratingService';
import {
  subscribeChatStream,
  type ChatStreamEvent,
} from '../services/chatStream';
import { emitRatingSubmitted } from '../services/realtimeEvents';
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

  it('deduplica por solicitud + rol para no abrir dos veces el mismo trabajo', async () => {
    const duplicate = {
      serviceRequestId: 5,
      serviceTitle: 'Cerradura',
      role: 'CLIENT',
      targetName: 'Juan Pérez',
      closedAt: '2026-01-10T10:00:00Z',
    } as PendingReviewDto;
    mockedGetPendingReviews.mockResolvedValue([
      duplicate,
      { ...duplicate },
      { ...duplicate, role: 'PROFESSIONAL', targetName: 'Ana Gómez' },
    ]);

    const { result } = renderHook(() => usePendingReviews());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.pending).toHaveLength(2);
    expect(
      result.current.pending.filter((entry) => entry.role === 'CLIENT'),
    ).toHaveLength(1);
  });

  it('no mezcla pendientes duplicadas que llegan por SSE con la carga inicial', async () => {
    let listener: ((event: ChatStreamEvent) => void) | null = null;
    mockedSubscribeChatStream.mockImplementation(
      (next: (event: ChatStreamEvent) => void) => {
        listener = next;
        return () => {};
      },
    );
    mockedGetPendingReviews.mockResolvedValue([
      {
        serviceRequestId: 5,
        serviceTitle: 'Cerradura',
        role: 'CLIENT',
        targetName: 'Juan Pérez',
        closedAt: '2026-01-10T10:00:00Z',
      },
    ]);

    const { result } = renderHook(() => usePendingReviews());
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => {
      listener?.({
        type: 'pending-review',
        payload: {
          serviceRequestId: 5,
          serviceTitle: 'Cerradura',
          role: 'CLIENT',
          targetName: 'Juan Pérez',
        },
      });
    });

    expect(result.current.pending).toHaveLength(1);
    // El evento no trae closedAt: se conserva el de la carga inicial.
    expect(result.current.pending[0]?.closedAt).toBe('2026-01-10T10:00:00Z');
  });

  it('remove() saca sólo la pendiente del rol indicado', async () => {
    mockedGetPendingReviews.mockResolvedValue([
      {
        serviceRequestId: 5,
        serviceTitle: 'Cerradura',
        role: 'CLIENT',
        targetName: 'Juan Pérez',
        closedAt: null,
      },
      {
        serviceRequestId: 5,
        serviceTitle: 'Cerradura',
        role: 'PROFESSIONAL',
        targetName: 'Ana Gómez',
        closedAt: null,
      },
    ]);

    const { result } = renderHook(() => usePendingReviews());
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => {
      result.current.remove(5, 'CLIENT');
    });

    expect(result.current.pending).toHaveLength(1);
    expect(result.current.pending[0]?.role).toBe('PROFESSIONAL');
  });

  it('se sincroniza con el bus local cuando otra pantalla publica', async () => {
    mockedGetPendingReviews.mockResolvedValue([
      {
        serviceRequestId: 9,
        serviceTitle: 'Pintura',
        role: 'CLIENT',
        targetName: 'Ana Gómez',
        closedAt: null,
      },
    ]);

    const { result } = renderHook(() => usePendingReviews());
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => {
      emitRatingSubmitted({ serviceRequestId: 9, role: 'CLIENT' });
    });

    expect(result.current.pending).toEqual([]);
  });

  it('reconsulta al volver el foco a la pestaña', async () => {
    mockedGetPendingReviews.mockResolvedValue([]);

    const { result } = renderHook(() => usePendingReviews());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(mockedGetPendingReviews).toHaveBeenCalledTimes(1);

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    await waitFor(() => expect(mockedGetPendingReviews).toHaveBeenCalledTimes(2));
  });

  it('reconsulta al reconectar el stream SSE', async () => {
    let listener: ((event: ChatStreamEvent) => void) | null = null;
    mockedSubscribeChatStream.mockImplementation(
      (next: (event: ChatStreamEvent) => void) => {
        listener = next;
        return () => {};
      },
    );
    mockedGetPendingReviews.mockResolvedValue([]);

    const { result } = renderHook(() => usePendingReviews());
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => {
      listener?.({ type: 'connected', reconnected: true });
    });

    await waitFor(() => expect(mockedGetPendingReviews).toHaveBeenCalledTimes(2));
  });

  it('con enabled=false no consulta ni se suscribe', async () => {
    renderHook(() => usePendingReviews({ enabled: false }));

    await waitFor(() => expect(mockedGetPendingReviews).not.toHaveBeenCalled());
    expect(mockedSubscribeChatStream).not.toHaveBeenCalled();
  });
});
