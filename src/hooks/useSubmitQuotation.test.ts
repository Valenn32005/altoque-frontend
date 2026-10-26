import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSubmitQuotation } from './useSubmitQuotation';
import { quotationService } from '../services/quotationService';
import type { QuotationResponse } from '../types/quotation';
import { QuotationApiError } from '../types/quotation';

vi.mock('../services/quotationService', () => ({
  quotationService: {
    submit: vi.fn(),
  },
}));

const mockedSubmit = vi.mocked(quotationService.submit);

const payload = {
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
};

const created: QuotationResponse = {
  id: 42,
  serviceRequestId: 2003,
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

describe('useSubmitQuotation (US 4B)', () => {
  beforeEach(() => {
    mockedSubmit.mockReset();
  });

  it('envía el presupuesto y expone la cotización creada', async () => {
    mockedSubmit.mockResolvedValueOnce(created);

    const { result } = renderHook(() => useSubmitQuotation());

    let outcome: QuotationResponse | null | undefined;
    await act(async () => {
      outcome = await result.current.submit(2003, payload);
    });

    expect(outcome).toEqual(created);
    expect(result.current.status).toBe('success');
    expect(result.current.quotation).toEqual(created);
    expect(result.current.error).toBeNull();
    expect(mockedSubmit).toHaveBeenCalledWith(2003, payload);
  });

  it('expone el error de validación del backend', async () => {
    mockedSubmit.mockRejectedValueOnce(
      new QuotationApiError('El costo debe ser mayor a cero', 'VALIDATION_ERROR', 400),
    );

    const { result } = renderHook(() => useSubmitQuotation());

    let outcome: QuotationResponse | null | undefined;
    await act(async () => {
      outcome = await result.current.submit(2003, payload);
    });

    expect(outcome).toBeNull();
    expect(result.current.status).toBe('error');
    expect(result.current.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'El costo debe ser mayor a cero',
      statusCode: 400,
    });
  });

  it('expone el error de red', async () => {
    mockedSubmit.mockRejectedValueOnce(
      new QuotationApiError('Sin conexión', 'NETWORK_ERROR', undefined, true),
    );

    const { result } = renderHook(() => useSubmitQuotation());

    await act(async () => {
      await result.current.submit(2003, payload);
    });

    expect(result.current.error?.code).toBe('NETWORK_ERROR');
  });

  it('expone el 401 para que la página cierre la sesión', async () => {
    mockedSubmit.mockRejectedValueOnce(
      new QuotationApiError('Sesión vencida', 'UNAUTHORIZED', 401),
    );

    const { result } = renderHook(() => useSubmitQuotation());

    await act(async () => {
      await result.current.submit(2003, payload);
    });

    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('UNAUTHORIZED');
    expect(result.current.error?.statusCode).toBe(401);
  });

  it('ignora un segundo envío concurrente', async () => {
    let resolveSubmit!: (value: QuotationResponse) => void;
    mockedSubmit.mockImplementationOnce(
      () =>
        new Promise<QuotationResponse>((resolve) => {
          resolveSubmit = resolve;
        }),
    );

    const { result } = renderHook(() => useSubmitQuotation());

    await act(async () => {
      const first = result.current.submit(2003, payload);
      const second = await result.current.submit(2003, payload);

      resolveSubmit(created);
      const firstOutcome = await first;

      expect(second).toBeNull();
      expect(firstOutcome).toEqual(created);
      expect(mockedSubmit).toHaveBeenCalledTimes(1);
    });
  });

  it('reset vuelve al estado inicial', async () => {
    mockedSubmit.mockResolvedValueOnce(created);

    const { result } = renderHook(() => useSubmitQuotation());

    await act(async () => {
      await result.current.submit(2003, payload);
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(result.current.quotation).toBeNull();
  });
});
