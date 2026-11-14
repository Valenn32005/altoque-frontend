/**
 * Liquidaciones del profesional (US 13): listado paginado con monto bruto, comisión (tasa y
 * monto), neto, estado, cuenta de destino y fechas. Muestra lo que informa el backend: nunca
 * calcula la comisión. Pantalla de profesional: azul, sin verde de marca.
 */
import { Link } from 'react-router-dom';
import { Landmark, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PagePagination } from '../components/payments/PagePagination';
import { DirectChargeSection } from '../components/settlements/DirectChargeSection';
import { SettlementStatusBadge } from '../components/settlements/SettlementStatusBadge';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { PROFESSIONAL_BANK_ACCOUNT_PATH } from '../constants/routes';
import { useProfessionalSettlements } from '../hooks/useProfessionalSettlements';
import { formatCurrency, formatDateTime, formatPercent } from '../utils/paymentFormat';
import { PageContainer } from '../components/ui/PageContainer';

function LoadingState() {
  return (
    <div role="status" aria-label="Cargando tus liquidaciones" className="space-y-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-32 animate-pulse rounded-card border border-brand-line bg-white" />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div
      data-testid="settlements-empty"
      className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
    >
      <Landmark className="mx-auto h-10 w-10 text-brand-line" aria-hidden="true" />
      <h2 className="mt-3 font-heading text-lg font-bold text-brand-ink">Todavía no tenés liquidaciones</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-brand-muted">
        Las liquidaciones se generan automáticamente cuando pasan las 48 horas de finalizado el servicio sin reclamos.
      </p>
    </div>
  );
}

export function ProfessionalSettlementsPage() {
  const { status, data, error, page, setPage, reload, hasPendingTransfer } = useProfessionalSettlements();

  return (
    <DashboardLayout variant="professional">
      <PageContainer className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-brand-ink">Mis liquidaciones</h1>
            <p className="mt-1 text-sm text-brand-muted">
              Consultá cuánto cobraste por cada servicio, la comisión de la plataforma y el estado de la transferencia.
            </p>
          </div>
          <Link
            to={PROFESSIONAL_BANK_ACCOUNT_PATH}
            data-testid="settlements-bank-account-link"
            className="inline-flex items-center justify-center rounded-full border border-brand-blue px-4 py-2 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
          >
            Cuenta bancaria
          </Link>
        </div>

        <PageContainer variant="contained" className="space-y-6">
        {/* La cabecera ocupa todo el ancho; el aviso y las liquidaciones van en el ancho de lectura, centrados. */}
        <PageContainer variant="reading" className="space-y-6">
        {hasPendingTransfer && (
          <div role="status" data-testid="pending-transfer-banner">
            <Alert
              variant="warning"
              title="Tenés fondos pendientes de transferencia"
              action={
                <Link
                  to={PROFESSIONAL_BANK_ACCOUNT_PATH}
                  className="text-sm font-semibold underline"
                  data-testid="pending-transfer-link"
                >
                  Vincular mi cuenta
                </Link>
              }
            >
              Vinculá tu cuenta bancaria para recibir tus cobros acumulados.
            </Alert>
          </div>
        )}

        {status === 'loading' && <LoadingState />}

        {status === 'error' && error !== null && (
          <div role="alert" data-testid="settlements-error">
            <Alert
              variant="error"
              title="No pudimos cargar tus liquidaciones"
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
            <ul aria-label="Listado de liquidaciones" className="space-y-3">
              {data.content.map((item) => (
                <li
                  key={item.id ?? `payment-${item.paymentId}`}
                  data-testid={`settlement-item-${item.id ?? `payment-${item.paymentId}`}`}
                  className="rounded-card border border-brand-line bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="min-w-0 truncate text-base font-semibold text-brand-ink">
                      {item.serviceRequestTitle}
                    </h2>
                    <SettlementStatusBadge status={item.status} />
                  </div>
                  <p className="mt-1 text-xs text-brand-muted">
                    {item.status === 'PENDING' ? 'Pagado por el cliente el' : 'Generada el'}{' '}
                    {formatDateTime(item.createdAt)}
                  </p>

                  <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="font-medium text-brand-muted">Monto bruto</dt>
                      <dd data-testid="settlement-gross" className="font-semibold text-brand-ink">
                        {formatCurrency(item.grossAmount)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-brand-muted">
                        Comisión <span data-testid="settlement-rate">({formatPercent(item.commissionRate)})</span>
                      </dt>
                      <dd data-testid="settlement-commission" className="font-semibold text-brand-ink">
                        − {formatCurrency(item.commissionAmount)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-brand-muted">Neto a cobrar</dt>
                      <dd data-testid="settlement-net" className="text-lg font-bold text-brand-blue-dark">
                        {formatCurrency(item.netAmount)}
                      </dd>
                    </div>
                  </dl>

                  {item.status === 'TRANSFERRED' ? (
                    <div data-testid="settlement-transfer-info" className="mt-4 border-t border-brand-line pt-3 text-xs text-brand-muted">
                      <p>
                        Transferida el <span className="font-semibold">{formatDateTime(item.transferredAt)}</span>
                        {item.destinationAccountType && item.destinationAccountIdentifier ? (
                          <>
                            {' '}a la cuenta {item.destinationAccountType === 'CBU' ? 'CBU' : 'alias'}{' '}
                            <span className="break-all font-semibold">{item.destinationAccountIdentifier}</span>
                          </>
                        ) : null}
                        .
                      </p>
                      {item.transferReference && (
                        <p className="mt-0.5">
                          Referencia: <span className="font-semibold">{item.transferReference}</span>
                        </p>
                      )}
                    </div>
                  ) : item.status === 'PENDING' ? (
                    <div
                      data-testid="settlement-awaiting-release-info"
                      className="mt-4 rounded-card border border-brand-warning-line bg-brand-warning-tint p-3 text-xs text-brand-warning-ink"
                    >
                      El cliente ya pagó este trabajo. El cobro queda pendiente hasta que se libere el pago y se
                      genere tu liquidación.
                    </div>
                  ) : (
                    <div
                      data-testid="settlement-pending-info"
                      className="mt-4 rounded-card border border-brand-warning-line bg-brand-warning-tint p-3 text-xs text-brand-warning-ink"
                    >
                      Todavía no se transfirió: necesitamos tu CBU o alias para depositarte este cobro.{' '}
                      <Link to={PROFESSIONAL_BANK_ACCOUNT_PATH} className="font-semibold underline">
                        Vincular mi cuenta
                      </Link>
                    </div>
                  )}

                  <DirectChargeSection
                    serviceRequestId={item.serviceRequestId}
                    netAmount={item.netAmount}
                    directChargeAmount={item.directChargeAmount ?? null}
                    totalCollectedAmount={item.totalCollectedAmount ?? item.netAmount}
                    onSaved={reload}
                  />
                </li>
              ))}
            </ul>

            <PagePagination
              ariaLabel="Paginación de liquidaciones"
              page={data.page}
              totalPages={data.totalPages}
              onPrevious={() => setPage(page - 1)}
              onNext={() => setPage(page + 1)}
            />
          </>
        )}
        </PageContainer>
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
