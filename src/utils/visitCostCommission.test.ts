/** Tests del aviso de comisión de plataforma sobre el costo de visita (onboarding y edición de perfil). */
import { describe, expect, it } from 'vitest';
import {
  buildVisitCostCommissionHelperText,
  buildVisitCostCommissionHelperTextForPlan,
  buildVisitCostCommissionNotice,
  estimateVisitCostCommission,
  formatCommissionPercent,
  resolveEffectiveCommission,
} from './visitCostCommission';

describe('formatCommissionPercent', () => {
  it('convierte la fracción en porcentaje sin espacio', () => {
    expect(formatCommissionPercent(0.1)).toBe('10%');
    expect(formatCommissionPercent(0.125)).toBe('12,5%');
  });
});

describe('estimateVisitCostCommission', () => {
  it('calcula la retención y el neto con la tasa indicada', () => {
    expect(estimateVisitCostCommission(10000, 0.1)).toEqual({
      grossAmount: 10000,
      commissionAmount: 1000,
      netAmount: 9000,
    });
    expect(estimateVisitCostCommission(10000, 0.15)).toEqual({
      grossAmount: 10000,
      commissionAmount: 1500,
      netAmount: 8500,
    });
  });

  it('redondea la comisión a centavos (mitad hacia arriba, como el backend)', () => {
    expect(estimateVisitCostCommission(1234.56, 0.1)).toEqual({
      grossAmount: 1234.56,
      commissionAmount: 123.46,
      netAmount: 1111.1,
    });
    expect(estimateVisitCostCommission(0.15, 0.1)).toEqual({
      grossAmount: 0.15,
      commissionAmount: 0.02,
      netAmount: 0.13,
    });
  });

  it('devuelve null si el importe no es un costo de visita válido', () => {
    for (const amount of [0, -5, Number.NaN, Number.POSITIVE_INFINITY, 10.123, 1000000.01]) {
      expect(estimateVisitCostCommission(amount, 0.1)).toBeNull();
    }
  });
});

describe('buildVisitCostCommissionHelperText', () => {
  it('sin tasa disponible no informa nada', () => {
    expect(buildVisitCostCommissionHelperText('10000', null)).toBe('');
  });

  it('sin importe válido muestra solo el aviso de comisión', () => {
    expect(buildVisitCostCommissionNotice(0.1)).toBe(
      'Se aplicará una comisión del 10% sobre el valor de la visita técnica.'
    );
    for (const raw of ['', '   ', 'abc', '0', '-1']) {
      expect(buildVisitCostCommissionHelperText(raw, 0.1)).toBe(buildVisitCostCommissionNotice(0.1));
    }
  });

  it('con importe válido agrega el desglose estimado', () => {
    expect(buildVisitCostCommissionHelperText('10000', 0.1)).toBe(
      'Se aplicará una comisión del 10% sobre el valor de la visita técnica. ' +
        'Si cobrás $ 10.000,00, la plataforma retiene $ 1.000,00 (10%) y recibís $ 9.000,00.'
    );
  });

  it('usa la tasa que informa el backend', () => {
    expect(buildVisitCostCommissionHelperText('10000', 0.125)).toBe(
      'Se aplicará una comisión del 12,5% sobre el valor de la visita técnica. ' +
        'Si cobrás $ 10.000,00, la plataforma retiene $ 1.250,00 (12,5%) y recibís $ 8.750,00.'
    );
  });
});

describe('resolveEffectiveCommission', () => {
  it('usa effectiveCommissionRate del backend sin derivarlo', () => {
    const commission = resolveEffectiveCommission({
      subscriptionRate: 0.05,
      baseRate: 0.1,
      discountPct: 50,
    });
    expect(commission).toEqual({
      effectiveRate: 0.05,
      isDerived: false,
      baseRate: 0.1,
      discountPct: 50,
    });
  });

  it('deriva del catálogo solo cuando el backend no informó la tasa', () => {
    expect(
      resolveEffectiveCommission({ subscriptionRate: null, baseRate: 0.1, discountPct: 100 })
        .effectiveRate,
    ).toBe(0);
    expect(
      resolveEffectiveCommission({ subscriptionRate: null, baseRate: 0.1, discountPct: 50 })
        .effectiveRate,
    ).toBe(0.05);
    expect(resolveEffectiveCommission({ subscriptionRate: null, baseRate: 0.1, discountPct: 50 }).isDerived).toBe(true);
  });

  it('el texto de ayuda usa la tasa efectiva del plan', () => {
    const commission = resolveEffectiveCommission({
      subscriptionRate: 0,
      baseRate: 0.1,
      discountPct: 100,
    });
    expect(buildVisitCostCommissionHelperTextForPlan('10000', commission)).toContain('0%');
  });
});
