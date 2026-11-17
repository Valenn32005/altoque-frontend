import { describe, expect, it } from 'vitest';
import { SubscriptionServiceError } from '../types/subscription';
import {
  getSubscriptionErrorCode,
  getSubscriptionErrorMessage,
  isPlanUpgradeRequiredError,
  isTradeLimitError,
} from './subscriptionErrorMessages';

describe('getSubscriptionErrorMessage', () => {
  it('conserva el message del backend tal cual y lee el código desde error', () => {
    const message =
      'El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.';
    const error = {
      response: { status: 409, data: { error: 'SUBSCRIPTION_LIMIT_EXCEEDED', message } },
    };

    expect(getSubscriptionErrorCode(error)).toBe('SUBSCRIPTION_LIMIT_EXCEEDED');
    expect(getSubscriptionErrorMessage(error)).toBe(message);
    expect(isTradeLimitError(error)).toBe(true);
  });

  it('no lee el código desde la clave code', () => {
    const error = { response: { status: 400, data: { code: 'PAYMENT_DECLINED', message: 'rechazo' } } };
    expect(getSubscriptionErrorCode(error)).toBeNull();
  });

  it('usa el mensaje de red cuando no hay status', () => {
    const error = new SubscriptionServiceError({ message: 'x', isNetworkError: true });
    expect(getSubscriptionErrorMessage(error)).toContain('No pudimos conectar');
  });

  it('detecta PLAN_UPGRADE_REQUIRED', () => {
    const error = new SubscriptionServiceError({
      status: 403,
      code: 'PLAN_UPGRADE_REQUIRED',
      message: 'Solo Plan Max',
    });
    expect(isPlanUpgradeRequiredError(error)).toBe(true);
    expect(getSubscriptionErrorMessage(error)).toBe('Solo Plan Max');
  });

  it('no expone el Internal server error del backend en un 500 del checkout', () => {
    const fallback = 'No pudimos completar la suscripción. Intentá nuevamente en unos instantes; si el problema persiste, contactá a soporte.';
    expect(
      getSubscriptionErrorMessage(
        new SubscriptionServiceError({
          status: 500,
          code: 'INTERNAL_ERROR',
          message: 'Internal server error',
        }),
        fallback,
      ),
    ).toBe(fallback);
    expect(
      getSubscriptionErrorMessage(
        { response: { status: 500, data: { error: 'INTERNAL_ERROR', message: 'Internal server error' } } },
        fallback,
      ),
    ).toBe(fallback);
  });

  it('conserva el mensaje de un rechazo de pago (422/400)', () => {
    const message = 'Fondos insuficientes en el medio de pago seleccionado (código: FUND)';
    expect(
      getSubscriptionErrorMessage(
        new SubscriptionServiceError({ status: 422, code: 'INSUFFICIENT_FUNDS', message }),
      ),
    ).toBe(message);
  });
});
