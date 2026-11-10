/**
 * Detalle de un pago propio del cliente (US 13): resumen tipo recibo (solo el monto pagado,
 * sin comisión ni neto), línea de tiempo, ventana de revisión, indicador "En reclamo" y descarga
 * del comprobante PDF. Un pago ajeno o inexistente muestra "no encontrado". Pantalla de cliente.
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ClientPaymentTimeline } from '../components/payments/ClientPaymentTimeline';
import { PaymentStatusBadge } from '../components/payments/PaymentStatusBadge';
import { ReleaseWindowNotice } from '../components/payments/ReleaseWindowNotice';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { CLIENT_PAYMENTS_PATH } from '../constants/routes';
import { useClientPaymentDetail } from '../hooks/useClientPaymentDetail';
import { useDownloadReceipt } from '../hooks/useDownloadReceipt';
import { PAYMENT_METHOD_OPTIONS } from '../types/payment';
import { formatCurrency, formatDateTime } from '../utils/paymentFormat';
import { parseSolicitudRouteId } from '../utils/solicitudFormat';

function BackLink() {
  return (
    <Link
      to={CLIENT_PAYMENTS_PATH}
      className="inline-flex items-center gap-1 text-sm font-semibold text-brand-green-dark hover:underline"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Mis pagos
    </Link>
  );
}

export function ClientPaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const paymentId = parseSolicitudRouteId(id);
  const { status, payment, error, reload } = useClientPaymentDetail(paymentId);
  const { isDownloading, error: downloadError, download, clearError } = useDownloadReceipt();

  return (
    <DashboardLayout variant="client">
      <div className="mx-auto max-w-3xl space-y-6">
        <BackLink />

        {status === 'loading' && (
          <div
            role="status"
            aria-label="Cargando el pago"
            className="h-64 animate-pulse rounded-card border border-brand-line bg-white"
          />
        )}

        {status === 'error' && error !== null && error.code === 'RESOURCE_NOT_FOUND' && (
          <div
            data-testid="payment-not-found"
            className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
          >
            <h1 className="font-heading text-lg font-bold text-brand-ink">Pago no encontrado</h1>
            <p className="mt-1 text-sm text-brand-muted">
              El pago que buscás no existe o no está disponible.
            </p>
            <Link
              to={CLIENT_PAYMENTS_PATH}
              className="mt-4 inline-flex items-center justify-center rounded-md bg-brand-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-green-dark"
            >
              Volver a mis pagos
            </Link>
          </div>
        )}

        {status === 'error' && error !== null && error.code !== 'RESOURCE_NOT_FOUND' && (
          <div role="alert" data-testid="payment-error">
            <Alert
              variant="error"
              title="No pudimos cargar el pago"
              action={
                <Button variant="outline" size="sm" onClick={reload}>
                  <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                  Reintentar
                </Button>
              }
            >
              {error.message}
            </Alert>
          </div>
        )}

        {status === 'success' && payment !== null && (
          <>
            <section
              aria-label="Resumen del pago"
              className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-brand-muted">Comprobante</p>
                <PaymentStatusBadge status={payment.status} />
              </div>
              <h1
                data-testid="payment-receipt-number"
                className="mt-1 font-heading text-2xl font-bold text-brand-ink"
              >
                {payment.receiptNumber}
              </h1>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-slate-600">Servicio</dt>
                  <dd className="text-right font-semibold text-slate-900">
                    <Link
                      to={`/solicitudes/${payment.serviceRequestId}`}
                      className="hover:underline focus:outline-none focus:ring-2 focus:ring-brand-green"
                    >
                      {payment.serviceRequestTitle}
                    </Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-slate-600">Profesional</dt>
                  <dd className="font-semibold text-slate-900">{payment.professionalName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-slate-600">Medio de pago</dt>
                  <dd data-testid="payment-method" className="font-semibold text-slate-900">
                    {PAYMENT_METHOD_OPTIONS.find((option) => option.code === payment.paymentMethodCode)?.label ??
                      payment.paymentMethodCode}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-slate-600">Fecha del pago</dt>
                  <dd className="font-semibold text-slate-900">{formatDateTime(payment.retainedAt)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-brand-line pt-2">
                  <dt className="font-medium text-slate-600">Monto pagado</dt>
                  <dd data-testid="payment-gross-amount" className="text-lg font-bold text-brand-ink">
                    {formatCurrency(payment.grossAmount)}
                  </dd>
                </div>
              </dl>

              {downloadError !== null && (
                <div role="alert" data-testid="receipt-download-error" className="mt-4">
                  <Alert
                    variant="error"
                    title="No pudimos descargar el comprobante"
                    action={
                      <button type="button" onClick={clearError} className="text-sm font-semibold underline">
                        Cerrar
                      </button>
                    }
                  >
                    {downloadError.message}
                  </Alert>
                </div>
              )}

              <div className="mt-5">
                <Button
                  variant="brand"
                  onClick={() => void download(payment.id, payment.receiptNumber)}
                  disabled={isDownloading}
                  isLoading={isDownloading}
                >
                  {isDownloading ? (
                    'Descargando comprobante...'
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                      Descargar comprobante PDF
                    </>
                  )}
                </Button>
              </div>
            </section>

            <ReleaseWindowNotice
              status={payment.status}
              releaseDueAt={payment.releaseDueAt}
              hasOpenDispute={payment.hasOpenDispute}
            />

            <section
              aria-label="Línea de tiempo del pago"
              className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
            >
              <h2 className="mb-4 font-heading text-base font-bold text-brand-ink">Ciclo del pago</h2>
              <ClientPaymentTimeline payment={payment} />
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
