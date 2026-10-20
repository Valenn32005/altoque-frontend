import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTradesCatalog } from './useTradesCatalog';
import { authService } from '../services/authService';

vi.mock('../services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('../services/authService')>('../services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      listTrades: vi.fn(),
    },
  };
});

const mockedListTrades = vi.mocked(authService.listTrades);

describe('useTradesCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga el catálogo al montar', async () => {
    mockedListTrades.mockResolvedValueOnce([
      { code: 'gas', name: 'Gas' },
      { code: 'plomeria', name: 'Plomería' },
    ]);

    const { result } = renderHook(() => useTradesCatalog());

    expect(result.current.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current.trades).toEqual([
      { code: 'gas', name: 'Gas' },
      { code: 'plomeria', name: 'Plomería' },
    ]);
    expect(result.current.error).toBeNull();
  });

  it('marca el estado vacío cuando la respuesta no trae oficios', async () => {
    mockedListTrades.mockResolvedValueOnce([]);

    const { result } = renderHook(() => useTradesCatalog());

    await waitFor(() => {
      expect(result.current.status).toBe('empty');
    });
    expect(result.current.trades).toEqual([]);
  });

  it('expone un error de red y permite reintentar', async () => {
    mockedListTrades.mockRejectedValueOnce(new Error('Network Error'));
    mockedListTrades.mockResolvedValueOnce([{ code: 'gas', name: 'Gas' }]);

    const { result } = renderHook(() => useTradesCatalog());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error).toBe(
      'No pudimos cargar los oficios. Revisá tu conexión e intentá nuevamente.',
    );

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current.trades).toEqual([{ code: 'gas', name: 'Gas' }]);
  });

  it('trata un 500 como error del catálogo', async () => {
    mockedListTrades.mockRejectedValueOnce({ code: 'INTERNAL_ERROR', status: 500 });

    const { result } = renderHook(() => useTradesCatalog());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error).toBe(
      'No pudimos cargar los oficios. Intentá nuevamente en unos instantes.',
    );
  });
});
