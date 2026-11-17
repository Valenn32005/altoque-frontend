import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button';
import { useCheckoutSubscription } from '../../hooks/useCheckoutSubscription';
import { formatCurrency } from '../../utils/paymentFormat';
import { planDisplayPrice } from '../../utils/planBenefits';
import type { BillingCycle, FriendlyPaymentMethod, SubscriptionPlan } from '../../types/subscription';

export interface CheckoutModalProps {
  readonly plan: SubscriptionPlan;
  readonly cycle: BillingCycle;
  readonly onClose: () => void;
  readonly onSuccess: (reference: string) => void;
}

const PAYMENT_OPTIONS: ReadonlyArray<{
  id: FriendlyPaymentMethod;
  label: string;
  description: string;
}> = [
  { id: 'card', label: 'Tarjeta de crédito/débito', description: 'Pago simulado aprobado' },
  { id: 'wallet', label: 'Billetera virtual', description: 'Débito simulado aprobado' },
];

/** Checkout de 3 pasos: plan/ciclo → medio de pago → confirmación. */
export function CheckoutModal({ plan, cycle, onClose, onSuccess }: CheckoutModalProps) {
  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<FriendlyPaymentMethod | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const { checkout, isSubmitting, error, clearError } = useCheckoutSubscription();
  const { amount, suffix } = planDisplayPrice(plan, cycle);

  const confirm = async () => {
    if (paymentMethod === null) return;
    const response = await checkout({
      planCode: plan.code === 'MAX' ? 'MAX' : 'PRO',
      billingCycle: cycle,
      paymentMethod,
    });
    if (response) {
      setReference(response.transactionReference);
      setStep(3);
      onSuccess(response.transactionReference);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="w-full max-w-lg rounded-card bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 id="checkout-title" className="text-xl font-bold text-brand-ink">
              Suscribirme a {plan.name}
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Paso {step} de 3 · El cambio de plan se aplica de inmediato.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="text-brand-muted hover:text-brand-ink">
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {step === 1 && (
          <div className="mt-6" data-testid="checkout-step-1">
            <dl className="space-y-2 rounded-lg bg-brand-ice p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-brand-muted">Plan</dt>
                <dd className="font-semibold text-brand-ink">{plan.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-brand-muted">Frecuencia</dt>
                <dd className="font-semibold text-brand-ink">
                  {cycle === 'ANUAL' ? 'Anual' : 'Mensual'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-brand-muted">Importe</dt>
                <dd className="font-bold text-brand-ink" data-testid="checkout-amount">
                  {formatCurrency(amount)}{suffix}
                </dd>
              </div>
            </dl>
            <Button className="mt-6 w-full" onClick={() => setStep(2)}>
              Continuar
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="mt-6" data-testid="checkout-step-2">
            <fieldset className="space-y-3">
              <legend className="mb-2 text-sm font-semibold text-brand-ink">Medio de pago</legend>
              {PAYMENT_OPTIONS.map((option) => (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${
                    paymentMethod === option.id ? 'border-brand-blue bg-brand-blue-tint' : 'border-brand-line'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.id}
                    checked={paymentMethod === option.id}
                    onChange={() => {
                      clearError();
                      setPaymentMethod(option.id);
                    }}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-brand-ink">{option.label}</span>
                    <span className="block text-xs text-brand-muted">{option.description}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {error && (
              <p role="alert" className="mt-4 text-sm text-brand-danger" data-testid="checkout-error">
                {error}
              </p>
            )}
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)} disabled={isSubmitting}>
                Atrás
              </Button>
              <Button
                className="flex-1"
                isLoading={isSubmitting}
                disabled={paymentMethod === null || isSubmitting}
                aria-disabled={paymentMethod === null || isSubmitting}
                onClick={() => void confirm()}
              >
                Confirmar pago
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-6 text-center" data-testid="checkout-success">
            <p className="text-base font-semibold text-brand-green">¡Suscripción activada!</p>
            <p className="mt-2 text-sm text-brand-muted">
              Referencia de transacción: <span className="font-mono">{reference}</span>
            </p>
            <Button className="mt-6 w-full" onClick={onClose}>
              Listo
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
