import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quotationService } from '../services/quotationService';
import { useProfessionalQuotations } from './useProfessionalQuotations';

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listMyQuotations: vi.fn(),
  },
}));

const mockListMyQuotations = vi.mocked(quotationService.listMyQuotations);

const samplePagedData = {
  content: [
    {
      id: 101,
      amount: 15000,
      estimatedMinutes: 120,
      status: 'SENT' as const,
      createdAt: '2026-10-31T12:00:00Z',
      serviceRequest: {
        id: 45,
        title: 'Reparación cocina',
        status: 'IN_QUOTATION',
      },
      client: {
        id: 12,
        fullName: 'Juan Pérez',
      },
    },
  ],
  page: 0,
  size: 10,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
  hasNext: false,
};

describe('useProfessionalQuotations (US 23)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inicia cargando y obtiene cotizaciones exitosamente', async () => {
    mockListMyQuotations.mockResolvedValueOnce(samplePagedData);

    const { result } = renderHook(() => useProfessionalQuotations());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.quotations).toHaveLength(1);
    expect(result.current.quotations[0].id).toBe(101);
    expect(result.current.error).toBeNull();
    expect(mockListMyQuotations).toHaveBeenCalledWith({
      status: undefined,
      page: 0,
      size: 10,
    });
  });

  it('actualiza el filtro y resetea la página a 0', async () => {
    mockListMyQuotations.mockResolvedValue(samplePagedData);

    const { result } = renderHook(() =>
      useProfessionalQuotations({ initialPage: 2 }),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.setFilter('ACCEPTED');
    });

    await waitFor(() => {
      expect(mockListMyQuotations).toHaveBeenCalledWith({
        status: 'ACCEPTED',
        page: 0,
        size: 10,
      });
    });

    expect(result.current.filter).toBe('ACCEPTED');
  });

  it('maneja errores al fallar la petición', async () => {
    mockListMyQuotations.mockRejectedValueOnce(
      new Error('Error de conexión con el servidor'),
    );

    const { result } = renderHook(() => useProfessionalQuotations());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Error de conexión con el servidor');
    expect(result.current.quotations).toHaveLength(0);
  });
});
