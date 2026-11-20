import { Link, useParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { ServiceSettlementHeroCard } from '../components/settlements/ServiceSettlementHeroCard';
import { ServiceSettlementBreakdownCard } from '../components/settlements/ServiceSettlementBreakdownCard';
import { PROFESSIONAL_WORK_HISTORY_PATH } from '../constants/routes';
import { useWorkFinancialSummary } from '../hooks/useWorkFinancialSummary';
import { formatWorkDate } from '../../src/utils/workHistoryDate';

export function WorkSettlementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const parsedId = id ? Number(id) : NaN;
  // Un id no numérico (URL manuscrita o link viejo) debe caer en el estado de error,
  // no dejar el skeleton de carga activo para siempre.
  const serviceRequestId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const { status, data, serviceDetail, error, reload } = useWorkFinancialSummary(serviceRequestId);

  // Enmienda 2 (2026-11-15): CLOSED es un trabajo finalizado con pago ya
  // liberado; la liquidación se presenta igual que para COMPLETED (total
  // cobrado por el servicio y desglose final, sin montos pendientes).
  const isCompleted =
    data?.status === 'COMPLETED' || data?.status === 'CLOSED';
  const totalAmount = isCompleted
    ? data?.totalCharged ?? 0
    : data?.visitCharge ?? 0;

  // Enmienda 3 (2026-11-15): distingue si el pago está retenido/pendiente de
  // liberación o reembolsado para no mostrar un $0 sin contexto.
  const isPendingRelease =
    isCompleted &&
    !data?.settlement &&
    (data?.paymentStatus === 'RETAINED' ||
      data?.paymentStatus === 'PENDING_RELEASE');

  const isRefunded =
    isCompleted &&
    !data?.settlement &&
    data?.paymentStatus === 'REFUNDED';

  const statusLabel = !isCompleted
    ? 'En curso'
    : data?.status === 'CLOSED'
      ? 'Pagado'
      : 'Completado';
  const formattedDate = serviceDetail?.workDate ? formatWorkDate(serviceDetail.workDate) : '';

  return (
    <DashboardLayout variant="professional">
      <PageContainer variant="contained" className="space-y-6">
        <div>
          <nav className="text-xs font-bold uppercase tracking-wider text-brand-blue">
            PROFESIONAL / MIS TRABAJOS
          </nav>
          <h1 className="mt-1 font-heading text-3xl font-bold text-brand-ink">
            Liquidación del servicio
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Consultá lo cobrado por la visita y al concluir el trabajo.
          </p>
        </div>

        {status === 'loading' && (
          <div role="status" aria-label="Cargando liquidación" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="h-44 animate-pulse rounded-2xl border border-brand-line bg-white" />
              <div className="h-64 animate-pulse rounded-2xl border border-brand-line bg-white" />
            </div>
            <div className="h-64 animate-pulse rounded-2xl border border-brand-line bg-white" />
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-2xl border border-brand-line bg-white p-8 text-center shadow-sm">
            <h3 className="font-heading text-xl font-bold text-brand-ink">
              No pudimos cargar la liquidación
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
              {error ?? 'Ocurrió un error inesperado al consultar el detalle.'}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={reload}
                className="rounded-xl bg-brand-blue px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Reintentar
              </button>
              <Link
                to={PROFESSIONAL_WORK_HISTORY_PATH}
                className="rounded-xl border border-brand-line bg-white px-6 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-slate-50"
              >
                Volver al historial
              </Link>
            </div>
          </div>
        )}

        {status === 'success' && data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Columna principal */}
            <div className="space-y-6 lg:col-span-2">
              {isPendingRelease && (
                <div
                  role="status"
                  aria-label="Aviso de pago pendiente de liberación"
                  className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 text-amber-900"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-xl leading-none" aria-hidden="true">
                      ⏳
                    </span>
                    <div>
                      <h4 className="font-heading text-sm font-bold text-amber-900">
                        Pago pendiente de liberación
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-amber-800">
                        El trabajo fue completado y el pago está en custodia. La acreditación es automática una vez cumplido el plazo de liberación de fondos.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {isRefunded && (
                <div
                  role="status"
                  aria-label="Aviso de pago reembolsado"
                  className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5 text-rose-900"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-xl leading-none" aria-hidden="true">
                      ↩️
                    </span>
                    <div>
                      <h4 className="font-heading text-sm font-bold text-rose-900">
                        Pago reembolsado
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-rose-800">
                        El pago asociado a este servicio fue reembolsado al cliente.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* El héroe y el desglose solo distinguen finalizado vs en curso;
                  para CLOSED se les presenta el estado finalizado equivalente. */}
              <ServiceSettlementHeroCard
                status={data.status === 'CLOSED' ? 'COMPLETED' : data.status}
                amount={totalAmount}
                isPendingRelease={isPendingRelease}
              />

              <ServiceSettlementBreakdownCard
                summary={
                  data.status === 'CLOSED'
                    ? { ...data, status: 'COMPLETED' }
                    : data
                }
                workDate={serviceDetail?.workDate}
              />

              <div>
                <Link
                  to={PROFESSIONAL_WORK_HISTORY_PATH}
                  className="inline-flex w-full items-center justify-center rounded-xl border border-brand-line bg-white py-3 text-center text-sm font-semibold text-brand-ink transition hover:bg-slate-50 shadow-sm"
                >
                  Volver al historial
                </Link>
              </div>
            </div>

            {/* Columna lateral */}
            <div className="space-y-4 lg:col-span-1">
              <div className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    data.status === 'CLOSED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : isCompleted
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-brand-blue'
                  }`}
                >
                  {statusLabel}
                </span>

                <h3 className="mt-3 font-heading text-xl font-bold text-brand-ink">
                  {serviceDetail?.title ?? `Servicio #${data.serviceRequestId}`}
                </h3>

                <p className="mt-1 font-mono text-xs font-medium text-brand-muted">
                  #SRV-{data.serviceRequestId}
                </p>

                {serviceDetail?.description && (
                  <p className="mt-2 text-sm text-brand-muted">
                    {serviceDetail.description}
                  </p>
                )}

                <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-brand-muted space-y-1">
                  {serviceDetail?.clientName && (
                    <p>
                      Cliente: <strong className="font-semibold text-brand-ink">{serviceDetail.clientName}</strong>
                    </p>
                  )}
                  {formattedDate && <p>Fecha: {formattedDate}</p>}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
                <h4 className="font-heading text-sm font-bold text-brand-ink">
                  Liquidación por servicio
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                  Este detalle muestra solo los importes cobrados por este trabajo. No mezcla los cobros de otros servicios.
                </p>
              </div>
            </div>
          </div>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
