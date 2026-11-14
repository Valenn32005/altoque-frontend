/**
 * Página de pago de la contratación (US 13): reemplaza al diálogo modal `AcceptAndPayDialog`.
 * Página completa de dos columnas (referencia: checkout del sistema de turnos): a la izquierda
 * el medio de pago (tarjeta con tarjeta visual y chips APRO/OTHE/FUND, o billetera virtual
 * con saldo remoto y recargas) y a la derecha el detalle del pago.
 *
 * - El monto sale siempre de la cotización del servidor: no se edita ni se envía.
 * - Al backend solo viajan `paymentMethodCode` e `idempotencyKey` (los datos de tarjeta son
 *   decorativos y viven únicamente dentro de `CardPaymentForm`).
 * - `useAcceptAndPay` vive en esta página, así la clave de idempotencia se mantiene estable
 *   durante todo el intento aunque el cliente alterne entre los medios de pago.
 * Pantalla de cliente: verde de marca, sin azul.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { CardPaymentForm } from '../components/payments/CardPaymentForm';
import { CheckoutSummary } from '../components/payments/CheckoutSummary';
import { PaymentErrorModal } from '../components/payments/PaymentErrorModal';
import { WalletCheckout } from '../components/payments/WalletCheckout';
import { Alert } from '../components/ui/Alert';
import { clientQuotationListPath } from '../constants/routes';
import { useAcceptAndPay } from '../hooks/useAcceptAndPay';
import { useAuth } from '../hooks/useAuth';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { useWallet } from '../hooks/useWallet';
import { chatService } from '../services/chatService';
import { solicitudService } from '../services/solicitudService';
import { buildServiceLocationMessage } from '../utils/serviceLocationMessage';
import {
  PAYMENT_ERROR_MESSAGES,
  shouldReuseIdempotencyKey,
  type PaymentMethodCode,
  type PaymentUiError,
} from '../types/payment';
import { parseSolicitudRouteId } from '../utils/solicitudFormat';
import { PageContainer } from '../components/ui/PageContainer';

/** La contratación solo se permite con la solicitud aún activa. */
const HIRABLE_STATUSES = new Set(['OPEN', 'IN_QUOTATION']);

type CheckoutView = 'methods' | 'wallet';

const CARD_PAY_LABEL = 'Pagar con tarjeta de prueba →';
const WALLET_PAY_LABEL = 'Pagar con billetera virtual';

