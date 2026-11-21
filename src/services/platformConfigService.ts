/**
 * Configuración global de la plataforma: tasa de comisión que AlToque retiene de cada cobro.
 *
 * La tasa viaja como fracción decimal (`0.1` = 10 %). La lee cualquier usuario autenticado (para
 * informarle al profesional cuánto recibe) y solo la cambia un administrador.
 */
import axios from 'axios';
import apiClient from './apiClient';
import type { SubscriptionPlan } from '../types/subscription';

const COMMISSION_RATE_URL = '/api/v1/platform/commission-rate';
const ADMIN_COMMISSION_RATE_URL = '/api/v1/admin/platform/commission-rate';
const ADMIN_PLANS_URL = '/api/v1/admin/platform/subscription-plans';
const ADMIN_PLAN_PRICES_URL = '/api/v1/admin/platform/subscription-plans/prices';

export const PLATFORM_CONFIG_ERROR_MESSAGES = {
  LOAD: 'No pudimos obtener la comisión de la plataforma. Intentá nuevamente.',
  SAVE: 'No pudimos guardar la comisión de la plataforma. Intentá nuevamente.',
  INVALID: 'La comisión debe ser mayor a 0 % y no superar el 100 %, con hasta dos decimales.',
  SAME_RATE: 'Ingresá un porcentaje distinto a la comisión vigente.',
  BAD_REQUEST: 'Revisá los valores ingresados e intentá nuevamente.',
  PLANS_LOAD: 'No pudimos obtener los planes premium. Intentá nuevamente.',
  PLANS_SAVE: 'No pudimos guardar los precios de los planes premium. Intentá nuevamente.',
  PLANS_INVALID: 'Cada plan premium necesita un precio mensual y uno anual mayores a 0, con hasta dos decimales.',
  PLANS_SAME: 'Modificá al menos un precio para guardar los cambios.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso de administrador para realizar esta acción.',
  NETWORK: 'No fue posible conectar con el servidor. Revisá tu conexión a internet.',
} as const;

export class PlatformConfigError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'PlatformConfigError';
    this.status = status;
  }
}

/** true si es una fracción válida para la tasa de comisión: 0 < tasa <= 1. */
export function isValidCommissionRate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 1;
}

function parseCommissionRate(data: unknown, fallbackMessage: string): number {
  const rate =
    typeof data === 'object' && data !== null
      ? (data as { commissionRate?: unknown }).commissionRate
      : undefined;
  if (!isValidCommissionRate(rate)) {
    throw new PlatformConfigError(fallbackMessage);
  }
  return rate;
}

function mapError(error: unknown, fallbackMessage: string): PlatformConfigError {
  if (error instanceof PlatformConfigError) return error;
  if (axios.isAxiosError(error)) {
    if (!error.response) return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.NETWORK);
    const status = error.response.status;
    if (status === 400) {
      return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.BAD_REQUEST, status);
    }
    if (status === 401) {
      return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.UNAUTHORIZED, status);
    }
    if (status === 403) return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.FORBIDDEN, status);
    return new PlatformConfigError(fallbackMessage, status);
  }
  return new PlatformConfigError(fallbackMessage);
}

export interface PlatformConfigService {
  /** Tasa de comisión vigente (fracción decimal). Disponible para cualquier usuario autenticado. */
  getCommissionRate(): Promise<number>;
  /**
   * Cambia la tasa de comisión (solo administrador). El backend notifica el cambio a todos los
   * profesionales con un texto fijo. Devuelve la tasa guardada.
   */
  updateCommissionRate(rate: number): Promise<number>;
  /** Planes premium vigentes con sus precios (solo administrador). */
  getPremiumPlans(): Promise<SubscriptionPlan[]>;
  /**
   * Cambia los precios de TODOS los planes premium juntos (solo administrador) y notifica a los
   * profesionales con un texto fijo. Devuelve los planes guardados.
   */
  updatePlanPrices(prices: readonly PlanPriceInput[]): Promise<SubscriptionPlan[]>;
}

export interface PlanPriceInput {
  readonly code: string;
  readonly monthlyPrice: number;
  readonly annualPrice: number;
}

const platformConfigServiceReal: PlatformConfigService = {
  async getCommissionRate() {
    try {
      const response = await apiClient.get<unknown>(COMMISSION_RATE_URL);
      return parseCommissionRate(response.data, PLATFORM_CONFIG_ERROR_MESSAGES.LOAD);
    } catch (error: unknown) {
      throw mapError(error, PLATFORM_CONFIG_ERROR_MESSAGES.LOAD);
    }
  },

  async updateCommissionRate(rate) {
    try {
      const response = await apiClient.put<unknown>(ADMIN_COMMISSION_RATE_URL, {
        commissionRate: rate,
      });
      return parseCommissionRate(response.data, PLATFORM_CONFIG_ERROR_MESSAGES.SAVE);
    } catch (error: unknown) {
      throw mapError(error, PLATFORM_CONFIG_ERROR_MESSAGES.SAVE);
    }
  },

  async getPremiumPlans() {
    try {
      const response = await apiClient.get<SubscriptionPlan[]>(ADMIN_PLANS_URL);
      return response.data;
    } catch (error: unknown) {
      throw mapError(error, PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_LOAD);
    }
  },

  async updatePlanPrices(prices) {
    try {
      const response = await apiClient.put<SubscriptionPlan[]>(ADMIN_PLAN_PRICES_URL, {
        plans: prices,
      });
      return response.data;
    } catch (error: unknown) {
      throw mapError(error, PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_SAVE);
    }
  },
};

/** Modo mock (`VITE_ENABLE_MOCK_API`): tasa en memoria, arranca en 10 %. */
let mockCommissionRate = 0.1;

let mockPremiumPlans: SubscriptionPlan[] = [
  {
    code: 'PRO',
    name: 'Plan Pro',
    description: null,
    monthlyPrice: 10000,
    annualPrice: 100000,
    maxTrades: 3,
    visitCommissionDiscountPct: 10,
    searchPriorityWeight: 2,
    hasEarlyAlerts: true,
    hasUrgentPriority: false,
    hasMetricsDashboard: false,
    badge: 'PRO',
  },
  {
    code: 'MAX',
    name: 'Plan Max',
    description: null,
    monthlyPrice: 20000,
    annualPrice: 200000,
    maxTrades: null,
    visitCommissionDiscountPct: 20,
    searchPriorityWeight: 3,
    hasEarlyAlerts: true,
    hasUrgentPriority: true,
    hasMetricsDashboard: true,
    badge: 'MAX',
  },
];

const platformConfigServiceMock: PlatformConfigService = {
  async getCommissionRate() {
    return mockCommissionRate;
  },
  async updateCommissionRate(rate) {
    if (!isValidCommissionRate(rate)) {
      throw new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.INVALID, 400);
    }
    mockCommissionRate = rate;
    return mockCommissionRate;
  },
  async getPremiumPlans() {
    return mockPremiumPlans;
  },
  async updatePlanPrices(prices) {
    if (
      prices.length !== mockPremiumPlans.length ||
      prices.some((price) => !(price.monthlyPrice > 0) || !(price.annualPrice > 0))
    ) {
      throw new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_INVALID, 400);
    }
    mockPremiumPlans = mockPremiumPlans.map((plan) => {
      const next = prices.find((price) => price.code === plan.code);
      return next
        ? { ...plan, monthlyPrice: next.monthlyPrice, annualPrice: next.annualPrice }
        : plan;
    });
    return mockPremiumPlans;
  },
};

export const platformConfigService: PlatformConfigService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? platformConfigServiceMock
    : platformConfigServiceReal;
