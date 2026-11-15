import { useState } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { WorkHistoryCard } from '../components/workHistory/WorkHistoryCard';
import { WorkHistorySummaryCard } from '../components/workHistory/WorkHistorySummaryCard';
import { WorkHistoryEmptyState } from '../components/workHistory/WorkHistoryEmptyState';
import { WorkHistoryErrorState } from '../components/workHistory/WorkHistoryErrorState';
import { DatePeriodFilterModal } from '../components/workHistory/DatePeriodFilterModal';
import { useWorkHistory } from '../hooks/useWorkHistory';
import { getCurrentMonthPeriod, getMonthAndYearLabel } from '../utils/workHistoryDate';

export function ProfessionalWorkHistoryPage() {
  const {
    status,
    items,
    activeTab,
    setActiveTab,
    periodFilter,
    setPeriodFilter,
    counts,
    reload,
  } = useWorkHistory();

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const monthLabel = getMonthAndYearLabel();
  const periodDescription = `Mostrando del ${periodFilter.label}.`;
  const isHired = activeTab === 'HIRED';
  const sectionCountLabel = isHired
    ? `${counts.hired} ${counts.hired === 1 ? 'trabajo en curso' : 'trabajos en curso'}`
    : `${counts.completed} ${counts.completed === 1 ? 'trabajo completado' : 'trabajos completados'}`;

  const handleResetToCurrentMonth = () => {
    setPeriodFilter(getCurrentMonthPeriod());
  };

  return (
    <DashboardLayout variant="professional">
      <PageContainer variant="contained" className="space-y-6">
        <div>
          <nav className="text-xs font-bold uppercase tracking-wider text-brand-blue">
            PROFESIONAL / MIS TRABAJOS
          </nav>
          <h1 className="mt-1 font-heading text-3xl font-bold text-brand-ink">
            Historial de trabajos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Seguí tus servicios y accedé al detalle de cada liquidación.
          </p>
        </div>

        {/* Pestañas de estado (En curso / Completados) */}
        <div className="flex rounded-2xl bg-slate-100 p-1.5 sm:max-w-md">
          <button
            type="button"
            role="tab"
            aria-selected={isHired}
            onClick={() => setActiveTab('HIRED')}
            className={`flex-1 rounded-xl py-2 text-center text-sm font-semibold transition ${
              isHired
                ? 'bg-white text-brand-ink shadow-sm'
                : 'text-brand-muted hover:text-brand-ink'
            }`}
          >
            En curso ({counts.hired})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isHired}
            onClick={() => setActiveTab('COMPLETED')}
            className={`flex-1 rounded-xl py-2 text-center text-sm font-semibold transition ${
              !isHired
                ? 'bg-white text-brand-ink shadow-sm'
                : 'text-brand-muted hover:text-brand-ink'
            }`}
          >
            Completados ({counts.completed})
          </button>
        </div>

        {/* Barra de período activo */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-white p-4 shadow-sm">
          <span className="text-sm font-medium text-brand-ink">
            {periodFilter.label}
          </span>
          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            className="text-sm font-semibold text-brand-blue transition hover:underline"
          >
            Cambiar período
          </button>
        </div>

        {/* Contenido principal con sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {status === 'loading' && (
              <div role="status" aria-label="Cargando historial de trabajos" className="space-y-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-2xl border border-brand-line bg-white p-6"
                  />
                ))}
              </div>
            )}

            {status === 'error' && (
              <WorkHistoryErrorState onRetry={reload} />
            )}

            {status === 'success' && items.length === 0 && (
              <WorkHistoryEmptyState
                periodLabel={periodFilter.label}
                statusTab={activeTab}
                onResetToCurrentMonth={handleResetToCurrentMonth}
                onChangePeriod={() => setIsFilterModalOpen(true)}
              />
            )}

            {status === 'success' && items.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-brand-ink">
                  {sectionCountLabel}
                </h2>
                <div className="space-y-4">
                  {items.map((item) => (
                    <WorkHistoryCard key={item.serviceRequestId} item={item} />
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-1">
            <WorkHistorySummaryCard
              monthLabel={monthLabel}
              periodDescription={periodDescription}
              hiredCount={counts.hired}
              completedCount={counts.completed}
              onRefresh={reload}
            />
          </div>
        </div>

        <DatePeriodFilterModal
          isOpen={isFilterModalOpen}
          currentFilter={periodFilter}
          activeStatusTab={activeTab}
          onApply={(newFilter) => {
            setPeriodFilter(newFilter);
            setIsFilterModalOpen(false);
          }}
          onClose={() => setIsFilterModalOpen(false)}
        />
      </PageContainer>
    </DashboardLayout>
  );
}