export function ClientCheckoutPage() {
  const { id, quotationId: quotationParam } = useParams<{ id: string; quotationId: string }>();
  const requestId = parseSolicitudRouteId(id);
  const quotationId = parseSolicitudRouteId(quotationParam);
  const navigate = useNavigate();
  const { user } = useAuth();

  const { status, rawQuotations, serviceRequest, error, reload } = useClientQuotations(requestId);
  const { status: payStatus, pay, error: payError } = useAcceptAndPay();
  const wallet = useWallet();

  const [view, setView] = useState<CheckoutView>('methods');
  /** Error ya cerrado por el cliente (el modal no reaparece hasta un error nuevo). */
  const [dismissedError, setDismissedError] = useState<PaymentUiError | null>(null);
  const refreshedForPaymentError = useRef<PaymentUiError | null>(null);

  const listPath = requestId !== null ? clientQuotationListPath(requestId) : '/solicitudes';
  const goBackToList = useCallback(() => navigate(listPath), [navigate, listPath]);

  const quotation =
    quotationId !== null ? (rawQuotations.find((item) => item.id === quotationId) ?? null) : null;
  const requestStatus = serviceRequest?.status ?? null;
  const isAvailable =
    requestId !== null &&
    quotationId !== null &&
    quotation !== null &&
    quotation.status === 'SENT' &&
    (requestStatus === null || HIRABLE_STATUSES.has(requestStatus));
  const hasInvalidRoute = requestId === null || quotationId === null;

  const isPaying = payStatus === 'paying';
  const currentError = payStatus === 'error' ? payError : null;
  const hasConflict = currentError?.code === 'QUOTATION_CONFLICT';
  const retriesWithSameKey = currentError !== null && shouldReuseIdempotencyKey(currentError);
  const showErrorModal = currentError !== null && dismissedError !== currentError;

  // Si el servidor rechaza el pago por fondos insuficientes, refrescamos el saldo canónico.
  useEffect(() => {
    if (currentError?.code === 'PAYMENT_INSUFFICIENT_FUNDS' && refreshedForPaymentError.current !== currentError) {
      refreshedForPaymentError.current = currentError;
      void wallet.reload();
    }
  }, [currentError, wallet.reload]);

  const handlePay = useCallback(
    async (paymentMethodCode: PaymentMethodCode) => {
      if (requestId === null || quotation === null) return;
      const result = await pay(requestId, quotation.id, paymentMethodCode);
      if (result !== null) {
        // Al abrirse el chat, el cliente le envía al profesional la dirección y el enlace de Maps.
        // Un fallo acá no debe afectar la contratación ya aprobada.
        try {
          const full = await solicitudService.getMy(requestId).catch(() => null);
          const text = buildServiceLocationMessage(full ?? serviceRequest ?? {});
          if (text !== null) {
            await chatService.sendMessage(result.conversationId, text);
          }
        } catch {
          // El cliente puede reenviar la dirección manualmente desde el chat.
        }
        // El pago aprobado viaja en el estado de navegación (nunca en la URL ni datos de tarjeta).
        navigate(clientQuotationListPath(requestId), { state: { hiredPayment: result } });
      }
    },
    [navigate, pay, quotation, requestId, serviceRequest],
  );

  const payLabel = (idleLabel: string): string =>
    isPaying ? 'Procesando pago...' : retriesWithSameKey ? 'Reintentar' : idleLabel;

  const remainingQuotations =
    quotation !== null ? rawQuotations.filter((item) => item.id !== quotation.id).length : 0;
  const visitCost = quotation?.visitCost ?? null;

  const renderBody = () => {
    if (!hasInvalidRoute && (status === 'loading' || status === 'idle')) {
      return (
        <div
          role="status"
          aria-label="Cargando cotización"
          className="rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm"
        >
          Cargando cotización...
        </div>
      );
    }

    if (!hasInvalidRoute && status === 'error' && error !== null) {
      return (
        <div
          role="alert"
          className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm font-medium text-brand-red"
        >
          {error.message}
          <button
            type="button"
            onClick={reload}
            className="ml-3 font-semibold text-brand-green-dark underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            Reintentar
          </button>
        </div>
      );
    }

    if (!isAvailable || quotation === null) {
      return (
        <div
          data-testid="checkout-unavailable"
          className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
        >
          <p className="text-sm font-medium text-brand-ink">
            {PAYMENT_ERROR_MESSAGES.QUOTATION_CONFLICT}
          </p>
          <button
            type="button"
            onClick={goBackToList}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-brand-green px-4 py-2 text-sm font-semibold text-white hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
          >
            Volver y actualizar
          </button>
        </div>
      );
    }

    if (visitCost === null || visitCost <= 0) {
      return (
        <div role="alert" className="rounded-card border border-brand-warning-line bg-brand-warning-tint p-4 text-sm text-brand-warning-ink">
          Esta cotización no tiene un costo de visita válido. Pedile al profesional que actualice su perfil y envíe una nueva cotización.
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-8 min-[992px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {hasConflict && currentError !== null ? (
            <div
              role="alert"
              data-testid="checkout-conflict"
              className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm font-medium text-brand-red"
            >
              {currentError.message}
              <button
                type="button"
                onClick={goBackToList}
                className="ml-3 font-semibold text-brand-green-dark underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                Volver y actualizar
              </button>
            </div>
          ) : null}

          <section aria-labelledby="payment-method-title" className="space-y-4">
            <h2 id="payment-method-title" className="font-heading text-lg font-bold text-brand-ink">
              Medio de pago
            </h2>

            {/* El selector queda siempre visible: se puede cambiar de medio hasta confirmar el pago. */}
            <div role="radiogroup" aria-labelledby="payment-method-title" className="space-y-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-card border p-3 text-sm transition ${
                  view === 'methods'
                    ? 'border-brand-green bg-brand-green-tint'
                    : 'border-brand-line bg-white hover:bg-brand-ice'
                }`}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value="CARD"
                  checked={view === 'methods'}
                  onChange={() => setView('methods')}
                  disabled={isPaying}
                  className="mt-0.5 h-4 w-4 accent-brand-green"
                />
                <span>
                  <span className="block font-semibold text-brand-ink">
                    Tarjeta de crédito/débito
                  </span>
                  <span className="block text-xs text-brand-muted">
                    Pagás con una tarjeta de prueba y elegís el resultado de la simulación.
                  </span>
                </span>
              </label>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-card border p-3 text-sm transition ${
                  view === 'wallet'
                    ? 'border-brand-green bg-brand-green-tint'
                    : 'border-brand-line bg-white hover:bg-brand-ice'
                }`}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value="WALLET"
                  checked={view === 'wallet'}
                  onChange={() => setView('wallet')}
                  disabled={isPaying}
                  className="mt-0.5 h-4 w-4 accent-brand-green"
                />
                <span>
                  <span className="block font-semibold text-brand-ink">Billetera virtual</span>
                  <span className="block text-xs text-brand-muted">
                    Consultá tu saldo y recargá cuando lo necesites.
                  </span>
                </span>
              </label>
            </div>

            {view === 'methods' ? (
              <CardPaymentForm
                isSubmitting={isPaying}
                submitLabel={payLabel(CARD_PAY_LABEL)}
                submitDisabled={hasConflict || visitCost === null || visitCost <= 0}
                onSubmit={(code) => void handlePay(code)}
              />
            ) : (
              <WalletCheckout
                customerName={user?.fullName ?? 'Cliente'}
                customerEmail={user?.email ?? null}
                amount={visitCost}
                quotationAmount={quotation.amount}
                wallet={wallet.wallet}
                walletStatus={wallet.status}
                walletError={wallet.error?.message ?? null}
                onRetryWallet={() => void wallet.reload()}
                isTopUpLoading={wallet.isTopUpLoading}
                topUpError={wallet.topUpError}
                onCloseTopUpError={wallet.dismissTopUpError}
                onTopUp={wallet.topUp}
                isSubmitting={isPaying}
                submitLabel={payLabel(WALLET_PAY_LABEL)}
                submitDisabled={hasConflict || wallet.status !== 'success' || wallet.wallet === null || wallet.wallet.balance < visitCost}
                onPay={() => void handlePay('WALLET')}
              />
            )}
          </section>
        </div>

        <div className="order-first min-[992px]:order-none">
          <CheckoutSummary
            serviceTitle={serviceRequest?.title ?? null}
            professionalName={quotation.professionalName}
            amount={visitCost}
            quotationAmount={quotation.amount}
            remainingQuotations={remainingQuotations}
            walletBalance={view === 'wallet' ? wallet.wallet?.balance : undefined}
            walletAmount={view === 'wallet' ? visitCost : undefined}
            walletStatus={view === 'wallet' ? wallet.status : undefined}
          />
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <PageContainer data-testid="client-checkout-page" className="space-y-6">
        <header className="space-y-2">
          <p data-testid="checkout-breadcrumb" className="text-sm text-brand-muted">
            {isAvailable && quotation !== null
              ? `${quotation.professionalName} › ${view === 'wallet' ? 'Billetera virtual' : 'Pago'}`
              : 'Pago'}
          </p>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">Contratar y pagar</h1>
        </header>

        {/* El aviso y el cuerpo del pago comparten ancho: centrados y un 20 % más anchos que Nueva solicitud. */}
        <PageContainer variant="wide" className="space-y-6">
          <Alert variant="warning" title="Entorno de pruebas">
            <span data-testid="test-environment-notice">
              Entorno de pruebas — No se requieren datos reales de tarjeta ni se realiza ningún
              cobro monetario efectivo.
            </span>
          </Alert>

          {renderBody()}
        </PageContainer>

        {showErrorModal && currentError !== null ? (
          <PaymentErrorModal
            error={currentError}
            onClose={() => setDismissedError(currentError)}
            onRefresh={goBackToList}
          />
        ) : null}
      </PageContainer>
    </DashboardLayout>
  );
}
