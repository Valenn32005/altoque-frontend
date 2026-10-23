import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCancelSolicitud } from './useCancelSolicitud';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { ServiceRequest } from '../types/solicitud';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
    listMy: vi.fn(),
    getMy: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
  },
}));

const mockedCancel = vi.mocked(solicitudService.cancel);

const cancelledRequest: ServiceRequest = {
  id: 5001,
  title: 'Reparación canilla',
  description: 'Pérdida de agua',
  tradeCode: null,
  tradeName: null,
  serviceLocation: 'Palermo, CABA',
  availability: 'Matutino',
  status: 'CANCELLED',
  photos: [],
  createdAt: '2026-10-23T12:00:00Z',
  cancelReason: 'BUDGET_TOO_HIGH',
  cancelledAt: '2026-10-23T14:00:00Z',
};

describe('useCancelSolicitud (US 18)', () => {
  beforeEach(() => {
    mockedCancel.mockReset();
  });

  it('cancela con el motivo y pasa a success', async () => {
    mockedCancel.mockResolvedValueOnce(cancelledRequest);

    const { result } = renderHook(() => useCancelSolicitud());

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.cancel(5001, 'BUDGET_TOO_HIGH');
    });

    expect(outcome).toBe(true);
    expect(result.current.status).toBe('success');
    expect(result.current.cancelled?.status).toBe('CANCELLED');
    expect(mockedCancel).toHaveBeenCalledWith(5001, 'BUDGET_TOO_HIGH');
  });

  it('expone el conflicto del backend cuando la solicitud no es cancelable', async () => {
    mockedCancel.mockRejectedValueOnce(
      new ServiceRequestApiError(
        'La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede cancelarse.',
        'CONFLICT',
        409,
      ),
    );

    const { result } = renderHook(() => useCancelSolicitud());

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.cancel(5001, 'OTHER');
    });

    expect(outcome).toBe(false);
    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('CONFLICT');
    expect(result.current.cancelled).toBeNull();
  });

  it('ignora envíos concurrentes (anti-doble-click)', async () => {
    let resolveCancel!: (value: ServiceRequest) => void;
    mockedCancel.mockImplementationOnce(
      () => new Promise<ServiceRequest>((resolve) => { resolveCancel = resolve; }),
    );

    const { result } = renderHook(() => useCancelSolicitud());

    await act(async () => {
      const first = result.current.cancel(5001, 'OTHER');
      const second = await result.current.cancel(5001, 'OTHER');

      resolveCancel(cancelledRequest);
      const firstOutcome = await first;

      expect(second).toBe(false);
      expect(firstOutcome).toBe(true);
      expect(mockedCancel).toHaveBeenCalledTimes(1);
    });
  });
});
