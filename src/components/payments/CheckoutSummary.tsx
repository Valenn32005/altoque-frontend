/**
 * Panel lateral "Detalle del pago" del checkout (US 13): servicio, profesional, monto
 * (siempre el del servidor), total a pagar ahora y las leyendas de retención de fondos,
 * cotizaciones restantes y chat. Verde de marca, sin azul.
 */
import { formatCurrency } from '../../utils/paymentFormat';

export interface CheckoutSummaryProps {
  readonly serviceTitle?: string | null;
  readonly professionalName: string;
  readonly amount: number;
  readonly quotationAmount?: number;
  /** Cantidad de cotizaciones restantes que pasarán a rechazadas. */
  readonly remainingQuotations: number;
  readonly walletBalance?: number;
  readonly walletAmount?: number;
  readonly walletStatus?: 'loading' | 'success' | 'error';
}

export function CheckoutSummary({
  serviceTitle,
  professionalName,
  amount,
  quotationAmount,
  remainingQuotations,
  walletBalance,
  walletAmount,
  walletStatus,
}: CheckoutSummaryProps) {
  return (
    <aside
      aria-labelledby="checkout-summary-title"
      className="h-fit rounded-card border border-brand-line bg-white p-5 shadow-sm min-[992px]:sticky min-[992px]:top-4"
    >
      <h2 id="checkout-summary-title" className="font-heading text-base font-bold text-brand-ink">
        Detalle del pago
      </h2>

      <dl className="mt-4 text-sm">
        {serviceTitle ? (
          <div className="flex justify-between gap-4">
            <dt className="font-medium text-brand-muted">Servicio</dt>
            <dd data-testid="checkout-service" className="text-right font-semibold text-brand-ink">
              {serviceTitle}
            </dd>
          </div>
        ) : null}
        <div className={`flex justify-between gap-4 ${serviceTitle ? 'mt-2' : ''}`}>
          <dt className="font-medium text-brand-muted">Profesional</dt>
          <dd data-testid="checkout-professional" className="text-right font-semibold text-brand-ink">
            {professionalName}
          </dd>
        </div>
        <div className="mt-2 flex justify-between gap-4">
          <dt className="font-medium text-brand-muted">Costo de visita</dt>
          <dd data-testid="checkout-amount" className="font-semibold text-brand-ink">
            {formatCurrency(amount)}
          </dd>
        </div>
        {quotationAmount !== undefined ? (
          <div className="mt-2 flex justify-between gap-4">
            <dt className="font-medium text-brand-muted">Cotización particular</dt>
            <dd data-testid="checkout-quotation-amount" className="font-semibold text-brand-ink">
              {formatCurrency(quotationAmount)}
            </dd>
          </div>
        ) : null}
        <div className="mt-3 flex justify-between gap-4 border-t border-brand-line pt-3">
          <dt className="font-semibold text-brand-ink">Total a pagar ahora</dt>
          <dd data-testid="checkout-total" className="text-lg font-bold text-brand-green-dark">
            {formatCurrency(amount)}
          </dd>
        </div>
      </dl>

      {walletAmount !== undefined ? (
        <dl className="mt-3 rounded-mark border border-brand-line bg-brand-ice/50 p-3 text-sm">
          <div className="flex justify-between gap-3"><dt>Saldo disponible</dt><dd>{walletStatus === 'success' && walletBalance !== undefined ? formatCurrency(walletBalance) : walletStatus === 'loading' ? 'Cargando…' : 'No disponible'}</dd></div>
          <div className="mt-2 flex justify-between gap-3"><dt>Costo de visita a pagar</dt><dd>{formatCurrency(walletAmount)}</dd></div>
          {walletStatus === 'success' && walletBalance !== undefined && walletBalance >= walletAmount ? <div className="mt-2 flex justify-between gap-3"><dt>Saldo luego del pago</dt><dd>{formatCurrency(walletBalance - walletAmount)}</dd></div> : null}
          <div data-testid="checkout-wallet-mode" className="mt-2 border-t border-brand-line pt-2 text-xs text-brand-muted">Modo activo: Saldo de billetera</div>
        </dl>
      ) : null}

      <div className="mt-4 space-y-3 text-sm text-brand-muted">
        <p
          data-testid="checkout-retention-notice"
          className="rounded-mark bg-brand-green-tint p-3 text-brand-green-dark"
        >
          Los fondos quedan retenidos por AlToque hasta que se realice el servicio.
        </p>
        <p data-testid="checkout-rejected-notice">
          Al confirmar, el resto de las cotizaciones{' '}
          <span className="font-semibold">({remainingQuotations})</span> pasarán a{' '}
          <span className="font-semibold">Rechazadas</span> y no es posible deshacer la operación.
        </p>
        <p data-testid="checkout-chat-notice">
          Luego vas a poder conversar con el profesional por el chat interno.
        </p>
      </div>
    </aside>
  );
}
