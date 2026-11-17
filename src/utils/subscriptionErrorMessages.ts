/** Mapeo de errores US 30. El código de negocio viaja en `body.error`, no en `body.code`. */
import {
  SubscriptionServiceError,
  readSubscriptionErrorBody,
} from '../types/subscription';

export const SUBSCRIPTION_MESSAGES = {
  NETWORK: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
  PLAN_LIMIT:
    'El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.',
  PLAN_UPGRADE:
    'Esta herramienta es exclusiva para suscriptores del Plan Max.',
  INSUFFICIENT_FUNDS: 'Fondos insuficientes en el medio de pago seleccionado.',
  PAYMENT_DECLINED: 'El pago fue rechazado por el emisor.',
  SUBSCRIPTION_CONFLICT: 'No hay una suscripción que permita esa operación.',
  PLAN_NOT_FOUND: 'El plan solicitado no existe o no está disponible.',
  VALIDATION: 'Revisá los datos ingresados e intentá nuevamente.',
} as const;

export function getSubscriptionErrorCode(error: unknown): string | null {
  if (error instanceof SubscriptionServiceError) return error.code;
  return readSubscriptionErrorBody(error).code;
}

/**
 * Devuelve el `message` del backend tal cual para los códigos de negocio,
 * sin reescribirlo. Solo inventa texto cuando el backend no provee uno.
 */
export function getSubscriptionErrorMessage(
  error: unknown,
  fallback: string = SUBSCRIPTION_MESSAGES.NETWORK,
): string {
  if (error instanceof SubscriptionServiceError) {
    if (error.isNetworkError) return SUBSCRIPTION_MESSAGES.NETWORK;
    if ((error.status !== null && error.status >= 500) || error.code === 'INTERNAL_ERROR') {
      return fallback;
    }
    return error.message || fallback;
  }

  const { code, message, status } = readSubscriptionErrorBody(error);
  if (status === null) return SUBSCRIPTION_MESSAGES.NETWORK;
  if (status >= 500 || code === 'INTERNAL_ERROR') return fallback;
  if (message) return message;

  switch (code) {
    case 'SUBSCRIPTION_LIMIT_EXCEEDED':
      return SUBSCRIPTION_MESSAGES.PLAN_LIMIT;
    case 'PLAN_UPGRADE_REQUIRED':
      return SUBSCRIPTION_MESSAGES.PLAN_UPGRADE;
    case 'INSUFFICIENT_FUNDS':
      return SUBSCRIPTION_MESSAGES.INSUFFICIENT_FUNDS;
    case 'PAYMENT_DECLINED':
    case 'PAYMENT_DECLINED_BY_ISSUER':
      return SUBSCRIPTION_MESSAGES.PAYMENT_DECLINED;
    case 'SUBSCRIPTION_CONFLICT':
      return SUBSCRIPTION_MESSAGES.SUBSCRIPTION_CONFLICT;
    case 'SUBSCRIPTION_PLAN_NOT_FOUND':
      return SUBSCRIPTION_MESSAGES.PLAN_NOT_FOUND;
    case 'VALIDATION_ERROR':
      return SUBSCRIPTION_MESSAGES.VALIDATION;
    default:
      return fallback;
  }
}

/** `true` cuando el backend cambió el plan desde que se cargó la pantalla. */
export function isTradeLimitError(error: unknown): boolean {
  return getSubscriptionErrorCode(error) === 'SUBSCRIPTION_LIMIT_EXCEEDED';
}

/** `true` cuando el acceso a métricas fue rechazado por el plan vigente. */
export function isPlanUpgradeRequiredError(error: unknown): boolean {
  return getSubscriptionErrorCode(error) === 'PLAN_UPGRADE_REQUIRED';
}
