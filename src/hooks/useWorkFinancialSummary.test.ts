import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkFinancialSummary } from './useWorkFinancialSummary';
import { workHistoryService } from '../services/workHistoryService';
import {
  WorkHistoryApiError,
  type WorkFinancialSummaryDTO,
} from '../types/workHistory';

vi.mock('../services/workHistoryService', () => ({
  workHistoryService: {
    getWorkHistory: vi.fn(),
    getFinancialSummary: vi.fn(),
  },
}));

const mockedGetFinancialSummary = vi.mocked(workHistoryService.getFinancialSummary);
const mockedGetWorkHistory = vi.mocked(workHistoryService.getWorkHistory);

const sampleSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: 8000,
  settlement: {
    netAmount: 52000,
    status: 'TRANSFERRED',
    transferredAt: '2026-11-10T14:30:00Z',
  },
  directChargeAmount: null,
  totalCharged: 60000,
};

describe('useWorkFinancialSummary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('obtiene el detalle financiero exitosamente', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(sampleSummary);
    mockedGetWorkHistory.mockResolvedValueOnce({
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
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    const { result } = renderHook(() => useWorkFinancialSummary(2045));

    expect(result.current.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.data).toEqual(sampleSummary);
    expect(result.current.serviceDetail?.clientName).toBe('Ana López');
  });

  it('maneja errores de la API', async () => {
    mockedGetFinancialSummary.mockRejectedValueOnce(
      new WorkHistoryApiError('No encontrado', 'RESOURCE_NOT_FOUND', 404),
    );

    const { result } = renderHook(() => useWorkFinancialSummary(9999));

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.error).toBe('No encontrado');
    expect(result.current.data).toBeNull();
  });
});
