import { useState } from 'react';
import { formatCurrency } from '../../utils/paymentFormat';
import type { PaymentUiError } from '../../types/payment';
import type { WalletResponse } from '../../types/wallet';
import { PaymentErrorModal } from './PaymentErrorModal';
import { Button } from '../ui/Button';

export interface WalletCheckoutProps {
  readonly customerName: string;
  readonly customerEmail: string | null;
  readonly amount: number;
  readonly quotationAmount?: number;
  readonly wallet: WalletResponse | null;
  readonly walletStatus: 'loading' | 'success' | 'error';
  readonly walletError: string | null;
  readonly onRetryWallet: () => void;
  readonly isTopUpLoading: boolean;
  readonly topUpLoadingAmount: number | null;
  readonly topUpError: PaymentUiError | null;
  readonly onCloseTopUpError: () => void;
  readonly onTopUp: (amount: number) => Promise<WalletResponse | null>;
  readonly isSubmitting: boolean;
  readonly submitLabel: string;
  readonly submitDisabled?: boolean;
  readonly onPay: () => void;
  readonly onBack: () => void;
}

export function WalletCheckout(props: WalletCheckoutProps) {
  const [customAmount, setCustomAmount] = useState('');
  const value = customAmount.trim() === '' ? NaN : Number(customAmount);
  const amountValid = Number.isFinite(value) && value >= 100 && value <= 50_000_000 && Math.round(value * 100) === value * 100;
  const malformed = customAmount !== '' && !amountValid && Number.isFinite(value) && Math.round(value * 100) !== value * 100;
  const enough = props.wallet !== null && props.wallet.balance >= props.amount;
  const payDisabled = props.submitDisabled || props.isSubmitting || props.walletStatus !== 'success' || !enough;
  const topUp = (amount: number) => { void props.onTopUp(amount); };

  return (
    <section aria-labelledby="wallet-checkout-title" className="space-y-4" data-testid="wallet-checkout">
      <h2 id="wallet-checkout-title" className="font-heading text-lg font-bold text-brand-ink">Checkout de billetera virtual</h2>
      <div className="flex min-h-[110px] flex-col justify-between rounded-mark bg-gradient-to-br from-brand-green to-brand-green-dark p-5 text-white shadow-sm">
        <div className="text-[10px] font-medium uppercase tracking-[0.15em] opacity-75">Tu billetera</div>
        <div data-testid="wallet-customer-name" className="text-lg font-semibold">{props.customerName}</div>
        <div className="text-xs opacity-80">{props.customerEmail || 'Cuenta de prueba'}</div>
      </div>

      {props.walletStatus === 'loading' ? <div role="status" aria-label="Cargando saldo" className="animate-pulse rounded-mark bg-brand-ice p-5">Cargando saldo…</div> : null}
      {props.walletStatus === 'error' ? <div role="alert" className="rounded-mark border border-red-200 bg-red-50 p-4 text-sm text-red-800">{props.walletError ?? 'No pudimos cargar tu saldo.'}<button type="button" onClick={props.onRetryWallet} className="ml-3 font-semibold underline">Reintentar</button></div> : null}
      {props.walletStatus === 'success' && props.wallet ? <>
        <div className="rounded-mark border border-brand-line bg-brand-ice/50 p-4">
          <div className="text-sm font-medium text-slate-600">Saldo disponible</div>
          <div data-testid="wallet-balance" className="text-2xl font-bold text-brand-green-dark">{formatCurrency(props.wallet.balance)}</div>
        </div>
        <section aria-label="Recargar billetera" className="space-y-3 rounded-mark border border-brand-line p-4">
          <h3 className="font-semibold text-slate-900">Recargar saldo</h3>
          <div className="flex flex-wrap gap-2">
            {[5000, 10000, 20000].map((n) => <Button key={n} type="button" variant="outline" disabled={props.isTopUpLoading} onClick={() => topUp(n)}>{props.isTopUpLoading && props.topUpLoadingAmount === n ? 'Cargando...' : `+ $${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(n)}`}</Button>)}
          </div>
          <label className="block text-sm font-medium" htmlFor="wallet-custom-amount">Otro monto</label>
          <div className="flex gap-2">
            <input id="wallet-custom-amount" aria-label="Otro monto" type="number" min="100" max="50000000" step="0.01" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} className="min-w-0 flex-1 rounded-md border border-brand-line px-3 py-2" />
            <Button type="button" variant="brand" disabled={!amountValid || props.isTopUpLoading} onClick={() => topUp(value)}>Recargar</Button>
          </div>
          {customAmount !== '' && !amountValid ? <p className="text-xs text-red-700">{malformed ? 'El monto admite hasta dos decimales.' : 'Ingresá un monto entre $ 100,00 y $ 50.000.000,00.'}</p> : null}
        </section>
        {props.wallet.balance < props.amount ? <p role="alert" className="rounded-mark bg-amber-50 p-3 text-sm text-amber-900">No te alcanza el saldo para pagar este servicio. Recargá tu billetera para continuar.</p> : null}
        <dl className="rounded-mark border border-brand-line bg-brand-ice/50 p-4 text-sm">
          <div className="flex justify-between gap-4"><dt className="font-medium text-slate-600">Costo de visita</dt><dd data-testid="wallet-service-total" className="font-semibold">{formatCurrency(props.amount)}</dd></div>
          {props.quotationAmount !== undefined ? <div className="mt-2 flex justify-between gap-4"><dt className="font-medium text-slate-600">Cotización particular</dt><dd data-testid="wallet-quotation-amount" className="font-semibold">{formatCurrency(props.quotationAmount)}</dd></div> : null}
          <div className="mt-2 flex justify-between gap-4 border-t border-brand-line pt-2"><dt className="font-semibold">Costo de visita a pagar ahora</dt><dd data-testid="wallet-pay-now" className="font-bold text-brand-green-dark">{formatCurrency(props.amount)}</dd></div>
          {enough ? <><div className="mt-2 flex justify-between gap-4"><dt>Saldo en billetera</dt><dd data-testid="wallet-detail-balance">{formatCurrency(props.wallet!.balance)}</dd></div><div className="mt-2 flex justify-between gap-4"><dt>Saldo luego del pago</dt><dd data-testid="wallet-balance-after">{formatCurrency(props.wallet!.balance - props.amount)}</dd></div></> : null}
        </dl>
      </> : null}
      <div className="text-xs text-slate-600"><span className="font-semibold">Modo activo</span>: Saldo de billetera</div>
      <Button type="button" variant="brand" size="lg" className="w-full" onClick={props.onPay} isLoading={props.isSubmitting} disabled={payDisabled}>{props.submitLabel}</Button>
      <button type="button" onClick={props.onBack} disabled={props.isSubmitting} className="text-sm font-semibold text-brand-green-dark hover:underline">← Volver a los medios de pago</button>
      {props.topUpError ? <PaymentErrorModal error={props.topUpError} onClose={props.onCloseTopUpError} /> : null}
    </section>
  );
}
