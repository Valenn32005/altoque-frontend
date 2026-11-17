/**
 * Servicio de planes premium (US 30). Todas las llamadas pasan por `apiClient`.
 * Los bodies de error del backend usan la clave `error` (no `code`).
 */
import apiClient from './apiClient';
import { subscriptionMockService } from './subscriptionService.mock';
import {
  SubscriptionServiceError,
  readSubscriptionErrorBody,
  type CancelRenewalResponse,
  type ProfessionalMetricsResponse,
  type ProfessionalSubscription,
  type SubscriptionCheckoutRequest,
  type SubscriptionCheckoutResponse,
  type SubscriptionPlan,
} from '../types/subscription';

const PLANS_URL = '/api/v1/subscriptions/plans';
const MY_SUBSCRIPTION_URL = '/api/v1/professionals/me/subscription';
const CHECKOUT_URL = '/api/v1/professionals/me/subscription/checkout';
const CANCEL_RENEWAL_URL = '/api/v1/professionals/me/subscription/cancel-renewal';
const METRICS_URL = '/api/v1/professionals/me/metrics';

export const SUBSCRIPTION_ERROR_MESSAGES = {
  NETWORK: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
  PLANS: 'No pudimos obtener los planes. Intentá nuevamente.',
  SUBSCRIPTION: 'No pudimos obtener tu plan vigente. Intentá nuevamente.',
  CHECKOUT: 'No pudimos completar la suscripción. Intentá nuevamente en unos instantes; si el problema persiste, contactá a soporte.',
  CANCEL: 'No pudimos cancelar la renovación. Intentá nuevamente.',
  METRICS: 'No pudimos obtener las métricas. Intentá nuevamente.',
} as const;

function toSubscriptionError(error: unknown, fallbackMessage: string): SubscriptionServiceError {
  const { code, message, status } = readSubscriptionErrorBody(error);
  const isNetworkError = status === null;
  return new SubscriptionServiceError({
    message: message ?? (isNetworkError ? SUBSCRIPTION_ERROR_MESSAGES.NETWORK : fallbackMessage),
    status,
    code,
    isNetworkError,
  });
}

export const subscriptionServiceReal = {
  async getPlans(): Promise<SubscriptionPlan[]> {
    try {
      const { data } = await apiClient.get<SubscriptionPlan[]>(PLANS_URL);
      return data;
    } catch (error: unknown) {
      throw toSubscriptionError(error, SUBSCRIPTION_ERROR_MESSAGES.PLANS);
    }
  },

  async getMySubscription(): Promise<ProfessionalSubscription> {
    try {
      const { data } = await apiClient.get<ProfessionalSubscription>(MY_SUBSCRIPTION_URL);
      return data;
    } catch (error: unknown) {
      throw toSubscriptionError(error, SUBSCRIPTION_ERROR_MESSAGES.SUBSCRIPTION);
    }
  },

  async checkout(request: SubscriptionCheckoutRequest): Promise<SubscriptionCheckoutResponse> {
    try {
      const { data } = await apiClient.post<SubscriptionCheckoutResponse>(CHECKOUT_URL, request);
      return data;
    } catch (error: unknown) {
      throw toSubscriptionError(error, SUBSCRIPTION_ERROR_MESSAGES.CHECKOUT);
    }
  },

  async cancelRenewal(): Promise<CancelRenewalResponse> {
    try {
      const { data } = await apiClient.post<CancelRenewalResponse>(CANCEL_RENEWAL_URL);
      return data;
    } catch (error: unknown) {
      throw toSubscriptionError(error, SUBSCRIPTION_ERROR_MESSAGES.CANCEL);
    }
  },

  async getMyMetrics(): Promise<ProfessionalMetricsResponse> {
    try {
      const { data } = await apiClient.get<ProfessionalMetricsResponse>(METRICS_URL);
      return data;
    } catch (error: unknown) {
      throw toSubscriptionError(error, SUBSCRIPTION_ERROR_MESSAGES.METRICS);
    }
  },
};

export type SubscriptionService = typeof subscriptionServiceReal;

/** El mock es un switch por servicio, no un interceptor global. */
export const subscriptionService: SubscriptionService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? subscriptionMockService
    : subscriptionServiceReal;
