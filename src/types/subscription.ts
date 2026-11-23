/** US 30: tipos inmutables con paridad exacta de los DTOs del backend. */

export type PlanCode = 'ESTANDAR' | 'PRO' | 'MAX';
export type PlanBadge = 'PRO' | 'MAX';
export type BillingCycle = 'MENSUAL' | 'ANUAL';
export type SubscriptionStatus =
  | 'ACTIVE'
  | 'CANCELLED_PENDING_EXPIRATION'
  | 'EXPIRED'
  | 'SCHEDULED';
export type DemandTrend = 'BAJA' | 'MEDIA' | 'ALTA';

/** Catálogo comercial: `GET /api/v1/subscriptions/plans`. */
export interface SubscriptionPlan {
  readonly code: PlanCode;
  readonly name: string;
  readonly description?: string | null;
  readonly monthlyPrice: number;
  readonly annualPrice: number;
  /** `null` = oficios ilimitados. */
  readonly maxTrades: number | null;
  readonly visitCommissionDiscountPct: number;
  readonly searchPriorityWeight: number;
  readonly hasEarlyAlerts: boolean;
  readonly hasUrgentPriority: boolean;
  readonly hasMetricsDashboard: boolean;
  readonly badge: PlanBadge | null;
  /** Solo el plan premium con más suscripciones vigentes. Ausente en backends anteriores. */
  readonly mostPopular?: boolean;
}

/** Suscripción vigente: `GET /api/v1/professionals/me/subscription`. */
export interface ProfessionalSubscription {
  readonly id: number | null;
  readonly planCode: PlanCode;
  readonly planName: string;
  readonly billingCycle: BillingCycle | null;
  readonly status: SubscriptionStatus | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly autoRenew: boolean;
  readonly nextBillingDate: string | null;
  readonly badge: PlanBadge | null;
  readonly activeTradesCount: number;
  readonly maxTrades: number | null;
  /**
   * Tasa efectiva de comisión de visitas ya ajustada por el plan (escala 4, HALF_UP).
   * `null` cuando el backend no pudo resolver la configuración base.
   */
  readonly effectiveCommissionRate: number | null;
  /** Plan ya pagado que empieza al terminar el vigente; ausente si no hay cambio programado. */
  readonly scheduledPlanCode?: PlanCode | null;
  readonly scheduledPlanName?: string | null;
  readonly scheduledBillingCycle?: BillingCycle | null;
  readonly scheduledStartDate?: string | null;
}

export interface SubscriptionCheckoutRequest {
  readonly planCode: Exclude<PlanCode, 'ESTANDAR'>;
  readonly billingCycle: BillingCycle;
  readonly paymentMethodCode: 'APRO' | 'OTHE' | 'FUND' | 'WALLET';
}

export interface SubscriptionCheckoutResponse {
  readonly subscriptionId: number;
  readonly planCode: string;
  readonly status: string;
  readonly transactionReference: string;
  readonly paymentStatus: string;
  readonly amount: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly message: string;
}

export interface CancelRenewalResponse {
  readonly subscriptionId: number;
  readonly planCode: string;
  readonly status: string;
  readonly autoRenew: boolean;
  readonly endDate: string;
  readonly message: string;
}

/** Métricas de mercado: `GET /api/v1/professionals/me/metrics`. */
export interface ProfessionalMetricsResponse {
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly zoneName: string | null;
  readonly averageQuotationPrice: number;
  readonly medianPrice: number | null;
  readonly minPrice: number | null;
  readonly maxPrice: number | null;
  readonly totalCompletedRequestsInZone: number;
  readonly averageAwardTimeHours: number | null;
  readonly demandTrend: DemandTrend | null;
}

/** Beneficios combinados de suscripción + catálogo. */
export interface PlanBenefits {
  readonly planCode: PlanCode;
  readonly planName: string;
  readonly maxTrades: number | null;
  readonly activeTradesCount: number;
  readonly visitCommissionDiscountPct: number;
  readonly hasMetricsDashboard: boolean;
  readonly badge: PlanBadge | null;
}

/** Estado del selector de oficios. */
export interface TradeLimitState {
  readonly maxTrades: number | null;
  readonly selectedCount: number;
  readonly isAtLimit: boolean;
  readonly isOverLimit: boolean;
  readonly notice: string | null;
  readonly showUpgradeCta: boolean;
}

/** Comisión informativa del aviso de visitas técnicas. */
export interface EffectiveCommission {
  /** Tasa efectiva final, ya ajustada. */
  readonly effectiveRate: number;
  /** `true` cuando el backend no informó la tasa y hubo que derivarla. */
  readonly isDerived: boolean;
  readonly baseRate: number | null;
  readonly discountPct: number | null;
}

/** Medios de pago amigables de la UI (los códigos técnicos viven en el servicio). */
export type FriendlyPaymentMethod = 'card' | 'wallet';

/** Error de negocio de la API de suscripciones. El código viaja en `body.error`. */
export class SubscriptionServiceError extends Error {
  readonly status: number | null;
  readonly code: string | null;
  readonly isNetworkError: boolean;

  constructor(options: {
    message: string;
    status?: number | null;
    code?: string | null;
    isNetworkError?: boolean;
  }) {
    super(options.message);
    this.name = 'SubscriptionServiceError';
    this.status = options.status ?? null;
    this.code = options.code ?? null;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

/** Extrae `{ error, message }` de un body de error US 30, cualquiera sea su forma. */
export function readSubscriptionErrorBody(
  error: unknown,
): { code: string | null; message: string | null; status: number | null } {
  if (typeof error !== 'object' || error === null) {
    return { code: null, message: null, status: null };
  }
  const candidate = error as Record<string, unknown>;
  const response =
    typeof candidate.response === 'object' && candidate.response !== null
      ? (candidate.response as Record<string, unknown>)
      : null;
  const data =
    response && typeof response.data === 'object' && response.data !== null
      ? (response.data as Record<string, unknown>)
      : candidate;

  const rawCode = data.error ?? candidate.error ?? candidate.code;
  const rawMessage = data.message ?? candidate.message;
  const rawStatus =
    candidate.status ??
    (response ? response.status : undefined) ??
    candidate.statusCode;

  return {
    code: typeof rawCode === 'string' ? rawCode : null,
    message: typeof rawMessage === 'string' && rawMessage.trim() ? rawMessage : null,
    status: typeof rawStatus === 'number' ? rawStatus : null,
  };
}
