/**
 * Pasarela de pago de la suscripción premium (US 30). Misma estructura que el pago de la
 * contratación del cliente (medio de pago a la izquierda, detalle a la derecha), en azul.
 *
 * - El monto sale del catálogo del servidor; solo viajan el plan, el ciclo y el código del medio.
 * - Si hay otro plan vigente, se avisa que el nuevo empieza cuando termine el actual: nunca lo
 *   reemplaza.
 */
import { useMemo, useState } from 'react';
import { CheckCircle2, CalendarClock, Info } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { CardPaymentForm } from '../components/payments/CardPaymentForm';
import { WalletCheckout } from '../components/payments/WalletCheckout';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { PageContainer } from '../components/ui/PageContainer';
import { PLANS_PATH } from '../constants/routes';
import { useCheckoutSubscription } from '../hooks/useCheckoutSubscription';
import { useAuth } from '../hooks/useAuth';
import { useWallet } from '../hooks/useWallet';
import { useMySubscription } from '../hooks/useMySubscription';
import { useSubscriptionPlans } from '../hooks/useSubscriptionPlans';
import { formatCurrency, formatDateTime } from '../utils/paymentFormat';
import { derivePlanBenefitBullets, planDisplayPrice } from '../utils/planBenefits';
import type {
  BillingCycle,
  SubscriptionCheckoutResponse,
} from '../types/subscription';

type Method = 'CARD' | 'WALLET';

