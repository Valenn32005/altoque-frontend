import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { planCheckoutPath } from '../constants/routes';
import { Button } from '../components/ui/Button';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { BillingCycleToggle } from '../components/plans/BillingCycleToggle';
import { PlanCard } from '../components/plans/PlanCard';
import { CancelRenewalDialog } from '../components/plans/CancelRenewalDialog';
import { useSubscriptionPlans } from '../hooks/useSubscriptionPlans';
import { useMySubscription } from '../hooks/useMySubscription';
import { usePlanBenefits } from '../hooks/usePlanBenefits';
import { formatDateTime } from '../utils/paymentFormat';
import type { BillingCycle, SubscriptionPlan } from '../types/subscription';

/** Comparativa de planes, estado del plan vigente y gestión de la renovación (US 30). */
export function PlansPage() {
  const { plans, isLoading: loadingPlans, error: plansError, retry: retryPlans } = useSubscriptionPlans();
  const {
    subscription,
    isLoading: loadingSubscription,
    error: subscriptionError,
    refetch,
  } = useMySubscription();
  const benefits = usePlanBenefits(subscription, plans);

  const [cycle, setCycle] = useState<BillingCycle>('MENSUAL');
  const navigate = useNavigate();
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const isLoading = loadingPlans || loadingSubscription;
  const isCurrent = (plan: SubscriptionPlan) => plan.code === benefits.planCode;
  const isScheduled = (plan: SubscriptionPlan) => subscription?.scheduledPlanCode === plan.code;
  const openCheckout = (plan: SubscriptionPlan) => navigate(planCheckoutPath(plan.code, cycle));
  const showSubscriptionDates = subscription !== null && subscription.planCode !== 'ESTANDAR';
  const canCancel =
    showSubscriptionDates &&
    subscription?.status === 'ACTIVE' &&
    subscription.autoRenew === true;

  const statusLabel =
    subscription?.status === 'CANCELLED_PENDING_EXPIRATION'
      ? `Cancelada (Vigente hasta ${formatDateTime(subscription.endDate)})`
      : null;

  return (
    <DashboardLayout variant="professional">
      <PageContainer variant="contained">
      <header className="text-center">
        <h1 className="text-3xl font-extrabold text-brand-ink" data-testid="plans-title">
          Elegí tu Plan Premium
        </h1>
        <p className="mt-2 text-brand-muted">
          Potenciá tu trabajo y conseguí más clientes
        </p>
      </header>

      <div className="mt-8 flex justify-center">
        <BillingCycleToggle value={cycle} onChange={setCycle} disabled={isLoading} />
      </div>

      {subscriptionError && (
        <p role="alert" className="mt-6 text-center text-sm text-brand-danger" data-testid="subscription-error">
          {subscriptionError}
        </p>
      )}

      {showSubscriptionDates && (
        <section
          className="mt-8 rounded-card border border-brand-line bg-brand-ice p-5 text-sm"
          data-testid="current-subscription"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-bold text-brand-ink">Tu plan vigente: {subscription?.planName}</p>
              <p className="mt-1 text-brand-muted">
                Ciclo {subscription?.billingCycle === 'ANUAL' ? 'anual' : 'mensual'} · Inicio{' '}
                {formatDateTime(subscription?.startDate)} · Fin {formatDateTime(subscription?.endDate)}
              </p>
              <p className="mt-1 text-brand-muted">
                Próxima facturación: {formatDateTime(subscription?.nextBillingDate)}
              </p>
              {statusLabel && <p className="mt-1 font-semibold text-brand-warning-ink">{statusLabel}</p>}
            </div>
            {canCancel && (
              <Button variant="outline" onClick={() => setShowCancelDialog(true)}>
                Cancelar renovación
              </Button>
            )}
          </div>
        </section>
      )}

      {subscription?.scheduledPlanCode && (
        <section
          role="note"
          data-testid="scheduled-plan"
          className="mt-4 rounded-card border border-brand-blue/30 bg-brand-blue-tint p-4 text-sm text-brand-ink"
        >
          <p className="font-semibold">
            Tu {subscription.scheduledPlanName} ya está pago y empieza el{' '}
            {formatDateTime(subscription.scheduledStartDate)}.
          </p>
          <p className="mt-1 text-brand-muted">
            Hasta entonces conservás los beneficios de tu {subscription.planName}.
          </p>
        </section>
      )}

      {plansError ? (
        <div className="mt-10 rounded-card border border-brand-danger-line bg-brand-danger-tint p-6 text-center">
          <p className="text-sm text-brand-danger-ink" data-testid="plans-error">
            {plansError}
          </p>
          <Button className="mt-4" variant="outline" onClick={() => void retryPlans()}>
            Reintentar
          </Button>
        </div>
      ) : isLoading ? (
        <div className="mt-10 grid gap-6 md:grid-cols-3" role="status" aria-label="Cargando planes">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-96 animate-pulse rounded-card border border-brand-line bg-brand-ice" />
          ))}
        </div>
      ) : (
        <div
          className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 pt-5 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0"
          data-testid="plans-grid"
        >
          {plans.map((plan) => (
            <PlanCard
              key={plan.code}
              plan={plan}
              cycle={cycle}
              isCurrent={isCurrent(plan)}
              isScheduled={isScheduled(plan)}
              onSubscribe={openCheckout}
            />
          ))}
        </div>
      )}

      {showCancelDialog && subscription && (
        <CancelRenewalDialog
          endDate={subscription.endDate}
          onClose={() => setShowCancelDialog(false)}
          onSuccess={() => {
            setShowCancelDialog(false);
            void refetch();
          }}
        />
      )}
      </PageContainer>
    </DashboardLayout>
  );
}
