import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quotationService } from '../services/quotationService';
import {
  resetProfessionalQuotationCountsForTests,
  useProfessionalQuotationCounts,
} from './useProfessionalQuotationCounts';

vi.mock('../services/quotationService', () => ({
  quotationService: { getMyQuotationCounts: vi.fn() },
}));

const mockedCounts = vi.mocked(quotationService.getMyQuotationCounts);

describe('useProfessionalQuotationCounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetProfessionalQuotationCountsForTests();
  });

  it('resuelve los cuatro conteos con una sola llamada aunque monten dos instancias', async () => {
    mockedCounts.mockResolvedValue({
      total: 10,
      cancelled: 2,
      accepted: 3,
      completed: 4,
    });

    const summary = renderHook(() => useProfessionalQuotationCounts());
    const second = renderHook(() => useProfessionalQuotationCounts());

    await waitFor(() => expect(second.result.current.isLoading).toBe(false));

    expect(mockedCounts).toHaveBeenCalledTimes(1);
    expect(summary.result.current.counts?.total).toBe(10);
    expect(second.result.current.counts?.completed).toBe(4);
  });
});
