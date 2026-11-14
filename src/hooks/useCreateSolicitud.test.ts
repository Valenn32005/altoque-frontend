import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreateSolicitud } from './useCreateSolicitud';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { CreateServiceRequestRequest, CreateServiceRequestResponse } from '../types/solicitud';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
  },
}));

const mockedCreate = vi.mocked(solicitudService.create);

const createdRequest = {
  id: 5001,
  title: 'Título',
  description: 'Descripción',
  tradeCode: null,
  tradeName: null,
  serviceLocation: 'Ubicación',
  availability: 'Disponibilidad',
  status: 'OPEN' as const,
  photos: [],
  createdAt: '2026-10-23T12:00:00Z',
  cancelReason: null,
  cancelledAt: null,
  notifiedProfessionalsCount: 0,
};

const input: CreateServiceRequestRequest = {
  title: 'Título',
  description: 'Descripción',
  tradeCode: null,
  serviceLocation: 'Ubicación',
  availability: 'Disponibilidad',
  photos: [],
  preferredDaysOfWeek: [],
};

describe('useCreateSolicitud', () => {
  beforeEach(() => {
    mockedCreate.mockReset();
  });

  it('pasa de idle a success y guarda la solicitud creada', async () => {
    mockedCreate.mockResolvedValueOnce(createdRequest);

    const { result } = renderHook(() => useCreateSolicitud());
    expect(result.current.status).toBe('idle');

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.create(input);
    });

    expect(outcome).toBe(true);
    expect(result.current.status).toBe('success');
    expect(result.current.created).toEqual(createdRequest);
    expect(result.current.error).toBeNull();
  });

  it('pasa de idle a error y expone el mensaje del backend', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ServiceRequestApiError('Error en la solicitud. Revisá los datos del formulario.', 'VALIDATION_ERROR', 400),
    );

    const { result } = renderHook(() => useCreateSolicitud());

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.create(input);
    });

    expect(outcome).toBe(false);
    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('VALIDATION_ERROR');
    expect(result.current.created).toBeNull();
  });

  it('ignora envíos concurrentes (anti-doble-click)', async () => {
    let resolveCreate!: (value: CreateServiceRequestResponse) => void;
    mockedCreate.mockImplementationOnce(
      () => new Promise<CreateServiceRequestResponse>((resolve) => { resolveCreate = resolve; }),
    );

    const { result } = renderHook(() => useCreateSolicitud());

    await act(async () => {
      const first = result.current.create(input);
      const second = await result.current.create(input);

      resolveCreate(createdRequest);
      const firstOutcome = await first;

      expect(second).toBe(false);
      expect(firstOutcome).toBe(true);
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });
  });

  it('reset vuelve al estado inicial', async () => {
    mockedCreate.mockResolvedValueOnce(createdRequest);

    const { result } = renderHook(() => useCreateSolicitud());
    await act(async () => {
      await result.current.create(input);
    });
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe('idle');
    expect(result.current.created).toBeNull();
    expect(result.current.error).toBeNull();
  });
});
