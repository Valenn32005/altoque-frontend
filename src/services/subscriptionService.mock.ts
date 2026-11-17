/**
 * Mock en memoria del servicio de suscripciones (US 30).
 * Se activa con `VITE_ENABLE_MOCK_API=true` desde `subscriptionService.ts`.
 * Reproduce límites, códigos de rechazo y el 403 de métricas para que los tests
 * de UI sean significativos sin backend.
 */
import {
  SubscriptionServiceError,
  type CancelRenewalResponse,
  type PlanCode,
  type ProfessionalMetricsResponse,
  type ProfessionalSubscription,
  type SubscriptionCheckoutRequest,
  type SubscriptionCheckoutResponse,
  type SubscriptionPlan,
} from '../types/subscription';

const PLANS: readonly SubscriptionPlan[] = [
  {
    code: 'ESTANDAR',
    name: 'Plan Estándar',
    description: 'Ideal para profesionales que inician en la plataforma',
    monthlyPrice: 0,
    annualPrice: 0,
    maxTrades: 2,
    visitCommissionDiscountPct: 0,
    searchPriorityWeight: 0,
    hasEarlyAlerts: false,
    hasUrgentPriority: false,
    hasMetricsDashboard: false,
    badge: null,
  },
  {
    code: 'PRO',
    name: 'Plan Pro',
    description: 'Más visibilidad y beneficios para profesionalizarse',
    monthlyPrice: 4999,
    annualPrice: 49990,
    maxTrades: null,
    visitCommissionDiscountPct: 50,
    searchPriorityWeight: 10,
    hasEarlyAlerts: true,
    hasUrgentPriority: false,
    hasMetricsDashboard: false,
    badge: 'PRO',
  },
  {
    code: 'MAX',
    name: 'Plan Max',
    description: 'Máxima prioridad, métricas y comisión 0%',
    monthlyPrice: 9999,
    annualPrice: 99990,
    maxTrades: null,
    visitCommissionDiscountPct: 100,
    searchPriorityWeight: 20,
    hasEarlyAlerts: true,
    hasUrgentPriority: true,
    hasMetricsDashboard: true,
    badge: 'MAX',
  },
];

/** Tasa base de la plataforma, fracción decimal (0.1 = 10%). */
const BASE_COMMISSION_RATE = 0.1;
const HUNDRED_PCT = 100;

interface MockSubscriptionState {
  planCode: PlanCode;
  status: 'ACTIVE' | 'CANCELLED_PENDING_EXPIRATION';
  autoRenew: boolean;
  activeTradesCount: number;
  id: number | null;
  startDate: string | null;
  endDate: string | null;
  nextBillingDate: string | null;
  transactionReference: string | null;
}

const state: MockSubscriptionState = {
  planCode: 'ESTANDAR',
  status: 'ACTIVE',
  autoRenew: false,
  activeTradesCount: 0,
  id: null,
  startDate: null,
  endDate: null,
  nextBillingDate: null,
  transactionReference: null,
};

function planFor(code: PlanCode): SubscriptionPlan {
  const plan = PLANS.find((candidate) => candidate.code === code);
  if (!plan) throw new Error(`Plan mock desconocido: ${code}`);
  return plan;
}

function badgeFor(code: PlanCode): 'PRO' | 'MAX' | null {
  return code === 'ESTANDAR' ? null : code;
}

function effectiveRateFor(code: PlanCode): number {
  const discount = planFor(code).visitCommissionDiscountPct / HUNDRED_PCT;
  return Number((BASE_COMMISSION_RATE * (1 - discount)).toFixed(4));
}

function addDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function toResponse(): ProfessionalSubscription {
  const plan = planFor(state.planCode);
  return {
    id: state.id,
    planCode: plan.code,
    planName: plan.name,
    billingCycle: state.planCode === 'ESTANDAR' ? null : 'MENSUAL',
    status: state.status,
    startDate: state.startDate,
    endDate: state.endDate,
    autoRenew: state.autoRenew,
    nextBillingDate: state.nextBillingDate,
    badge: badgeFor(state.planCode),
    activeTradesCount: state.activeTradesCount,
    maxTrades: plan.maxTrades,
    effectiveCommissionRate: effectiveRateFor(state.planCode),
  };
}

