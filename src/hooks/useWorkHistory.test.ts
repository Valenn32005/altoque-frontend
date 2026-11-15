import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkHistory } from './useWorkHistory';
import { workHistoryService } from '../services/workHistoryService';
import { WorkHistoryApiError, type PagedProfessionalWorkHistoryDTO } from '../types/workHistory';

vi.mock('../services/workHistoryService', () => ({
  workHistoryService: {
    getWorkHistory: vi.fn(),
    getFinancialSummary: vi.fn(),
  },
}));

const mockedGetWorkHistory = vi.mocked(workHistoryService.getWorkHistory);

const hiredPage: PagedProfessionalWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2072,
      title: 'Instalación de grifería',
      description: 'Colocación de grifería monocomando en cocina.',
      clientName: 'Martín Ríos',
      status: 'HIRED',
      workDate: '2026-11-13',
      hasFinancialSummary: true,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 1,
  totalPages: 1,
};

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
  });

  it('inicia en estado de carga y carga trabajos en curso por defecto', async () => {
    mockedGetWorkHistory.mockImplementation(async (params) => {
      if (params?.status === 'HIRED') return hiredPage;
      if (params?.status === 'COMPLETED') return completedPage;
      return hiredPage;
    });

    const { result } = renderHook(() => useWorkHistory());

    expect(result.current.status).toBe('loading');
    expect(result.current.activeTab).toBe('HIRED');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.items).toEqual(hiredPage.content);
    expect(result.current.counts).toEqual({ hired: 1, completed: 2 });
  });

  it('permite conmutar a la pestaña de completados', async () => {
    mockedGetWorkHistory.mockImplementation(async (params) => {
      if (params?.status === 'HIRED') return hiredPage;
      if (params?.status === 'COMPLETED') return completedPage;
      return completedPage;
    });

    const { result } = renderHook(() => useWorkHistory());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.setActiveTab('COMPLETED');
    });

    await waitFor(() => {
      expect(result.current.activeTab).toBe('COMPLETED');
      expect(result.current.items).toEqual(completedPage.content);
    });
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

    // Ahora simular que el reintento es exitoso
    mockedGetWorkHistory.mockImplementation(async (params) => {
      if (params?.status === 'HIRED') return hiredPage;
      return completedPage;
    });

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.items).toEqual(hiredPage.content);
  });
});
