import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMisSolicitudes } from './useMisSolicitudes';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
    listMy: vi.fn(),
    getMy: vi.fn(),
    update: vi.fn(),
  },
}));

const mockedListMy = vi.mocked(solicitudService.listMy);

const request = {
  id: 5001,
  title: 'Reparación canilla',
  description: 'Pérdida de agua',
  tradeCode: null,
  tradeName: null,
  serviceLocation: 'Palermo, CABA',
  availability: 'Matutino',
  status: 'OPEN' as const,
  photos: [],
  createdAt: '2026-10-23T12:00:00Z',
  cancelReason: null,
  cancelledAt: null,
};

describe('useMisSolicitudes (US 17)', () => {
  beforeEach(() => {
    mockedListMy.mockReset();
  });

  it('arranca en loading y pasa a success con las solicitudes', async () => {
    mockedListMy.mockResolvedValueOnce([request]);

    const { result } = renderHook(() => useMisSolicitudes());
    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.requests).toEqual([request]);
    expect(result.current.error).toBeNull();
  });

  it('pasa a error cuando el backend rechaza el listado', async () => {
    mockedListMy.mockRejectedValueOnce(
      new ServiceRequestApiError('No se pudo conectar con el servidor.', 'NETWORK_ERROR', undefined, true),
    );

    const { result } = renderHook(() => useMisSolicitudes());

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.code).toBe('NETWORK_ERROR');
    expect(result.current.requests).toEqual([]);
  });

  it('reload vuelve a pedir el listado', async () => {
    mockedListMy
      .mockRejectedValueOnce(new ServiceRequestApiError('Error', 'SERVER_ERROR', 500))
      .mockResolvedValueOnce([request]);

    const { result } = renderHook(() => useMisSolicitudes());
    await waitFor(() => expect(result.current.status).toBe('error'));

    act(() => {
      result.current.reload();
    });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(mockedListMy).toHaveBeenCalledTimes(2);
  });
});
