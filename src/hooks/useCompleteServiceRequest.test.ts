import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCompleteServiceRequest } from './useCompleteServiceRequest';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type { ServiceCompletionResponse } from '../types/professionalSolicitud';
import { ProfessionalSolicitudApiError } from '../types/professionalSolicitud';

vi.mock('../services/professionalSolicitudService', () => ({
  professionalSolicitudService: {
    complete: vi.fn(),
  },
}));

const mockedComplete = vi.mocked(professionalSolicitudService.complete);

const completion: ServiceCompletionResponse = {
  serviceRequestId: 202,
  status: 'COMPLETED',
};

describe('useCompleteServiceRequest (US 11)', () => {
  beforeEach(() => {
    mockedComplete.mockReset();
  });

  it('finaliza el trabajo y expone la respuesta', async () => {
    mockedComplete.mockResolvedValueOnce(completion);

    const { result } = renderHook(() => useCompleteServiceRequest());

    let outcome: ServiceCompletionResponse | null | undefined;
    await act(async () => {
      outcome = await result.current.complete(202, '482913');
    });

    expect(outcome).toEqual(completion);
    expect(result.current.status).toBe('success');
    expect(result.current.completion).toEqual(completion);
    expect(result.current.error).toBeNull();
    expect(mockedComplete).toHaveBeenCalledWith(202, '482913');
  });

  it('expone el código incorrecto sin completar', async () => {
    mockedComplete.mockRejectedValueOnce(
      new ProfessionalSolicitudApiError(
        'El código de confirmación es incorrecto.',
        'INVALID_CONFIRMATION_CODE',
        400,
      ),
    );

    const { result } = renderHook(() => useCompleteServiceRequest());

    let outcome: ServiceCompletionResponse | null | undefined;
    await act(async () => {
      outcome = await result.current.complete(202, '999999');
    });

    expect(outcome).toBeNull();
    expect(result.current.status).toBe('error');
    expect(result.current.error).toEqual({
      code: 'INVALID_CONFIRMATION_CODE',
      message: 'El código de confirmación es incorrecto.',
      statusCode: 400,
    });
  });

  it('expone el conflicto de estado', async () => {
    mockedComplete.mockRejectedValueOnce(
      new ProfessionalSolicitudApiError(
        'El trabajo está en disputa y no puede marcarse como finalizado.',
        'SERVICE_NOT_COMPLETABLE',
        409,
      ),
    );

    const { result } = renderHook(() => useCompleteServiceRequest());

    await act(async () => {
      await result.current.complete(202, '482913');
    });

    expect(result.current.error?.code).toBe('SERVICE_NOT_COMPLETABLE');
  });

  it('ignora un segundo envío concurrente', async () => {
    let resolveComplete!: (value: ServiceCompletionResponse) => void;
    mockedComplete.mockImplementationOnce(
      () =>
        new Promise<ServiceCompletionResponse>((resolve) => {
          resolveComplete = resolve;
        }),
    );

    const { result } = renderHook(() => useCompleteServiceRequest());

    await act(async () => {
      const first = result.current.complete(202, '482913');
      const second = await result.current.complete(202, '482913');

      resolveComplete(completion);
      const firstOutcome = await first;

      expect(second).toBeNull();
      expect(firstOutcome).toEqual(completion);
      expect(mockedComplete).toHaveBeenCalledTimes(1);
    });
  });

  it('reset vuelve al estado inicial', async () => {
    mockedComplete.mockResolvedValueOnce(completion);

    const { result } = renderHook(() => useCompleteServiceRequest());

    await act(async () => {
      await result.current.complete(202, '482913');
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(result.current.completion).toBeNull();
  });
});
