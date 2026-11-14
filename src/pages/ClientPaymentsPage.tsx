/**
 * Historial de pagos del cliente (US 13): listado paginado con estado, monto, fecha, número de
 * comprobante y servicio, y descarga del comprobante PDF autenticado. Pantalla de cliente (verde).
 */
import { Link } from 'react-router-dom';
import { Download, Receipt, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PagePagination } from '../components/payments/PagePagination';
import { PaymentStatusBadge } from '../components/payments/PaymentStatusBadge';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { clientPaymentDetailPath } from '../constants/routes';
import { useClientPayments } from '../hooks/useClientPayments';
import { useDownloadReceipt } from '../hooks/useDownloadReceipt';
import { formatCurrency, formatDateTime } from '../utils/paymentFormat';
import { MIS_SOLICITUDES_PATH } from './MisSolicitudesPage';
import { PageContainer } from '../components/ui/PageContainer';

function LoadingState() {
  return (
    <div role="status" aria-label="Cargando tus pagos" className="space-y-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-24 animate-pulse rounded-card border border-brand-line bg-white" />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div
      data-testid="payments-empty"
      className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
    >
      <Receipt className="mx-auto h-10 w-10 text-brand-line" aria-hidden="true" />
      <h2 className="mt-3 font-heading text-lg font-bold text-brand-ink">Todavía no realizaste pagos</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-brand-muted">
        Cuando contrates a un profesional, vas a ver acá el pago con su comprobante.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Link
          to={MIS_SOLICITUDES_PATH}
          className="inline-flex items-center justify-center rounded-lg bg-brand-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-green-dark"
        >
          Ver mis solicitudes
        </Link>
        <Link
          to="/buscar"
          className="inline-flex items-center justify-center rounded-lg border border-brand-line px-4 py-2 text-sm font-semibold text-brand-ink transition hover:bg-brand-ice"
        >
          Buscar profesionales
        </Link>
      </div>
    </div>
  );
}

export function ClientPaymentsPage() {
  const { status, data, error, page, setPage, reload } = useClientPayments();
  const { downloadingPaymentId, isDownloading, error: downloadError, download, clearError } = useDownloadReceipt();

  return (
    <DashboardLayout variant="client">
      <PageContainer className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">Mis pagos</h1>
          <p className="mt-1 text-sm text-brand-muted">
            Consultá el estado de tus pagos y descargá los comprobantes.
          </p>
        </div>

        {/* El título y la descripción ocupan todo el ancho; los pagos van en el ancho de lectura, centrados. */}
        <PageContainer variant="contained" className="space-y-6">
        {downloadError !== null && (
          <div role="alert" data-testid="receipt-download-error">
            <Alert
              variant="error"
              title="No pudimos descargar el comprobante"
              action={
                <button type="button" onClick={clearError} className="text-sm font-semibold underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue">
                  Cerrar
                </button>
              }
            >
              {downloadError.message}
            </Alert>
          </div>
        )}

        {status === 'loading' && <LoadingState />}

        {status === 'error' && error !== null && (
          <div role="alert" data-testid="payments-error">
            <Alert
              variant="error"
              title="No pudimos cargar tus pagos"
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

        {status === 'success' && data !== null && data.content.length === 0 && <EmptyState />}

        {status === 'success' && data !== null && data.content.length > 0 && (
          <>
            <ul aria-label="Listado de pagos" className="space-y-3">
              {data.content.map((payment) => (
                <li
                  key={payment.id}
                  data-testid={`payment-item-${payment.id}`}
                  className="rounded-card border border-brand-line bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span data-testid="payment-receipt-number" className="text-sm font-bold text-brand-ink">
                          {payment.receiptNumber}
                        </span>
                        <PaymentStatusBadge status={payment.status} />
                      </div>
                      <p className="mt-1 truncate text-base font-semibold text-brand-ink">
                        <Link
                          to={`/solicitudes/${payment.serviceRequestId}`}
                          className="hover:underline focus:outline-none focus:ring-2 focus:ring-brand-green"
                        >
                          {payment.serviceRequestTitle}
                        </Link>
                      </p>
                      <p className="mt-1 text-sm text-brand-muted">
                        {payment.professionalName} · {formatDateTime(payment.retainedAt)}
                      </p>
                    </div>

                    <div className="flex flex-shrink-0 flex-col items-start gap-2 sm:items-end">
                      <p data-testid="payment-amount" className="text-lg font-bold text-brand-ink">
                        {formatCurrency(payment.grossAmount)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link to={clientPaymentDetailPath(payment.id)}>
                          <Button variant="outline" size="sm" tabIndex={-1}>
                            Ver detalle
                          </Button>
                        </Link>
                        <Button
                          variant="brand"
                          size="sm"
                          onClick={() => void download(payment.id, payment.receiptNumber)}
                          disabled={isDownloading}
                          isLoading={downloadingPaymentId === payment.id}
                          aria-label={`Descargar comprobante ${payment.receiptNumber}`}
                        >
                          {downloadingPaymentId === payment.id ? (
                            'Descargando comprobante...'
                          ) : (
                            <>
                              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                              Descargar comprobante
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <PagePagination
              ariaLabel="Paginación de pagos"
              page={data.page}
              totalPages={data.totalPages}
              onPrevious={() => setPage(page - 1)}
              onNext={() => setPage(page + 1)}
            />
          </>
        )}

        {status === 'loading' && page > 0 && (
          <p className="sr-only" aria-live="polite">
            Cargando página {page + 1}
          </p>
        )}
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
