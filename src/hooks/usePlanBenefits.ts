import { useMemo } from 'react';
import { resolvePlanBenefits } from '../utils/planBenefits';
import type {
  PlanBenefits,
  ProfessionalSubscription,
  SubscriptionPlan,
} from '../types/subscription';

/**
 * Deriva los beneficios vigentes combinando suscripción y catálogo.
 * Es una derivación pura: no dispara requests, así que puede usarse en varias
 * superficies sin duplicar peticiones.
 */
export function usePlanBenefits(
  subscription: ProfessionalSubscription | null,
  plans: readonly SubscriptionPlan[],
): PlanBenefits {
  return useMemo(() => resolvePlanBenefits(subscription, plans), [subscription, plans]);
}
