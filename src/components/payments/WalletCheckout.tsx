/**
 * "Checkout de billetera virtual" (US 13): billetera con saldo y recarga.
 * El saldo viene siempre del servidor (nunca se calcula ni se escribe a mano). Los límites
 * de recarga los valida el backend: acá solo se valida la forma del importe.
 * Pantalla de cliente: verde de marca, sin azul.
 */
import { useState } from 'react';
import type { PaymentUiError } from '../../types/payment';
import type { WalletResponse } from '../../types/wallet';
import { formatCurrency } from '../../utils/paymentFormat';
import { parseMoneyAmount } from '../../utils/moneyAmount';
import { Button } from '../ui/Button';
import { PaymentErrorModal } from './PaymentErrorModal';

const QUICK_TOP_UPS: readonly number[] = [5000, 10000, 20000];
const ARS_INTEGER = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

export interface WalletCheckoutProps {
  readonly customerName: string;
  readonly customerEmail: string | null;
  /** Monto a cobrar ahora (informado por el servidor). */
  readonly amount: number;
  /** Monto de la cotización particular, si corresponde mostrarla por separado. */
  readonly quotationAmount?: number;
  readonly wallet: WalletResponse | null;
  readonly walletStatus: 'loading' | 'success' | 'error';
  readonly walletError: string | null;
  readonly onRetryWallet: () => void;
  readonly isTopUpLoading: boolean;
  readonly topUpError: PaymentUiError | null;
  readonly onCloseTopUpError: () => void;
  readonly onTopUp: (amount: number) => Promise<WalletResponse | null>;
  readonly isSubmitting: boolean;
  readonly submitLabel: string;
  readonly submitDisabled?: boolean;
  readonly onPay: () => void;
  /** Color de acento: verde (cliente) o azul (profesional). */
  readonly accent?: 'green' | 'blue';
  /** Rótulos del importe (por defecto, los del pago de una visita). */
  readonly amountLabel?: string;
  readonly payNowLabel?: string;
}

