/** Derivación de beneficios y estado de límite desde el catálogo del backend (US 30). */
import {
  type BillingCycle,
  type PlanBenefits,
  type PlanCode,
  type ProfessionalSubscription,
  type SubscriptionPlan,
  type TradeLimitState,
} from '../types/subscription';

/** Tope fijo del Plan Estándar cuando el catálogo todavía no cargó. */
export const STANDARD_MAX_TRADES_FALLBACK = 2;

export const TRADE_LIMIT_NOTICE =
  'El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max';

export const UPGRADE_CTA_LABEL = 'Elegí tu Plan Premium';

/** Bullets de la tarjeta: se derivan de los campos del catálogo, nunca se hardcodean. */
export function derivePlanBenefitBullets(plan: SubscriptionPlan): string[] {
  const bullets: string[] = [];

  if (plan.maxTrades === null) {
    bullets.push('Oficios ilimitados');
  } else {
    bullets.push(`Hasta ${plan.maxTrades} oficios activos`);
  }

  if (plan.visitCommissionDiscountPct === 0) {
    bullets.push('Comisión estándar en visitas técnicas');
  } else if (plan.visitCommissionDiscountPct === 100) {
    bullets.push('0 % de comisión en visitas técnicas');
  } else {
    bullets.push(
      `Comisión reducida al ${plan.visitCommissionDiscountPct} % en visitas técnicas`,
    );
  }

  if (plan.hasEarlyAlerts) bullets.push('Alertas anticipadas de nuevas solicitudes');
  if (plan.hasUrgentPriority) bullets.push('Prioridad máxima en búsquedas y urgencias');
  if (plan.hasMetricsDashboard) bullets.push('Panel de métricas e insights de tu zona');
  if (plan.badge !== null) {
    bullets.push(`Insignia "Profesional ${plan.badge}" visible en tu perfil y cotizaciones`);
  }

  return bullets;
}

/** Beneficios del plan vigente; si falta el catálogo cae al Estándar implícito. */
export function resolvePlanBenefits(
  subscription: ProfessionalSubscription | null,
  plans: readonly SubscriptionPlan[],
): PlanBenefits {
  const planCode: PlanCode = subscription?.planCode ?? 'ESTANDAR';
  const plan = plans.find((candidate) => candidate.code === planCode);

  if (!plan) {
    return {
      planCode: 'ESTANDAR',
      planName: subscription?.planName ?? 'Plan Estándar',
      maxTrades: STANDARD_MAX_TRADES_FALLBACK,
      activeTradesCount: subscription?.activeTradesCount ?? 0,
      visitCommissionDiscountPct: 0,
      hasMetricsDashboard: false,
      badge: null,
    };
  }

  return {
    planCode: plan.code,
    planName: plan.name,
    maxTrades: plan.maxTrades,
    activeTradesCount: subscription?.activeTradesCount ?? 0,
    visitCommissionDiscountPct: plan.visitCommissionDiscountPct,
    hasMetricsDashboard: plan.hasMetricsDashboard,
    badge: plan.badge,
  };
}

/** Estado del selector de oficios; `maxTrades === null` nunca bloquea. */
export function buildTradeLimitState(options: {
  maxTrades: number | null;
  selectedCount: number;
  notice?: string | null;
  showUpgradeCta: boolean;
}): TradeLimitState {
  const { maxTrades, selectedCount, notice, showUpgradeCta } = options;
  const isOverLimit = maxTrades !== null && selectedCount > maxTrades;
  const isAtLimit = maxTrades !== null && selectedCount >= maxTrades;

  return {
    maxTrades,
    selectedCount,
    isAtLimit,
    isOverLimit,
    notice: isAtLimit ? (notice ?? TRADE_LIMIT_NOTICE) : null,
    showUpgradeCta: showUpgradeCta && isAtLimit,
  };
}

/** Precio a exhibir según el ciclo seleccionado. */
export function planDisplayPrice(
  plan: SubscriptionPlan,
  cycle: BillingCycle,
): { amount: number; suffix: string } {
  return cycle === 'ANUAL'
    ? { amount: plan.annualPrice, suffix: '/año' }
    : { amount: plan.monthlyPrice, suffix: '/mes' };
}