export function SubscriptionCheckoutPage() {
  const { planCode } = useParams<{ planCode: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const cycle: BillingCycle = searchParams.get('ciclo') === 'ANUAL' ? 'ANUAL' : 'MENSUAL';

  const { plans, isLoading: loadingPlans, error: plansError, retry } = useSubscriptionPlans();
  const { subscription, isLoading: loadingSubscription } = useMySubscription();
  const { checkout, isSubmitting, error, clearError } = useCheckoutSubscription();
  const { user } = useAuth();
  const wallet = useWallet();

  const [method, setMethod] = useState<Method>('CARD');
  const [result, setResult] = useState<SubscriptionCheckoutResponse | null>(null);

  const plan = useMemo(
    () => plans.find((candidate) => candidate.code === planCode?.toUpperCase()) ?? null,
    [plans, planCode],
  );
  const isContractable = plan !== null && (plan.code === 'PRO' || plan.code === 'MAX');
  const hasCurrentPremium =
    subscription !== null && subscription.planCode !== 'ESTANDAR' && subscription.endDate !== null;
  const isSamePlan = hasCurrentPremium && plan !== null && subscription.planCode === plan.code;
  const isChange = hasCurrentPremium && !isSamePlan;
  const alreadyScheduled = subscription?.scheduledPlanCode != null;
  const isLoading = loadingPlans || loadingSubscription;

  const pay = async (code: 'APRO' | 'OTHE' | 'FUND' | 'WALLET') => {
    if (plan === null || !isContractable) return;
    clearError();
    const response = await checkout({
      planCode: plan.code === 'MAX' ? 'MAX' : 'PRO',
      billingCycle: cycle,
      paymentMethodCode: code,
    });
    if (response) {
      setResult(response);
    } else if (code === 'WALLET') {
      // Ante un rechazo (por ejemplo fondos insuficientes) se refresca el saldo del servidor.
      void wallet.reload();
    }
  };

  const renderBody = () => {
    if (isLoading) {
      return (
        <div role="status" aria-label="Cargando plan" className="rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
          Cargando plan...
        </div>
      );
    }
    if (plansError) {
      return (
        <div role="alert" className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm font-medium text-brand-red">
          {plansError}
          <button type="button" onClick={retry} className="ml-3 font-semibold text-brand-blue underline">
            Reintentar
          </button>
        </div>
      );
    }
    if (plan === null || !isContractable) {
      return (
        <div data-testid="checkout-unavailable" className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-brand-ink">Ese plan no está disponible para contratar.</p>
          <Link to={PLANS_PATH} className="mt-4 inline-flex rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue-dark">
            Ver planes
          </Link>
        </div>
      );
    }

    if (result !== null) {
      const scheduled = result.status === 'SCHEDULED';
      return (
        <div data-testid="checkout-success" className="rounded-card border border-brand-blue/30 bg-brand-blue-tint p-8 text-center shadow-sm">
          {scheduled ? (
            <CalendarClock className="mx-auto h-10 w-10 text-brand-blue" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mx-auto h-10 w-10 text-brand-blue" aria-hidden="true" />
          )}
          <h2 className="mt-3 font-heading text-xl font-bold text-brand-ink">
            {scheduled ? '¡Cambio de plan programado!' : '¡Suscripción activada!'}
          </h2>
          <p className="mt-2 text-sm text-brand-muted">{result.message}</p>
          <p className="mt-2 text-sm text-brand-muted">
            {scheduled ? 'Empieza el' : 'Vigente hasta el'}{' '}
            <span className="font-semibold text-brand-ink">
              {formatDateTime(scheduled ? result.startDate : result.endDate)}
            </span>
          </p>
          <p className="mt-2 text-xs text-brand-muted">
            Referencia: <span className="font-mono">{result.transactionReference}</span>
          </p>
          <Button className="mt-6" variant="brand-blue" onClick={() => navigate(PLANS_PATH)}>
            Volver a mis planes
          </Button>
        </div>
      );
    }

    const { amount, suffix } = planDisplayPrice(plan, cycle);

    if (isSamePlan) {
      return (
        <div role="status" className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-brand-ink">Ya tenés el {plan.name} vigente.</p>
          <Link to={PLANS_PATH} className="mt-4 inline-flex rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue-dark">
            Volver a mis planes
          </Link>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-8 min-[992px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {isChange && subscription !== null && (
            <div
              role="note"
              data-testid="plan-change-warning"
              className="flex gap-3 rounded-card border border-brand-warning-line bg-brand-warning-tint p-4 text-sm text-brand-warning-ink"
            >
              <Info className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
              <p>
                <span className="font-semibold">Tu {subscription.planName} sigue vigente hasta el{' '}
                {formatDateTime(subscription.endDate)}.</span>{' '}
                El {plan.name} se cobra ahora y empieza recién cuando termine el actual: no lo
                reemplaza ni lo cancela, así no perdés los días que ya pagaste.
              </p>
            </div>
          )}
          {alreadyScheduled && isChange && (
            <Alert variant="error" title="Ya tenés un cambio programado">
              Tu {subscription?.scheduledPlanName} empieza el {formatDateTime(subscription?.scheduledStartDate)}.
              {' '}Esperá a que empiece para cambiar de plan otra vez.
            </Alert>
          )}

          <section aria-labelledby="payment-method-title" className="space-y-4">
            <h2 id="payment-method-title" className="font-heading text-lg font-bold text-brand-ink">
              Medio de pago
            </h2>

            <div role="radiogroup" aria-labelledby="payment-method-title" className="space-y-2">
              {(
                [
                  ['CARD', 'Tarjeta de crédito/débito', 'Pagás con una tarjeta de prueba y elegís el resultado de la simulación.'],
                  ['WALLET', 'Billetera virtual', 'Débito simulado desde tu billetera.'],
                ] as const
              ).map(([value, label, description]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-3 rounded-card border p-3 text-sm transition ${
                    method === value
                      ? 'border-brand-blue bg-brand-blue-tint'
                      : 'border-brand-line bg-white hover:bg-brand-ice'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={value}
                    checked={method === value}
                    onChange={() => {
                      clearError();
                      setMethod(value);
                    }}
                    disabled={isSubmitting}
                    className="mt-0.5 h-4 w-4 accent-brand-blue"
                  />
                  <span>
                    <span className="block font-semibold text-brand-ink">{label}</span>
                    <span className="block text-xs text-brand-muted">{description}</span>
                  </span>
                </label>
              ))}
            </div>

            {error && (
              <p role="alert" data-testid="checkout-error" className="rounded-card border border-brand-red/30 bg-brand-red-tint p-3 text-sm font-medium text-brand-red">
                {error}
              </p>
            )}

            {method === 'CARD' ? (
              <CardPaymentForm
                accent="blue"
                isSubmitting={isSubmitting}
                submitLabel={isSubmitting ? 'Procesando pago...' : `Pagar ${formatCurrency(amount)} con tarjeta de prueba →`}
                submitDisabled={alreadyScheduled && isChange}
                onSubmit={(code) => void pay(code)}
              />
            ) : (
              <WalletCheckout
                accent="blue"
                customerName={user?.fullName ?? 'Profesional'}
                customerEmail={user?.email ?? null}
                amount={amount}
                amountLabel={`${plan.name} (${cycle === 'ANUAL' ? 'anual' : 'mensual'})`}
                payNowLabel="Total a pagar ahora"
                wallet={wallet.wallet}
                walletStatus={wallet.status}
                walletError={wallet.error?.message ?? null}
                onRetryWallet={() => void wallet.reload()}
                isTopUpLoading={wallet.isTopUpLoading}
                topUpError={wallet.topUpError}
                onCloseTopUpError={wallet.dismissTopUpError}
                onTopUp={wallet.topUp}
                isSubmitting={isSubmitting}
                submitLabel={isSubmitting ? 'Procesando pago...' : 'Pagar con billetera virtual'}
                submitDisabled={alreadyScheduled && isChange}
                onPay={() => void pay('WALLET')}
              />
            )}
          </section>
        </div>

        <aside
          aria-labelledby="checkout-summary-title"
          className="order-first h-fit rounded-card border border-brand-line bg-white p-5 shadow-sm min-[992px]:sticky min-[992px]:top-4 min-[992px]:order-none"
        >
          <h2 id="checkout-summary-title" className="font-heading text-base font-bold text-brand-ink">
            Detalle de la suscripción
          </h2>
          <dl className="mt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">Plan</dt>
              <dd data-testid="checkout-plan" className="text-right font-semibold text-brand-ink">{plan.name}</dd>
            </div>
            <div className="mt-2 flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">Frecuencia</dt>
              <dd className="font-semibold text-brand-ink">{cycle === 'ANUAL' ? 'Anual' : 'Mensual'}</dd>
            </div>
            <div className="mt-2 flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">Empieza</dt>
              <dd data-testid="checkout-start" className="text-right font-semibold text-brand-ink">
                {isChange && subscription !== null ? formatDateTime(subscription.endDate) : 'Hoy'}
              </dd>
            </div>
            <div className="mt-3 flex justify-between gap-4 border-t border-brand-line pt-3">
              <dt className="font-semibold text-brand-ink">Total a pagar ahora</dt>
              <dd data-testid="checkout-amount" className="text-lg font-bold text-brand-blue-dark">
                {formatCurrency(amount)}{suffix}
              </dd>
            </div>
          </dl>
          <ul className="mt-4 space-y-1.5 text-xs text-brand-muted">
            {derivePlanBenefitBullets(plan).map((bullet) => (
              <li key={bullet} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-brand-blue" aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-brand-muted">
            Se renueva automáticamente; podés cancelar la renovación desde Planes cuando quieras.
          </p>
        </aside>
      </div>
    );
  };

  return (
    <DashboardLayout variant="professional">
      <PageContainer data-testid="subscription-checkout-page" className="space-y-6">
        <header className="space-y-2">
          <p className="text-sm text-brand-muted">
            {plan !== null ? `${plan.name} › ${method === 'WALLET' ? 'Billetera virtual' : 'Pago'}` : 'Pago'}
          </p>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">Suscribirme y pagar</h1>
        </header>

        <PageContainer variant="wide" className="space-y-6">
          <Alert variant="warning" title="Entorno de pruebas">
            Entorno de pruebas — No se requieren datos reales de tarjeta ni se realiza ningún cobro
            monetario efectivo.
          </Alert>
          {renderBody()}
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
