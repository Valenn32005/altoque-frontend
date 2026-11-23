import { Crown } from 'lucide-react';
import { Button } from '../ui/Button';
import { formatCurrency } from '../../utils/paymentFormat';
import { derivePlanBenefitBullets, planDisplayPrice } from '../../utils/planBenefits';
import { PlanBenefitsList } from './PlanBenefitsList';
import type { BillingCycle, SubscriptionPlan } from '../../types/subscription';

export interface PlanCardProps {
  readonly plan: SubscriptionPlan;
  readonly cycle: BillingCycle;
  readonly isCurrent: boolean;
  /** Plan ya pagado que empieza cuando termine el vigente. */
  readonly isScheduled?: boolean;
  readonly onSubscribe: (plan: SubscriptionPlan) => void;
}

/** Tarjeta comparativa: nombre, precio del catálogo, beneficios derivados y CTA. */
export function PlanCard({ plan, cycle, isCurrent, isScheduled = false, onSubscribe }: PlanCardProps) {
  const { amount, suffix } = planDisplayPrice(plan, cycle);
  const ctaLabel =
    plan.code === 'ESTANDAR'
      ? isCurrent
        ? 'Tu Plan Actual'
        : 'Plan Estándar'
      : isCurrent
        ? 'Tu Plan Actual'
        : isScheduled
          ? 'Programado'
          : plan.code === 'MAX'
          ? 'Hacete Max'
          : 'Suscribirse';
  const headingId = `plan-${plan.code}-name`;

  return (
    <article
      aria-labelledby={headingId}
      data-testid={`plan-card-${plan.code}`}
      className={`relative flex w-[82%] flex-none snap-center flex-col rounded-card border bg-white p-6 shadow-sm md:w-auto md:flex-initial ${
        plan.badge === 'MAX' ? 'border-brand-warning-line' : 'border-brand-line'
      }`}
    >
      {plan.mostPopular === true && (
        <span className="absolute -top-3 left-6 rounded-full bg-brand-warning px-3 py-1 text-xs font-bold text-white">
          ¡Más Popular!
        </span>
      )}
      {plan.badge === 'MAX' && (
        <Crown aria-hidden="true" className="absolute right-5 top-5 h-6 w-6 text-brand-warning" />
      )}

      <h2 id={headingId} className="text-xl font-bold text-brand-ink">
        {plan.name}
      </h2>
      {plan.description && <p className="mt-1 text-sm text-brand-muted">{plan.description}</p>}

      <p className="mt-5 flex items-baseline gap-1" data-testid={`plan-price-${plan.code}`}>
        <span className="text-3xl font-extrabold text-brand-ink">{formatCurrency(amount)}</span>
        <span className="text-sm text-brand-muted">{suffix}</span>
      </p>

      <div className="mt-6 flex-1">
        <PlanBenefitsList benefits={derivePlanBenefitBullets(plan)} />
      </div>

      <Button
        variant={plan.badge === 'MAX' ? 'secondary' : 'brand-blue'}
        size="lg"
        shape="pill"
        className="mt-6 w-full"
        disabled={isCurrent || isScheduled || plan.code === 'ESTANDAR'}
        aria-disabled={isCurrent || isScheduled || plan.code === 'ESTANDAR'}
        onClick={() => onSubscribe(plan)}
      >
        {ctaLabel}
      </Button>
    </article>
  );
}
