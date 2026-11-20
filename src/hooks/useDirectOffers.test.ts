import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import { resetDirectOffersForTests, useDirectOffers } from './useDirectOffers';

vi.mock('../services/professionalSolicitudService', () => ({
  professionalSolicitudService: { listDirectOffers: vi.fn() },
}));

const mockedList = vi.mocked(professionalSolicitudService.listDirectOffers);

describe('useDirectOffers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetDirectOffersForTests();
  });

  it('usa una sola llamada para el resumen y la sección de ofertas', async () => {
    mockedList.mockResolvedValue({
      content: [{ id: 1 }],
      totalElements: 1,
    } as never);

    const overview = renderHook(() => useDirectOffers());
    const section = renderHook(() => useDirectOffers());

    await waitFor(() => expect(section.result.current.isLoading).toBe(false));

    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(overview.result.current.offers).toHaveLength(1);
    expect(section.result.current.offers).toHaveLength(1);
  });
});
