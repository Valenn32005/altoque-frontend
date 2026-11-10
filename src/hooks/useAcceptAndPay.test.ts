import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from '../services/paymentService';
import {
  PaymentApiError,
  type AcceptAndPayResponse,
  type PaymentErrorCode,
} from '../types/payment';
import { useAcceptAndPay } from './useAcceptAndPay';

vi.mock('../services/paymentService', () => ({
  paymentService: { acceptAndPay: vi.fn() },
}));

const mockedAcceptAndPay = vi.mocked(paymentService.acceptAndPay);

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const approved: AcceptAndPayResponse = {
  paymentId: 101,
  serviceRequestId: 2003,
  quotationId: 42,
  status: 'RETAINED',
  grossAmount: 45000,
  commissionAmount: 4500,
  netAmount: 40500,
  receiptNumber: 'AT-2026-000001',
  conversationId: 15,
  retainedAt: '2026-11-10T13:00:00Z',
};

function apiError(code: PaymentErrorCode, statusCode?: number, isNetworkError = false) {
  return new PaymentApiError(`mensaje ${code}`, code, statusCode, isNetworkError);
}

function keyOfCall(index: number): string {
  return mockedAcceptAndPay.mock.calls[index][2].idempotencyKey;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useAcceptAndPay', () => {
  it('arranca en idle sin error ni resultado', () => {
    const { result } = renderHook(() => useAcceptAndPay());

    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(result.current.result).toBeNull();
  });

  it('paga con un UUID v4, pasa a success y entrega el comprobante', async () => {
    mockedAcceptAndPay.mockResolvedValueOnce(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    let returned: AcceptAndPayResponse | null = null;
    await act(async () => {
      returned = await result.current.pay(2003, 42, 'APRO');
    });

    expect(returned).toEqual(approved);
    expect(result.current.status).toBe('success');
    expect(result.current.result?.receiptNumber).toBe('AT-2026-000001');
    expect(mockedAcceptAndPay).toHaveBeenCalledWith(2003, 42, {
      idempotencyKey: expect.stringMatching(UUID_V4),
      paymentMethodCode: 'APRO',
    });
  });

  it('pasa por paying y bloquea el doble envío: el segundo clic se ignora', async () => {
    let resolvePayment: (value: AcceptAndPayResponse) => void = () => undefined;
    mockedAcceptAndPay.mockReturnValueOnce(
      new Promise<AcceptAndPayResponse>((resolve) => {
        resolvePayment = resolve;
      }),
    );
    const { result } = renderHook(() => useAcceptAndPay());

    let first: Promise<AcceptAndPayResponse | null> = Promise.resolve(null);
    let second: AcceptAndPayResponse | null = approved;
    await act(async () => {
      first = result.current.pay(2003, 42, 'APRO');
      second = await result.current.pay(2003, 42, 'APRO');
    });

    expect(result.current.status).toBe('paying');
    expect(second).toBeNull();
    expect(mockedAcceptAndPay).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePayment(approved);
      await first;
    });
    expect(result.current.status).toBe('success');
  });

  it('reutiliza la MISMA clave tras un error de red', async () => {
    mockedAcceptAndPay
      .mockRejectedValueOnce(apiError('NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });
    expect(result.current.status).toBe('error');
    expect(result.current.error?.isNetworkError).toBe(true);

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });

    expect(keyOfCall(1)).toBe(keyOfCall(0));
    expect(result.current.status).toBe('success');
  });

  it.each<PaymentErrorCode>(['PAYMENT_IN_PROGRESS', 'SERVER_ERROR', 'UNKNOWN'])(
    'reutiliza la misma clave tras %s (resultado incierto: no se arriesga un doble cobro)',
    async (code) => {
      mockedAcceptAndPay.mockRejectedValueOnce(apiError(code, 409)).mockResolvedValueOnce(approved);
      const { result } = renderHook(() => useAcceptAndPay());

      await act(async () => {
        await result.current.pay(2003, 42, 'APRO');
      });
      await act(async () => {
        await result.current.pay(2003, 42, 'APRO');
      });

      expect(keyOfCall(1)).toBe(keyOfCall(0));
    },
  );

  it.each<PaymentErrorCode>([
    'PAYMENT_INSUFFICIENT_FUNDS',
    'PAYMENT_DECLINED_BY_ISSUER',
    'PAYMENT_ATTEMPT_EXPIRED',
    'PAYMENT_ATTEMPT_COMPENSATED',
    'PAYMENT_PERSISTENCE_ERROR',
    'PAYMENT_ALREADY_IN_PROGRESS',
    'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH',
  ])('renueva la clave tras %s', async (code) => {
    mockedAcceptAndPay.mockRejectedValueOnce(apiError(code, 402)).mockResolvedValueOnce(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });
    expect(result.current.error?.code).toBe(code);

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });

    expect(keyOfCall(1)).not.toBe(keyOfCall(0));
    expect(keyOfCall(1)).toMatch(UUID_V4);
  });

  it('renueva la clave cuando el usuario cambia el medio de pago', async () => {
    mockedAcceptAndPay
      .mockRejectedValueOnce(apiError('NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'FUND');
    });
    await act(async () => {
      await result.current.pay(2003, 42, 'WALLET');
    });

    expect(keyOfCall(1)).not.toBe(keyOfCall(0));
    expect(mockedAcceptAndPay.mock.calls[1][2].paymentMethodCode).toBe('WALLET');
  });

  it('renueva la clave cuando cambia la cotización', async () => {
    mockedAcceptAndPay
      .mockRejectedValueOnce(apiError('NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });
    await act(async () => {
      await result.current.pay(2003, 43, 'APRO');
    });

    expect(keyOfCall(1)).not.toBe(keyOfCall(0));
  });

  it('usa una clave nueva para una contratación posterior a un pago aprobado', async () => {
    mockedAcceptAndPay.mockResolvedValue(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });
    await act(async () => {
      result.current.reset();
    });
    await act(async () => {
      await result.current.pay(2004, 50, 'APRO');
    });

    expect(keyOfCall(1)).not.toBe(keyOfCall(0));
  });

  it('expone el error con su código y mensaje para mostrarlo en el diálogo', async () => {
    mockedAcceptAndPay.mockRejectedValueOnce(apiError('QUOTATION_CONFLICT', 409));
    const { result } = renderHook(() => useAcceptAndPay());

    let returned: AcceptAndPayResponse | null = approved;
    await act(async () => {
      returned = await result.current.pay(2003, 42, 'APRO');
    });

    expect(returned).toBeNull();
    expect(result.current.status).toBe('error');
    expect(result.current.error).toMatchObject({ code: 'QUOTATION_CONFLICT', isNetworkError: false });
  });

  it('reset limpia estado, error y resultado', async () => {
    mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_INSUFFICIENT_FUNDS', 402));
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'FUND');
    });
    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(result.current.result).toBeNull();
  });

  it('trata un error que no es de la API como UNKNOWN y conserva la clave', async () => {
    mockedAcceptAndPay.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(approved);
    const { result } = renderHook(() => useAcceptAndPay());

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });
    expect(result.current.error?.code).toBe('UNKNOWN');

    await act(async () => {
      await result.current.pay(2003, 42, 'APRO');
    });
    expect(keyOfCall(1)).toBe(keyOfCall(0));
  });
});
