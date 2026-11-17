import { describe, expect, it } from 'vitest';
import type { SubscriptionPlan } from '../types/subscription';
import {
  buildTradeLimitState,
  derivePlanBenefitBullets,
  planDisplayPrice,
  resolvePlanBenefits,
} from './planBenefits';

const standard: SubscriptionPlan = {
  code: 'ESTANDAR',
  name: 'Plan Estándar',
  monthlyPrice: 0,
  annualPrice: 0,
  maxTrades: 2,
  visitCommissionDiscountPct: 0,
  searchPriorityWeight: 0,
  hasEarlyAlerts: false,
  hasUrgentPriority: false,
  hasMetricsDashboard: false,
  badge: null,
};

const pro: SubscriptionPlan = {
  ...standard,
  code: 'PRO',
  name: 'Plan Pro',
  monthlyPrice: 4999,
  annualPrice: 49990,
  maxTrades: null,
  visitCommissionDiscountPct: 50,
  hasEarlyAlerts: true,
  badge: 'PRO',
};

describe('derivePlanBenefitBullets', () => {
  it('deriva el límite de maxTrades sin hardcodear oficios', () => {
    expect(derivePlanBenefitBullets(standard)).toContain('Hasta 2 oficios activos');
    expect(derivePlanBenefitBullets(pro)).toContain('Oficios ilimitados');
  });

  it('deriva el descuento de comisión y los flags', () => {
    const bullets = derivePlanBenefitBullets(pro);
    expect(bullets).toContain('Comisión reducida al 50 % en visitas técnicas');
    expect(bullets).toContain('Alertas anticipadas de nuevas solicitudes');
  });
});

describe('buildTradeLimitState', () => {
  it('deshabilita el resto al alcanzar el tope y vuelve a habilitar al deseleccionar', () => {
    const atLimit = buildTradeLimitState({
      maxTrades: 2,
      selectedCount: 2,
      showUpgradeCta: true,
    });
    expect(atLimit.isAtLimit).toBe(true);
    expect(atLimit.showUpgradeCta).toBe(true);
    expect(atLimit.notice).toContain('hasta 2 oficios activos');

    const below = buildTradeLimitState({
      maxTrades: 2,
      selectedCount: 1,
      showUpgradeCta: true,
    });
    expect(below.notice).toBeNull();
    expect(below.showUpgradeCta).toBe(false);
  });

  it('nunca bloquea cuando maxTrades es null', () => {
    const unlimited = buildTradeLimitState({
      maxTrades: null,
      selectedCount: 8,
      showUpgradeCta: true,
    });
    expect(unlimited.isAtLimit).toBe(false);
    expect(unlimited.notice).toBeNull();
  });
});

describe('resolvePlanBenefits', () => {
  it('cae al Estándar implícito cuando no hay suscripción', () => {
    const benefits = resolvePlanBenefits(null, [standard, pro]);
    expect(benefits.planCode).toBe('ESTANDAR');
    expect(benefits.maxTrades).toBe(2);
    expect(benefits.badge).toBeNull();
  });

  it('usa la suscripción vigente aunque el catálogo no cargó', () => {
    const benefits = resolvePlanBenefits(
      {
        id: 1,
        planCode: 'PRO',
        planName: 'Plan Pro',
        billingCycle: 'MENSUAL',
        status: 'ACTIVE',
        startDate: null,
        endDate: null,
        autoRenew: true,
        nextBillingDate: null,
        badge: 'PRO',
        activeTradesCount: 3,
        maxTrades: null,
        effectiveCommissionRate: 0.05,
      },
      [],
    );
    expect(benefits.maxTrades).toBe(2);
    expect(benefits.activeTradesCount).toBe(3);
  });
});

describe('planDisplayPrice', () => {
  it('usa el precio anual del catálogo sin recalcularlo', () => {
    expect(planDisplayPrice(pro, 'ANUAL')).toEqual({ amount: 49990, suffix: '/año' });
    expect(planDisplayPrice(pro, 'MENSUAL')).toEqual({ amount: 4999, suffix: '/mes' });
  });
});
