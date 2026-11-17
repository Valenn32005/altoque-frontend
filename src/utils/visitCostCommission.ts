/**
 * Aviso de la comisión de plataforma sobre el costo de visita (onboarding y edición de perfil del
 * profesional).
 *
 * Es solo informativo: la tasa la informa el backend (`GET /api/v1/platform/commission-rate`, editable
 * desde el panel de administración) y el importe real de la comisión lo calcula él al confirmar el pago.
 */
import { isValidMoneyAmount, MAX_VISIT_COST } from './moneyAmount';
import { formatCurrency, formatPercent } from './paymentFormat';
import type { EffectiveCommission } from '../types/subscription';

/** `0.1` → `10%`, `0.125` → `12,5%` (sin el espacio que deja `formatPercent`). */
export function formatCommissionPercent(commissionRate: number): string {
  return formatPercent(commissionRate).replace(/\s/g, '');
}

export function buildVisitCostCommissionNotice(commissionRate: number): string {
  return `Se aplicará una comisión del ${formatCommissionPercent(commissionRate)} sobre el valor de la visita técnica.`;
}

export interface VisitCostCommissionEstimate {
  readonly grossAmount: number;
  readonly commissionAmount: number;
  readonly netAmount: number;
}

/**
 * Desglose estimado para un costo de visita: comisión redondeada a centavos (mitad hacia arriba,
 * igual que el backend) y neto. Se opera en centavos para evitar errores de aritmética flotante.
 * Devuelve `null` si el importe no es un costo de visita válido.
 */
export function estimateVisitCostCommission(
  amount: number,
  commissionRate: number
): VisitCostCommissionEstimate | null {
  if (!isValidMoneyAmount(amount) || amount > MAX_VISIT_COST) return null;
  const grossCents = Math.round(amount * 100);
  // toFixed(4) descarta el ruido flotante del producto (p. ej. 15 * 0.1) antes de redondear a centavos.
  const commissionCents = Math.round(Number((grossCents * commissionRate).toFixed(4)));
  return {
    grossAmount: grossCents / 100,
    commissionAmount: commissionCents / 100,
    netAmount: (grossCents - commissionCents) / 100,
  };
}

/**
 * Texto de ayuda del campo "Costo de visita": el aviso de comisión y, si lo ingresado es un importe
 * válido, el desglose estimado de lo que retiene la plataforma y lo que recibe el profesional.
 * Devuelve cadena vacía mientras la tasa no esté disponible (`null`): no se informa un valor supuesto.
 */
export function buildVisitCostCommissionHelperText(
  rawVisitCost: string,
  commissionRate: number | null
): string {
  if (commissionRate === null) return '';
  const notice = buildVisitCostCommissionNotice(commissionRate);
  const text = rawVisitCost.trim();
  const estimate = text === '' ? null : estimateVisitCostCommission(Number(text), commissionRate);
  if (estimate === null) return notice;
  return (
    `${notice} Si cobrás ${formatCurrency(estimate.grossAmount)}, ` +
    `la plataforma retiene ${formatCurrency(estimate.commissionAmount)} (${formatCommissionPercent(commissionRate)}) ` +
    `y recibís ${formatCurrency(estimate.netAmount)}.`
  );
}

/**
 * US 30: la fuente primaria es `effectiveCommissionRate` de la suscripción.
 * Solo se deriva del catálogo cuando el backend no informó la tasa.
 */
export function resolveEffectiveCommission(options: {
  subscriptionRate: number | null;
  baseRate: number | null;
  discountPct: number | null;
}): EffectiveCommission {
  if (typeof options.subscriptionRate === 'number') {
    return {
      effectiveRate: options.subscriptionRate,
      isDerived: false,
      baseRate: options.baseRate,
      discountPct: options.discountPct,
    };
  }
  const base = options.baseRate ?? 0;
  const discount = options.discountPct ?? 0;
  return {
    effectiveRate: Number((base * (1 - discount / 100)).toFixed(4)),
    isDerived: true,
    baseRate: options.baseRate,
    discountPct: options.discountPct,
  };
}

/** Texto de ayuda que usa la tasa efectiva del plan vigente. */
export function buildVisitCostCommissionHelperTextForPlan(
  rawVisitCost: string,
  commission: EffectiveCommission,
): string {
  return buildVisitCostCommissionHelperText(rawVisitCost, commission.effectiveRate);
}