export function WalletCheckout(props: WalletCheckoutProps) {
  const [customAmount, setCustomAmount] = useState('');
  /** Importe de la recarga rápida presionada (para mostrar "Cargando..." solo en ese botón). */
  const [pendingQuickAmount, setPendingQuickAmount] = useState<number | null>(null);

  const isBlue = props.accent === 'blue';
  const amountLabel = props.amountLabel ?? 'Costo de visita';
  const payNowLabel = props.payNowLabel ?? 'Costo de visita a pagar ahora';
  const parsedCustom = parseMoneyAmount(customAmount);
  const customInvalid = customAmount.trim() !== '' && parsedCustom === null;
  const hasEnough = props.wallet !== null && props.wallet.balance >= props.amount;
  const payDisabled =
    props.submitDisabled === true ||
    props.isSubmitting ||
    props.walletStatus !== 'success' ||
    !hasEnough;

  const runTopUp = async (amount: number, quick: boolean) => {
    if (quick) setPendingQuickAmount(amount);
    try {
      await props.onTopUp(amount);
    } finally {
      setPendingQuickAmount(null);
    }
  };

  return (
    <section aria-labelledby="wallet-checkout-title" className="space-y-4" data-testid="wallet-checkout">
      <h2 id="wallet-checkout-title" className="font-heading text-lg font-bold text-brand-ink">
        Checkout de billetera virtual
      </h2>

      <div className={`flex min-h-[110px] flex-col justify-between rounded-card bg-gradient-to-br ${isBlue ? 'from-brand-blue to-brand-blue-dark' : 'from-brand-green to-brand-green-dark'} p-5 text-white shadow-sm`}
        data-testid="wallet-card"
      >
        <div className="text-xs font-medium uppercase tracking-[0.15em] opacity-75">Tu billetera</div>
        <div data-testid="wallet-customer-name" className="text-lg font-semibold">
          {props.customerName}
        </div>
        <div className="text-xs opacity-80">{props.customerEmail || 'Cuenta AlToque'}</div>
      </div>

      {props.walletStatus === 'loading' ? (
        <div
          role="status"
          aria-label="Cargando saldo"
          className="animate-pulse rounded-card bg-brand-ice p-5 text-sm text-brand-muted"
        >
          Cargando saldo…
        </div>
      ) : null}

      {props.walletStatus === 'error' ? (
        <div role="alert" className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm text-brand-red">
          {props.walletError ?? 'No pudimos cargar tu saldo.'}
          <button type="button" onClick={props.onRetryWallet} className="ml-3 font-semibold underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue">
            Reintentar
          </button>
        </div>
      ) : null}

      {props.walletStatus === 'success' && props.wallet ? (
        <>
          <div className="rounded-card border border-brand-line bg-brand-ice/50 p-4">
            <div className="text-sm font-medium text-brand-muted">Saldo disponible</div>
            <div
              data-testid="wallet-balance"
              className={`text-2xl font-bold ${hasEnough ? (isBlue ? 'text-brand-blue-dark' : 'text-brand-green-dark') : 'text-brand-red'}`}
            >
              {formatCurrency(props.wallet.balance)}
            </div>
          </div>

          <section aria-label="Recargar billetera" className="space-y-3 rounded-card border border-brand-line p-4">
            <h3 className="font-semibold text-brand-ink">Recargar saldo</h3>
            <div className="flex flex-wrap gap-2">
              {QUICK_TOP_UPS.map((quickAmount) => (
                <Button
                  key={quickAmount}
                  type="button"
                  variant="outline"
                  disabled={props.isTopUpLoading}
                  onClick={() => void runTopUp(quickAmount, true)}
                >
                  {props.isTopUpLoading && pendingQuickAmount === quickAmount
                    ? 'Cargando...'
                    : `+ $${ARS_INTEGER.format(quickAmount)}`}
                </Button>
              ))}
            </div>

            <label className="block text-sm font-medium" htmlFor="wallet-custom-amount">
              Otro monto
            </label>
            <div className="flex gap-2">
              <input
                id="wallet-custom-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={customAmount}
                onChange={(event) => setCustomAmount(event.target.value)}
                aria-invalid={customInvalid ? true : undefined}
                aria-describedby={customInvalid ? 'wallet-custom-amount-error' : undefined}
                className={`min-w-0 flex-1 rounded-lg border border-brand-line px-3 py-2 text-sm focus:outline-none focus:ring-2 ${isBlue ? 'focus:border-brand-blue focus:ring-brand-blue/30' : 'focus:border-brand-green focus:ring-brand-green/30'}`}
              />
              <Button
                type="button"
                variant={isBlue ? 'brand-blue' : 'brand'}
                disabled={parsedCustom === null || props.isTopUpLoading}
                onClick={() => parsedCustom !== null && void runTopUp(parsedCustom, false)}
              >
                Recargar
              </Button>
            </div>
            {customInvalid ? (
              <p id="wallet-custom-amount-error" className="text-xs text-brand-red">
                Ingresá un monto positivo con hasta dos decimales.
              </p>
            ) : null}
          </section>

          {!hasEnough ? (
            <p role="alert" className="rounded-card bg-brand-warning-tint p-3 text-sm text-brand-warning-ink">
              No te alcanza el saldo para pagar {formatCurrency(props.amount)}. Podés recargar o elegir
              otro medio de pago.
            </p>
          ) : null}

          <dl className="rounded-card border border-brand-line bg-brand-ice/50 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">{amountLabel}</dt>
              <dd data-testid="wallet-service-total" className="font-semibold">
                {formatCurrency(props.amount)}
              </dd>
            </div>
            {props.quotationAmount !== undefined ? (
              <div className="mt-2 flex justify-between gap-4">
                <dt className="font-medium text-brand-muted">Cotización particular</dt>
                <dd data-testid="wallet-quotation-amount" className="font-semibold">
                  {formatCurrency(props.quotationAmount)}
                </dd>
              </div>
            ) : null}
            <div className="mt-2 flex justify-between gap-4 border-t border-brand-line pt-2">
              <dt className="font-semibold">{payNowLabel}</dt>
              <dd data-testid="wallet-pay-now" className={`font-bold ${isBlue ? 'text-brand-blue-dark' : 'text-brand-green-dark'}`}>
                {formatCurrency(props.amount)}
              </dd>
            </div>
            {hasEnough ? (
              <>
                <div className="mt-2 flex justify-between gap-4">
                  <dt>Saldo en billetera</dt>
                  <dd data-testid="wallet-detail-balance">{formatCurrency(props.wallet.balance)}</dd>
                </div>
                <div className="mt-2 flex justify-between gap-4">
                  <dt>Saldo luego del pago</dt>
                  <dd data-testid="wallet-balance-after">
                    {formatCurrency(props.wallet.balance - props.amount)}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
        </>
      ) : null}

      <Button
        type="button"
        variant={isBlue ? 'brand-blue' : 'brand'}
        size="lg"
        className="w-full"
        onClick={props.onPay}
        isLoading={props.isSubmitting}
        disabled={payDisabled}
      >
        {props.submitLabel}
      </Button>

      <p className="text-xs text-brand-muted">
        El saldo se actualiza al instante después de cada recarga o pago.
      </p>

      {props.topUpError ? (
        <PaymentErrorModal error={props.topUpError} onClose={props.onCloseTopUpError} />
      ) : null}
    </section>
  );
}