function reject(status: number, code: string, message: string): never {
  throw new SubscriptionServiceError({ status, code, message });
}

export const subscriptionMockService = {
  /** Expuesto para tests: permite simular oficios activos y forzar conflictos. */
  __state: state,

  async getPlans(): Promise<SubscriptionPlan[]> {
    return PLANS.map((plan) => ({ ...plan }));
  },

  async getMySubscription(): Promise<ProfessionalSubscription> {
    return toResponse();
  },

  async checkout(request: SubscriptionCheckoutRequest): Promise<SubscriptionCheckoutResponse> {
    const method: string = request.paymentMethodCode;
    if (method === 'FUND') {
      reject(422, 'INSUFFICIENT_FUNDS', 'Fondos insuficientes en el medio de pago seleccionado (código: FUND)');
    }
    if (method !== 'APRO' && method !== 'WALLET') {
      reject(400, 'PAYMENT_DECLINED', `El pago fue rechazado por el emisor (código: ${method})`);
    }

    const plan = planFor(request.planCode);
    const amount =
      request.billingCycle === 'ANUAL' ? plan.annualPrice : plan.monthlyPrice;

    const periodDays = request.billingCycle === 'ANUAL' ? 365 : 30;
    if (state.planCode === request.planCode && state.status === 'ACTIVE') {
      return {
        subscriptionId: state.id ?? 101,
        planCode: plan.code,
        status: 'ACTIVE',
        transactionReference: state.transactionReference ?? 'SIM-SUB-idempotente',
        paymentStatus: 'APPROVED',
        amount,
        startDate: state.startDate ?? new Date().toISOString(),
        endDate: state.endDate ?? addDays(periodDays),
        message: `Ya sos suscriptor del ${plan.name}.`,
      };
    }

    state.planCode = plan.code;
    state.status = 'ACTIVE';
    state.autoRenew = true;
    state.id = state.id ?? 101;
    state.startDate = new Date().toISOString();
    state.endDate = addDays(periodDays);
    state.nextBillingDate = state.endDate;
    state.transactionReference = `SIM-SUB-${Math.random().toString(16).slice(2, 10)}`;

    return {
      subscriptionId: state.id,
      planCode: plan.code,
      status: 'ACTIVE',
      transactionReference: state.transactionReference,
      paymentStatus: 'APPROVED',
      amount,
      startDate: state.startDate,
      endDate: state.endDate,
      message: `Suscripción a ${plan.name} activada exitosamente.`,
    };
  },

  async cancelRenewal(): Promise<CancelRenewalResponse> {
    if (state.planCode === 'ESTANDAR' || state.status !== 'ACTIVE') {
      reject(
        409,
        'SUBSCRIPTION_CONFLICT',
        'No tenés una suscripción premium vigente para cancelar la renovación automática.',
      );
    }
    state.autoRenew = false;
    state.status = 'CANCELLED_PENDING_EXPIRATION';
    state.nextBillingDate = null;
    return {
      subscriptionId: state.id ?? 101,
      planCode: state.planCode,
      status: state.status,
      autoRenew: false,
      endDate: state.endDate ?? addDays(30),
      message: `La renovación automática fue desactivada. Tus beneficios se mantienen hasta ${state.endDate}.`,
    };
  },

  async getMyMetrics(): Promise<ProfessionalMetricsResponse> {
    if (!planFor(state.planCode).hasMetricsDashboard) {
      reject(
        403,
        'PLAN_UPGRADE_REQUIRED',
        'Esta herramienta analítica es exclusiva para suscriptores del Plan Max.',
      );
    }
    return {
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      zoneName: 'Palermo / CABA',
      averageQuotationPrice: 24500,
      medianPrice: 23000,
      minPrice: 12000,
      maxPrice: 45000,
      totalCompletedRequestsInZone: 128,
      averageAwardTimeHours: 3.5,
      demandTrend: 'ALTA',
    };
  },
};
