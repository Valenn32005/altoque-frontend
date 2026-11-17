import { Check } from 'lucide-react';

export interface PlanBenefitsListProps {
  readonly benefits: readonly string[];
}

/** Bullets derivados del catálogo; el texto nunca se hardcodea en el componente. */
export function PlanBenefitsList({ benefits }: PlanBenefitsListProps) {
  return (
    <ul className="space-y-2" data-testid="plan-benefits">
      {benefits.map((benefit) => (
        <li key={benefit} className="flex items-start gap-2 text-sm text-brand-ink">
          <Check aria-hidden="true" className="mt-0.5 h-4 w-4 flex-none text-brand-green" />
          <span>{benefit}</span>
        </li>
      ))}
    </ul>
  );
}
