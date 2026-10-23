import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUpdateSolicitud } from './useUpdateSolicitud';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { ServiceRequest, UpdateServiceRequestRequest } from '../types/solicitud';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
    listMy: vi.fn(),
    getMy: vi.fn(),
    update: vi.fn(),
  },
}));

const mockedUpdate = vi.mocked(solicitudService.update);

const updatedRequest: ServiceRequest = {
  id: 5001,
  title: 'Nuevo título',
  description: 'Nueva',
  tradeCode: null,
  tradeName: null,
  serviceLocation: 'Ubicación',
  availability: 'Disponibilidad',
  status: 'OPEN' as const,
  photos: [],
  createdAt: '2026-10-23T12:00:00Z',
  cancelReason: null,
  cancelledAt: null,
};

const input: UpdateServiceRequestRequest = {
  title: 'Nuevo título',
  description: 'Nueva',
  tradeCode: null,
  serviceLocation: 'Ubicación',
  availability: 'Disponibilidad',
  photos: null,
};

describe('useUpdateSolicitud (US 17)', () => {
  beforeEach(() => {
    mockedUpdate.mockReset();
  });

  it('edita la solicitud y pasa a success', async () => {
    mockedUpdate.mockResolvedValueOnce(updatedRequest);

    const { result } = renderHook(() => useUpdateSolicitud());

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.update(5001, input);
    });

    expect(outcome).toBe(true);
    expect(result.current.status).toBe('success');
    expect(result.current.updated).toEqual(updatedRequest);
    expect(mockedUpdate).toHaveBeenCalledWith(5001, input);
  });

  it('expone el error de conflicto cuando la solicitud ya no es editable', async () => {
    mockedUpdate.mockRejectedValueOnce(
      new ServiceRequestApiError(
        'La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede editarse.',
        'CONFLICT',
        409,
      ),
    );

    const { result } = renderHook(() => useUpdateSolicitud());

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.update(5001, input);
    });

    expect(outcome).toBe(false);
    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('CONFLICT');
  });

  it('ignora envíos concurrentes (anti-doble-click)', async () => {
    let resolveUpdate!: (value: typeof updatedRequest) => void;
    mockedUpdate.mockImplementationOnce(
      () => new Promise<typeof updatedRequest>((resolve) => { resolveUpdate = resolve; }),
    );

    const { result } = renderHook(() => useUpdateSolicitud());

    await act(async () => {
      const first = result.current.update(5001, input);
      const second = await result.current.update(5001, input);

      resolveUpdate(updatedRequest);
      const firstOutcome = await first;

      expect(second).toBe(false);
      expect(firstOutcome).toBe(true);
      expect(mockedUpdate).toHaveBeenCalledTimes(1);
    });
  });
});
