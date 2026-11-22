import { useState } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { ClientWorkHistoryCard } from '../components/workHistory/ClientWorkHistoryCard';
import { ClientWorkHistorySummaryCard } from '../components/workHistory/ClientWorkHistorySummaryCard';
import { WorkHistoryEmptyState } from '../components/workHistory/WorkHistoryEmptyState';
import { WorkHistoryErrorState } from '../components/workHistory/WorkHistoryErrorState';
import { DatePeriodFilterModal } from '../components/workHistory/DatePeriodFilterModal';
import { useClientWorkHistory } from '../hooks/useClientWorkHistory';
import {
  describePeriod,
  getCurrentMonthPeriod,
  getMonthAndYearLabel,
} from '../utils/workHistoryDate';

export function ClientWorkHistoryPage() {
  const {
    status,
    items,
    totalElements,
    totalPages,
    periodFilter,
    setPeriodFilter,
    reload,
    page,
    setPage,
  } = useClientWorkHistory();

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const monthLabel = getMonthAndYearLabel();
  const periodDescription = describePeriod(periodFilter);
  const sectionCountLabel = `${totalElements} ${
    totalElements === 1 ? 'trabajo completado' : 'trabajos completados'
  }`;

  const handleResetToCurrentMonth = () => {
    setPeriodFilter(getCurrentMonthPeriod());
  };

  return (
    <DashboardLayout variant="client">
      <PageContainer className="space-y-6">
        <div>
          <nav className="text-xs font-bold uppercase tracking-wider text-brand-green">
            CLIENTE / MI HISTORIAL
          </nav>
          <h1 className="mt-1 font-heading text-3xl font-bold text-brand-ink">
            Historial de trabajos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Revisá los trabajos finalizados y accedé al pago de cada uno.
          </p>
        </div>

        {/* El título va contra la esquina, como en el resto de las pantallas; el contenido queda contenido y centrado. */}
        <PageContainer variant="contained" className="space-y-6">
        {/* Barra de período activo */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-white p-4 shadow-sm">
          <span className="text-sm font-medium text-brand-ink">
            {periodFilter.label}
          </span>
          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            className="text-sm font-semibold text-brand-green transition hover:underline"
          >
            Cambiar período
          </button>
        </div>

        {/* Contenido principal con sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {status === 'loading' && (
              <div
                role="status"
                aria-label="Cargando historial de trabajos"
                className="space-y-4"
              >
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-2xl border border-brand-line bg-white p-6"
                  />
                ))}
              </div>
            )}

            {status === 'error' && <WorkHistoryErrorState onRetry={reload} tone="green" />}

            {status === 'success' && items.length === 0 && (
              <WorkHistoryEmptyState
                periodLabel={periodFilter.label}
                onResetToCurrentMonth={handleResetToCurrentMonth}
                onChangePeriod={() => setIsFilterModalOpen(true)}
                tone="green"
              />
            )}

            {status === 'success' && items.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-brand-ink">
                  {sectionCountLabel}
                </h2>
                <div className="space-y-4">
                  {items.map((item) => (
                    <ClientWorkHistoryCard
                      key={item.serviceRequestId}
                      item={item}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setPage(page - 1)}
                      disabled={page === 0}
                      className="rounded-xl border border-brand-line bg-white px-4 py-2 text-sm font-semibold text-brand-ink transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      ← Anterior
                    </button>
                    <span className="text-sm text-brand-muted">
                      Página {page + 1} de {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage(page + 1)}
                      disabled={page >= totalPages - 1}
                      className="rounded-xl border border-brand-line bg-white px-4 py-2 text-sm font-semibold text-brand-ink transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Siguiente →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="lg:col-span-1">
            <ClientWorkHistorySummaryCard
              monthLabel={monthLabel}
              periodDescription={periodDescription}
              completedCount={totalElements}
              onRefresh={reload}
            />
          </div>
        </div>

        <DatePeriodFilterModal
          isOpen={isFilterModalOpen}
          currentFilter={periodFilter}
          onApply={(newFilter) => {
            setPeriodFilter(newFilter);
            setIsFilterModalOpen(false);
          }}
          onClose={() => setIsFilterModalOpen(false)}
          tone="green"
        />
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
