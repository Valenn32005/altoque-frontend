import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkHistory } from './useWorkHistory';
import { workHistoryService } from '../services/workHistoryService';
import {
  WorkHistoryApiError,
  type DatePeriodFilter,
  type PagedProfessionalWorkHistoryDTO,
} from '../types/workHistory';

vi.mock('../services/workHistoryService', () => ({
  workHistoryService: {
    getWorkHistory: vi.fn(),
    getFinancialSummary: vi.fn(),
  },
}));

const mockedGetWorkHistory = vi.mocked(workHistoryService.getWorkHistory);

const completedPage: PagedProfessionalWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2045,
      title: 'Cambio de válvula de agua',
      description: 'Reemplazo de válvula y ajuste de presión.',
      clientName: 'Ana López',
      status: 'COMPLETED',
      workDate: '2026-11-10',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2038,
      title: 'Destapación de pileta',
      description: 'Limpieza de sifón y desobstrucción del desagüe.',
      clientName: 'Diego Pérez',
      status: 'COMPLETED',
      workDate: '2026-11-08',
      hasFinancialSummary: true,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

describe('useWorkHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetWorkHistory.mockResolvedValue(completedPage);
  });

  it('carga únicamente los trabajos completados con una única consulta', async () => {
    const { result } = renderHook(() => useWorkHistory());

    expect(result.current.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.items).toEqual(completedPage.content);
    expect(result.current.counts).toEqual({ completed: 2 });
    expect(result.current.totalElements).toBe(2);

    // Sin pestañas: una sola consulta por carga, sin filtro de estado
    // (Enmienda 2: el backend lista los terminados COMPLETED + CLOSED).
    expect(mockedGetWorkHistory).toHaveBeenCalledTimes(1);
    expect(mockedGetWorkHistory).toHaveBeenCalledWith(
      expect.objectContaining({ page: 0 }),
    );
    expect(mockedGetWorkHistory.mock.calls[0][0]).not.toHaveProperty('status');
    expect('activeTab' in result.current).toBe(false);
  });

  it('aplica el filtro por período inicial cuando se proporciona', async () => {
    const initialPeriod: DatePeriodFilter = {
      type: 'custom_range',
      from: '2026-10-01',
      to: '2026-10-31',
      label: '1 oct – 31 oct 2026',
    };

    renderHook(() => useWorkHistory(initialPeriod));

    await waitFor(() => {
      expect(mockedGetWorkHistory).toHaveBeenCalledWith(
        expect.objectContaining({
          from: '2026-10-01',
          to: '2026-10-31',
        }),
      );
    });
  });

  it('reinicia la paginación y vuelve a consultar al cambiar el período', async () => {
    const { result } = renderHook(() => useWorkHistory());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.setPage(2);
    });

    await waitFor(() => {
      expect(mockedGetWorkHistory).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });

    const customPeriod: DatePeriodFilter = {
      type: 'custom_range',
      from: '2026-10-01',
      to: '2026-10-31',
      label: '1 oct – 31 oct 2026',
    };

    act(() => {
      result.current.setPeriodFilter(customPeriod);
    });

    await waitFor(() => {
      expect(result.current.periodFilter).toEqual(customPeriod);
    });

    expect(mockedGetWorkHistory).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 0,
        from: '2026-10-01',
        to: '2026-10-31',
      }),
    );
  });

  it('gestiona errores de red y permite reintentar', async () => {
    mockedGetWorkHistory.mockRejectedValueOnce(
      new WorkHistoryApiError('Error de red', 'NETWORK_ERROR', undefined, true),
    );

    const { result } = renderHook(() => useWorkHistory());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.error).toBe('Error de red');

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.items).toEqual(completedPage.content);
  });
});
