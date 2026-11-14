/**
 * Estado del pago dentro del detalle de la solicitud del cliente (US 13): estado, número de
 * comprobante, enlace al detalle del pago y el aviso "En reclamo" cuando corresponde.
 * Se obtiene con el `paymentId` que informa el backend; sin pago (solicitudes anteriores a la
 * US 13) no se renderiza nada. Pantalla de cliente: verde, sin azul de marca.
 */
import { Link } from 'react-router-dom';
import { clientPaymentDetailPath } from '../../constants/routes';
import { useClientPaymentDetail } from '../../hooks/useClientPaymentDetail';
import { PaymentStatusBadge } from '../payments/PaymentStatusBadge';
import { ReleaseWindowNotice } from '../payments/ReleaseWindowNotice';

export interface SolicitudPaymentCardProps {
  readonly paymentId: number | null | undefined;
}

interface PaymentCardBodyProps {
  readonly paymentId: number;
}

function PaymentCardBody({ paymentId }: PaymentCardBodyProps) {
  const { status, payment, error, reload } = useClientPaymentDetail(paymentId);

  return (
    <section
      aria-label="Pago del servicio"
      data-testid="solicitud-payment-card"
      className="space-y-4 rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <h2 className="font-heading text-base font-bold text-brand-ink">Pago del servicio</h2>

      {status === 'loading' && (
        <div
          role="status"
          aria-label="Cargando el estado del pago"
          className="h-16 animate-pulse rounded-card bg-brand-ice"
        />
      )}

      {status === 'error' && error !== null && (
        <div role="alert" data-testid="solicitud-payment-error" className="text-sm text-brand-muted">
          <p>No pudimos cargar el estado del pago.</p>
          {error.code !== 'RESOURCE_NOT_FOUND' && (
            <button
              type="button"
              onClick={reload}
              className="mt-2 font-semibold text-brand-green-dark underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      {status === 'success' && payment !== null && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span data-testid="solicitud-payment-receipt" className="text-sm font-semibold text-brand-ink">
              {payment.receiptNumber}
            </span>
            <PaymentStatusBadge status={payment.status} />
          </div>

          <ReleaseWindowNotice
            status={payment.status}
            hasOpenDispute={payment.hasOpenDispute}
          />

          <Link
            to={clientPaymentDetailPath(payment.id)}
            data-testid="solicitud-payment-link"
            className="inline-flex text-sm font-semibold text-brand-green-dark underline"
          >
            Ver pago y comprobante
          </Link>
        </>
      )}
    </section>
  );
}

export function SolicitudPaymentCard({ paymentId }: SolicitudPaymentCardProps) {
  if (paymentId === null || paymentId === undefined) {
    return null;
  }
  return <PaymentCardBody paymentId={paymentId} />;
}
