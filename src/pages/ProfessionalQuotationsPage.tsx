import { useState } from 'react';
import { Briefcase, ChevronLeft, ChevronRight, Inbox, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ActiveWorkDialog } from '../components/quotations/ActiveWorkDialog';
import { ProfessionalQuotationCard } from '../components/quotations/ProfessionalQuotationCard';
import { ProfessionalQuotationDetailModal } from '../components/quotations/ProfessionalQuotationDetailModal';
import { QuotationStatusTabs } from '../components/quotations/QuotationStatusTabs';
import { PROFESSIONAL_SOLICITUDES_PATH } from '../constants/routes';
import { useProfessionalQuotations } from '../hooks/useProfessionalQuotations';
import type { ProfessionalQuotationSummary } from '../types/quotation';
import { isActiveWorkQuotation } from '../utils/quotationWorkState';

export function ProfessionalQuotationsPage() {
  const {
    quotations,
    pagination,
    filter,
    setFilter,
    setPage,
    isLoading,
    error,
    refetch,
  } = useProfessionalQuotations();

  const [selectedQuotationId, setSelectedQuotationId] = useState<number | null>(
    null,
  );
  const [activeWorkQuotation, setActiveWorkQuotation] =
    useState<ProfessionalQuotationSummary | null>(null);

  const handleOpenDetail = (quotationId: number): void => {
    const quotation = quotations.find((item) => item.id === quotationId);
    if (
      quotation &&
      isActiveWorkQuotation({
        quotationStatus: quotation.status,
        serviceRequestStatus: quotation.serviceRequest.status,
      })
    ) {
      setActiveWorkQuotation(quotation);
      return;
    }
    setSelectedQuotationId(quotationId);
  };

  const selectedQuotation =
    selectedQuotationId === null
      ? null
      : quotations.find((item) => item.id === selectedQuotationId) ?? null;

  return (
    <DashboardLayout variant="professional">
      <div className="space-y-6">
        {/* Header de la sección */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-bold text-brand-ink">
              Mis Cotizaciones
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              Gestioná y consultá el estado de los cotizaciones que enviaste a clientes.
            </p>
          </div>

          <Link
            to={PROFESSIONAL_SOLICITUDES_PATH}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-blue px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-blue-dark"
          >
            <Briefcase size={15} aria-hidden="true" />
            <span>Buscar Nuevas Solicitudes</span>
          </Link>
        </div>

        {/* Filtros por estado */}
        <div className="rounded-card border border-brand-line bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
              Filtrar por estado:
            </span>
            <QuotationStatusTabs
              activeFilter={filter}
              onSelectFilter={setFilter}
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Estados de error */}
        {!isLoading && error && (
          <div className="rounded-card border border-rose-200 bg-rose-50 p-6 text-center shadow-sm">
            <h3 className="font-heading text-base font-bold text-rose-800">
              No pudimos cargar tus cotizaciones
            </h3>
            <p className="mt-1 text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Reintentar</span>
            </button>
          </div>
        )}

        {/* Estado de carga skeleton */}
        {isLoading && (
          <div
            role="status"
            aria-label="Cargando cotizaciones"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-48 animate-pulse rounded-card border border-brand-line bg-white p-5 shadow-sm"
              >
                <div className="h-4 w-1/3 rounded bg-brand-line" />
                <div className="mt-3 h-5 w-3/4 rounded bg-brand-line" />
                <div className="mt-6 h-4 w-1/2 rounded bg-brand-line" />
                <div className="mt-8 h-8 w-full rounded bg-brand-ice" />
              </div>
            ))}
          </div>
        )}

        {/* Estado vacío */}
        {!isLoading && !error && quotations.length === 0 && (
          <div
            data-testid="quotations-empty-state"
            className="rounded-card border border-brand-line bg-white px-6 py-12 text-center shadow-sm"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-ice text-brand-blue">
              <Inbox size={28} aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-brand-ink">
              {filter === 'ALL'
                ? 'Aún no enviaste cotizaciones'
                : 'No tenés cotizaciones con este estado'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
              {filter === 'ALL'
                ? 'Explorá las solicitudes de trabajo publicadas por clientes en tu zona y enviá tus propuestas económicas.'
                : 'Cambiá el filtro de estado o revisá todas tus cotizaciones realizadas.'}
            </p>
            {filter === 'ALL' ? (
              <Link
                to={PROFESSIONAL_SOLICITUDES_PATH}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-blue-dark"
              >
                Explorar Solicitudes
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className="mt-6 inline-flex items-center justify-center rounded-full border border-brand-blue px-6 py-2 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
              >
                Ver todas las cotizaciones
              </button>
            )}
          </div>
        )}

        {/* Grilla de cotizaciones */}
        {!isLoading && !error && quotations.length > 0 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {quotations.map((quotation) => (
                <ProfessionalQuotationCard
                  key={quotation.id}
                  quotation={quotation}
                  onOpenDetail={handleOpenDetail}
                />
              ))}
            </div>

            {/* Paginación */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-brand-line/60 bg-white p-4 rounded-xl">
                <span className="text-xs text-brand-muted">
                  Página {pagination.page + 1} de {pagination.totalPages} ({pagination.totalElements} cotizaciones en total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pagination.page === 0}
                    onClick={() => setPage(pagination.page - 1)}
                    className="inline-flex items-center gap-1 rounded-full border border-brand-line px-3 py-1.5 text-xs font-medium text-brand-ink transition hover:bg-brand-soft disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                    <span>Anterior</span>
                  </button>
                  <button
                    type="button"
                    disabled={pagination.isLast}
                    onClick={() => setPage(pagination.page + 1)}
                    className="inline-flex items-center gap-1 rounded-full border border-brand-line px-3 py-1.5 text-xs font-medium text-brand-ink transition hover:bg-brand-soft disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>Siguiente</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de Detalle */}
      <ProfessionalQuotationDetailModal
        quotationId={selectedQuotationId}
        serviceRequestId={selectedQuotation?.serviceRequest.id ?? null}
        workTitle={selectedQuotation?.serviceRequest.title ?? null}
        onClose={() => setSelectedQuotationId(null)}
      />

      {activeWorkQuotation !== null && (
        <ActiveWorkDialog
          isOpen
          serviceRequestId={activeWorkQuotation.serviceRequest.id}
          workTitle={activeWorkQuotation.serviceRequest.title}
          onClose={() => setActiveWorkQuotation(null)}
        />
      )}
    </DashboardLayout>
  );
}
