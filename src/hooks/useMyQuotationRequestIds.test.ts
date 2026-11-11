import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quotationService } from '../services/quotationService';
import type {
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationSummary,
} from '../types/quotation';
import { useMyQuotationRequestIds } from './useMyQuotationRequestIds';

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listMyQuotations: vi.fn(),
  },
}));

const mockedListMyQuotations = vi.mocked(quotationService.listMyQuotations);

function quotation(
  id: number,
  serviceRequestId: number
): ProfessionalQuotationSummary {
  return {
    id,
    amount: 15000,
    estimatedMinutes: 120,
    status: 'SENT',
    createdAt: '2026-11-01T12:00:00Z',
    serviceRequest: {
      id: serviceRequestId,
      title: `Solicitud ${serviceRequestId}`,
      status: 'OPEN',
    },
    client: {
      id: 33,
      fullName: 'Cliente',
    },
  };
}

function quotationPage(
  content: readonly ProfessionalQuotationSummary[]
): PagedProfessionalQuotationSummary {
  return {
    content,
    page: 0,
    size: 100,
    totalElements: content.length,
    totalPages: 1,
    isLast: true,
    hasNext: false,
  };
}

describe('useMyQuotationRequestIds', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedListMyQuotations.mockResolvedValue(quotationPage([]));
  });

  it('carga los ids de solicitudes con cotización SENT', async () => {
    mockedListMyQuotations.mockResolvedValue(
      quotationPage([quotation(101, 201), quotation(102, 205)])
    );

    const { result } = renderHook(() => useMyQuotationRequestIds());

    await waitFor(() => {
      expect(result.current.sentRequestIds.size).toBe(2);
    });

    expect(mockedListMyQuotations).toHaveBeenCalledWith({
      status: 'SENT',
      page: 0,
      size: 100,
    });
    expect(result.current.sentRequestIds.has(201)).toBe(true);
    expect(result.current.sentRequestIds.has(205)).toBe(true);
    expect(result.current.sentRequestIds.has(999)).toBe(false);
  });

  it('markSent agrega el id evitando duplicados', async () => {
    const { result } = renderHook(() => useMyQuotationRequestIds());

    act(() => {
      result.current.markSent(55);
    });
    act(() => {
      result.current.markSent(55);
    });
    act(() => {
      result.current.markSent(56);
    });

    expect(result.current.sentRequestIds.size).toBe(2);
    expect(result.current.sentRequestIds.has(55)).toBe(true);
    expect(result.current.sentRequestIds.has(56)).toBe(true);
  });

  it('conserva los ids marcados cuando la carga inicial resuelve más tarde', async () => {
    let resolveLoad!: (page: PagedProfessionalQuotationSummary) => void;
    mockedListMyQuotations.mockReturnValueOnce(
      new Promise<PagedProfessionalQuotationSummary>((resolve) => {
        resolveLoad = resolve;
      })
    );

    const { result } = renderHook(() => useMyQuotationRequestIds());

    act(() => {
      result.current.markSent(55);
    });

    act(() => {
      resolveLoad(quotationPage([quotation(101, 201)]));
    });

    await waitFor(() => {
      expect(result.current.sentRequestIds.size).toBe(2);
    });

    expect(result.current.sentRequestIds.has(55)).toBe(true);
    expect(result.current.sentRequestIds.has(201)).toBe(true);
  });

  it('tolera el fallo de la consulta inicial sin bloquear la UI', async () => {
    mockedListMyQuotations.mockRejectedValueOnce(
      new Error('No se pudo conectar con el servidor.')
    );

    const { result } = renderHook(() => useMyQuotationRequestIds());

    await waitFor(() => {
      expect(mockedListMyQuotations).toHaveBeenCalledTimes(1);
    });

    expect(result.current.sentRequestIds.size).toBe(0);
  });
});
