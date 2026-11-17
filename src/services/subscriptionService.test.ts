import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';

vi.mock('./apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import { subscriptionServiceReal } from './subscriptionService';
import { subscriptionMockService } from './subscriptionService.mock';
import { SubscriptionServiceError } from '../types/subscription';

const mockedClient = vi.mocked(apiClient);

describe('subscriptionServiceReal', () => {
  beforeEach(() => vi.clearAllMocks());

  it('usa apiClient para el catálogo y devuelve los datos tal cual', async () => {
    const plans = [{ code: 'ESTANDAR', name: 'Plan Estándar' }];
    mockedClient.get.mockResolvedValueOnce({ data: plans });
    await expect(subscriptionServiceReal.getPlans()).resolves.toBe(plans);
    expect(mockedClient.get).toHaveBeenCalledWith('/api/v1/subscriptions/plans');
  });

  it('lee el código de error desde error y conserva el message del backend', async () => {
    const message = 'Fondos insuficientes en el medio de pago seleccionado (código: FUND)';
    mockedClient.post.mockRejectedValueOnce({
      response: { status: 422, data: { error: 'INSUFFICIENT_FUNDS', message } },
    });

    await expect(
      subscriptionServiceReal.checkout({
        planCode: 'PRO',
        billingCycle: 'MENSUAL',
        paymentMethodCode: 'APRO',
      }),
    ).rejects.toMatchObject({
      status: 422,
      code: 'INSUFFICIENT_FUNDS',
      message,
    });
  });

  it('marca los fallos sin respuesta como error de red', async () => {
    mockedClient.get.mockRejectedValueOnce(new Error('Network Error'));
    await expect(subscriptionServiceReal.getMySubscription()).rejects.toBeInstanceOf(
      SubscriptionServiceError,
    );
  });
});

describe('subscriptionMockService', () => {
  beforeEach(() => {
    Object.assign(subscriptionMockService.__state, {
      planCode: 'ESTANDAR',
      status: 'ACTIVE',
      autoRenew: false,
      activeTradesCount: 0,
      id: null,
      startDate: null,
      endDate: null,
      nextBillingDate: null,
      transactionReference: null,
    });
  });

  it('devuelve los tres planes con badge y maxTrades correctos', async () => {
    const plans = await subscriptionMockService.getPlans();
    expect(plans.map((plan) => plan.code)).toEqual(['ESTANDAR', 'PRO', 'MAX']);
    expect(plans[0].maxTrades).toBe(2);
    expect(plans[1].badge).toBe('PRO');
    expect(plans[2].badge).toBe('MAX');
  });

  it('expone la tasa efectiva según el plan vigente', async () => {
    expect((await subscriptionMockService.getMySubscription()).effectiveCommissionRate).toBe(0.1);
    await subscriptionMockService.checkout({
      planCode: 'PRO',
      billingCycle: 'MENSUAL',
      paymentMethodCode: 'APRO',
    });
    expect((await subscriptionMockService.getMySubscription()).effectiveCommissionRate).toBe(0.05);
    await subscriptionMockService.checkout({
      planCode: 'MAX',
      billingCycle: 'MENSUAL',
      paymentMethodCode: 'WALLET',
    });
    expect((await subscriptionMockService.getMySubscription()).effectiveCommissionRate).toBe(0);
  });

  it('el checkout del mismo plan es idempotente', async () => {
    const first = await subscriptionMockService.checkout({
      planCode: 'PRO',
      billingCycle: 'MENSUAL',
      paymentMethodCode: 'APRO',
    });
    const second = await subscriptionMockService.checkout({
      planCode: 'PRO',
      billingCycle: 'MENSUAL',
      paymentMethodCode: 'APRO',
    });
    expect(second.transactionReference).toBe(first.transactionReference);
  });

  it('rechaza FUND con 422 y conserva el plan', async () => {
    await expect(
      subscriptionMockService.checkout({
        planCode: 'MAX',
        billingCycle: 'MENSUAL',
        paymentMethodCode: 'FUND' as unknown as 'APRO',
      }),
    ).rejects.toMatchObject({ status: 422, code: 'INSUFFICIENT_FUNDS' });
    expect((await subscriptionMockService.getMySubscription()).planCode).toBe('ESTANDAR');
  });

  it('bloquea métricas con 403 PLAN_UPGRADE_REQUIRED fuera de Max', async () => {
    await expect(subscriptionMockService.getMyMetrics()).rejects.toMatchObject({
      status: 403,
      code: 'PLAN_UPGRADE_REQUIRED',
    });
  });

  it('conflicta al cancelar la renovación sin plan premium', async () => {
    await expect(subscriptionMockService.cancelRenewal()).rejects.toMatchObject({
      status: 409,
      code: 'SUBSCRIPTION_CONFLICT',
    });
  });
});
