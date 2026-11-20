import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  SUBSCRIPTION_ERROR_MESSAGES,
  subscriptionServiceReal,
} from './subscriptionService';
import { SubscriptionServiceError } from '../types/subscription';

vi.mock('./apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);

function httpError(status: number, data: unknown = {}): unknown {
  return { response: { status, data } };
}

async function rejection(
  promise: Promise<unknown>
): Promise<SubscriptionServiceError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(SubscriptionServiceError);
    return error as SubscriptionServiceError;
  }
  throw new Error('La operación debía rechazar.');
}

describe('subscriptionServiceReal · URL y payload de las peticiones', () => {
  beforeEach(() => vi.clearAllMocks());

  it('envía el checkout a /api/v1/professionals/me/subscription/checkout con el cuerpo exacto', async () => {
    mockedPost.mockResolvedValueOnce({
      data: { subscriptionId: 7, planCode: 'PRO' },
    });

    const request = {
      planCode: 'PRO' as const,
      billingCycle: 'ANUAL' as const,
      paymentMethodCode: 'APRO' as const,
    };

    await expect(
      subscriptionServiceReal.checkout(request)
    ).resolves.toMatchObject({
      subscriptionId: 7,
    });
    expect(mockedPost).toHaveBeenCalledWith(
      '/api/v1/professionals/me/subscription/checkout',
      request
    );
    const payload = mockedPost.mock.calls[0][1] as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual([
      'billingCycle',
      'paymentMethodCode',
      'planCode',
    ]);
  });

  it('cancela la renovación con POST sin cuerpo en la URL de cancelación', async () => {
    mockedPost.mockResolvedValueOnce({ data: { autoRenew: false } });

    await expect(
      subscriptionServiceReal.cancelRenewal()
    ).resolves.toMatchObject({
      autoRenew: false,
    });
    expect(mockedPost).toHaveBeenCalledWith(
      '/api/v1/professionals/me/subscription/cancel-renewal'
    );
    expect(mockedPost.mock.calls[0]).toHaveLength(1);
  });

  it('consultas la suscripción vigente y las métricas en sus URLs propias', async () => {
    mockedGet.mockResolvedValueOnce({ data: { planCode: 'PRO' } });
    mockedGet.mockResolvedValueOnce({ data: { tradeCode: 'PLOMERIA' } });

    await expect(
      subscriptionServiceReal.getMySubscription()
    ).resolves.toMatchObject({
      planCode: 'PRO',
    });
    await expect(subscriptionServiceReal.getMyMetrics()).resolves.toMatchObject(
      {
        tradeCode: 'PLOMERIA',
      }
    );

    expect(mockedGet).toHaveBeenNthCalledWith(
      1,
      '/api/v1/professionals/me/subscription'
    );
    expect(mockedGet).toHaveBeenNthCalledWith(
      2,
      '/api/v1/professionals/me/metrics'
    );
  });
});

describe('subscriptionServiceReal · manejo de errores 401, 403 y 503', () => {
  beforeEach(() => vi.clearAllMocks());

  it('un 401 sin mensaje del backend usa el mensaje genérico de métricas', async () => {
    mockedGet.mockRejectedValueOnce(httpError(401));

    const error = await rejection(subscriptionServiceReal.getMyMetrics());

    expect(error.status).toBe(401);
    expect(error.code).toBeNull();
    expect(error.message).toBe(SUBSCRIPTION_ERROR_MESSAGES.METRICS);
    expect(error.isNetworkError).toBe(false);
  });

  it('un 403 PLAN_UPGRADE_REQUIRED conserva el código y el mensaje del backend', async () => {
    mockedGet.mockRejectedValueOnce(
      httpError(403, {
        error: 'PLAN_UPGRADE_REQUIRED',
        message:
          'Esta herramienta analítica es exclusiva para suscriptores del Plan Max.',
      })
    );

    const error = await rejection(subscriptionServiceReal.getMyMetrics());

    expect(error.status).toBe(403);
    expect(error.code).toBe('PLAN_UPGRADE_REQUIRED');
    expect(error.message).toBe(
      'Esta herramienta analítica es exclusiva para suscriptores del Plan Max.'
    );
  });

  it('un 503 del proveedor de métricas se informa con el mensaje de fallback', async () => {
    mockedGet.mockRejectedValueOnce(httpError(503));

    const error = await rejection(subscriptionServiceReal.getMyMetrics());

    expect(error.status).toBe(503);
    expect(error.message).toBe(SUBSCRIPTION_ERROR_MESSAGES.METRICS);
  });

  it('un 503 durante el checkout mantiene el código INTERNAL_ERROR y el mensaje recibido', async () => {
    mockedPost.mockRejectedValueOnce(
      httpError(503, {
        error: 'INTERNAL_ERROR',
        message: 'La pasarela de pago no está disponible.',
      })
    );

    const error = await rejection(
      subscriptionServiceReal.checkout({
        planCode: 'MAX',
        billingCycle: 'MENSUAL',
        paymentMethodCode: 'WALLET',
      })
    );

    expect(error.status).toBe(503);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.message).toBe('La pasarela de pago no está disponible.');
  });
});
