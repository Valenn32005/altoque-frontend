import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useClientWorkHistory } from './useClientWorkHistory';
import { clientWorkHistoryService } from '../services/clientWorkHistoryService';
import {
  ClientWorkHistoryApiError,
  type PagedClientWorkHistoryDTO,
} from '../types/clientWorkHistory';

vi.mock('../services/clientWorkHistoryService', () => ({
  clientWorkHistoryService: {
    getWorkHistory: vi.fn(),
  },
}));

const mockedGetWorkHistory = vi.mocked(clientWorkHistoryService.getWorkHistory);

const firstPage: PagedClientWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2075,
      title: 'Instalación de estantería',
      description: 'Armado y fijación de estantería en living.',
      professionalName: 'Carolina Díaz',
      status: 'COMPLETED',
      workDate: '2026-11-12',
      paymentId: 890,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 2,
};

const secondPage: PagedClientWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2072,
      title: 'Fuga de agua en cocina',
      description: 'Reparación de caño y revisión de canillas.',
      professionalName: 'Carlos Gómez',
      status: 'COMPLETED',
      workDate: '2026-11-08',
      paymentId: 881,
    },
  ],
  page: 1,
  size: 20,
  totalElements: 2,
  totalPages: 2,
};

describe('useClientWorkHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inicia en estado de carga y carga la página 0 sin filtro de fechas (todo el historial)', async () => {
    mockedGetWorkHistory.mockResolvedValueOnce(firstPage);

    const { result } = renderHook(() => useClientWorkHistory());

    expect(result.current.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.items).toEqual(firstPage.content);
    expect(result.current.totalElements).toBe(2);
    expect(result.current.totalPages).toBe(2);
    expect(mockedGetWorkHistory).toHaveBeenCalledWith(
      expect.objectContaining({ page: 0, size: 20 }),
    );
    // Por defecto se muestra el historial completo: sin from/to ni status.
    const callParams = mockedGetWorkHistory.mock.calls[0][0];
    expect(callParams?.from).toBeUndefined();
    expect(callParams?.to).toBeUndefined();
    expect(callParams).not.toHaveProperty('status');
  });

  it('permite avanzar de página conservando el filtro de período', async () => {
    mockedGetWorkHistory
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage);

    const { result } = renderHook(() => useClientWorkHistory());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.setPage(1);
    });

    await waitFor(() => {
      expect(result.current.items).toEqual(secondPage.content);
    });

    expect(mockedGetWorkHistory).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, size: 20 }),
    );
  });

  it('reinicia la página a 0 y refetcha al cambiar el filtro de período', async () => {
    mockedGetWorkHistory
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce({
        ...firstPage,
        content: [],
        totalElements: 0,
        totalPages: 1,
      });

    const { result } = renderHook(() => useClientWorkHistory());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.setPage(1);
    });

    await waitFor(() => {
      expect(result.current.page).toBe(1);
    });

    act(() => {
      result.current.setPeriodFilter({
        type: 'custom_range',
        from: '2026-10-01',
        to: '2026-10-31',
        label: '1 oct – 31 oct 2026',
      });
    });

    await waitFor(() => {
      expect(result.current.periodFilter.from).toBe('2026-10-01');
      expect(result.current.page).toBe(0);
    });

    expect(mockedGetWorkHistory).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, from: '2026-10-01', to: '2026-10-31' }),
    );
  });

  it('gestiona errores de red y permite reintentar', async () => {
    mockedGetWorkHistory.mockRejectedValueOnce(
      new ClientWorkHistoryApiError('Error de red', 'NETWORK_ERROR', undefined, true),
    );

    const { result } = renderHook(() => useClientWorkHistory());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.error).toBe('Error de red');

    mockedGetWorkHistory.mockResolvedValueOnce(firstPage);

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.items).toEqual(firstPage.content);
  });
});
