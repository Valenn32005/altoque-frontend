/**
 * "Checkout de billetera virtual" (US 13): pantalla propia de la billetera SIMULADA.
 * Sin saldo ni botones de recarga: no se descuenta ningún saldo. Pantalla de cliente
 * (verde de marca, sin azul).
 */
import { formatCurrency } from '../../utils/paymentFormat';
import { Button } from '../ui/Button';

export interface WalletCheckoutProps {
  /** Nombre del cliente autenticado. */
  readonly customerName: string;
  /** Monto informado por el servidor (nunca editable ni enviado). */
  readonly amount: number;
  readonly isSubmitting: boolean;
  /** Etiqueta del botón principal según estado ("Pagar con billetera virtual", "Reintentar"...). */
  readonly submitLabel: string;
  readonly submitDisabled?: boolean;
  readonly onPay: () => void;
  readonly onBack: () => void;
}

export function WalletCheckout({
  customerName,
  amount,
  isSubmitting,
  submitLabel,
  submitDisabled = false,
  onPay,
  onBack,
}: WalletCheckoutProps) {
  return (
    <section aria-labelledby="wallet-checkout-title" className="space-y-4" data-testid="wallet-checkout">
      <h2 id="wallet-checkout-title" className="font-heading text-lg font-bold text-brand-ink">
        Checkout de billetera virtual
      </h2>

      <div className="flex min-h-[110px] flex-col justify-between rounded-mark bg-gradient-to-br from-brand-green to-brand-green-dark p-5 text-white shadow-sm">
        <div className="text-[10px] font-medium uppercase tracking-[0.15em] opacity-75">
          Tu billetera
        </div>
        <div data-testid="wallet-customer-name" className="text-lg font-semibold">
          {customerName}
        </div>
        <div className="text-xs opacity-80">Cuenta de prueba</div>
      </div>

      <dl className="rounded-mark border border-brand-line bg-brand-ice/50 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="font-medium text-slate-600">Total del servicio</dt>
          <dd data-testid="wallet-service-total" className="font-semibold text-slate-900">
            {formatCurrency(amount)}
          </dd>
        </div>
        <div className="mt-2 flex justify-between gap-4 border-t border-brand-line pt-2">
          <dt className="font-semibold text-slate-900">Total a pagar ahora</dt>
          <dd data-testid="wallet-pay-now" className="font-bold text-brand-green-dark">
            {formatCurrency(amount)}
          </dd>
        </div>
      </dl>

      <Button
        type="button"
        variant="brand"
        size="lg"
        className="w-full"
        onClick={onPay}
        isLoading={isSubmitting}
        disabled={submitDisabled}
      >
        {submitLabel}
      </Button>

      <button
        type="button"
        onClick={onBack}
        disabled={isSubmitting}
        className="text-sm font-semibold text-brand-green-dark hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green disabled:opacity-50"
      >
        ← Volver a los medios de pago
      </button>

      <p className="text-xs text-slate-600">
        Simulación de billetera virtual. No se descuenta ningún saldo.
      </p>
    </section>
  );
}
