import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useReceivedQuotationsCount } from './useReceivedQuotationsCount';
import { quotationService } from '../services/quotationService';

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listForRequest: vi.fn(),
    countSentForRequests: vi.fn(),
  },
}));

describe('useReceivedQuotationsCount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('cuenta todas las solicitudes con una sola llamada al servicio', async () => {
    vi.mocked(quotationService.countSentForRequests).mockResolvedValue(7);

    const { result } = renderHook(() =>
      useReceivedQuotationsCount([101, 102, 103], true)
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(quotationService.countSentForRequests).toHaveBeenCalledTimes(1);
    expect(quotationService.countSentForRequests).toHaveBeenCalledWith([101, 102, 103]);
    expect(quotationService.listForRequest).not.toHaveBeenCalled();
    expect(result.current.count).toBe(7);
  });

  it('no consulta nada cuando está deshabilitado', () => {
    renderHook(() => useReceivedQuotationsCount([101], false));

    expect(quotationService.countSentForRequests).not.toHaveBeenCalled();
    expect(quotationService.listForRequest).not.toHaveBeenCalled();
  });
});
