import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSearchFilters } from '../hooks/useSearchFilters';
import { useProfessionalSearch } from '../hooks/useProfessionalSearch';
import { SearchFiltersPanel } from '../components/search/SearchFiltersPanel';
import { SearchResultsList } from '../components/search/SearchResultsList';
import { TradeSearchBox } from '../components/layout/TradeSearchBox';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const tradeFromUrl = searchParams.get('oficio') ?? '';
  const nameFromUrl = searchParams.get('q')?.trim() ?? '';
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const {
    draftFilters,
    appliedFilters,
    errors,
    isValid,
    updateDraft,
    applyFilters,
    resetFilters,
    setTradeCode,
  } = useSearchFilters({ tradeCode: tradeFromUrl });

  // El header navega a /buscar?oficio=<código>: al cambiar el parámetro se actualiza el filtro.
  useEffect(() => {
    if (tradeFromUrl !== appliedFilters.tradeCode) {
      setTradeCode(tradeFromUrl);
    }
  }, [tradeFromUrl, appliedFilters.tradeCode, setTradeCode]);

  const {
    professionals,
    isLoading,
    isLoadingMore,
    error,
    totalElements,
    hasNext,
    loadMore,
  } = useProfessionalSearch({ ...appliedFilters, q: nameFromUrl || undefined });

  return (
    <DashboardLayout>
      <PageContainer className="space-y-6">
        {/* Encabezado de la página */}
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
            Buscar profesionales
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Encontrá especialistas calificados para resolver tus tareas del hogar o comercio.
          </p>
          <div className="mt-4 max-w-2xl">
            <TradeSearchBox placeholder="Buscar por oficio o nombre del profesional" />
          </div>
          {nameFromUrl && (
            <p className="mt-2 text-sm font-medium text-brand-ink">
              Resultados para el nombre “{nameFromUrl}”
            </p>
          )}
        </div>
        <PageContainer variant="contained" className="space-y-6">

        {/* Botón de acordeón colapsable para mobile (< lg) */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileFiltersOpen((prev) => !prev)}
            aria-expanded={isMobileFiltersOpen}
            aria-controls="mobile-search-filters"
            className="inline-flex w-full items-center justify-between rounded-lg border border-brand-line bg-white px-4 py-2.5 text-sm font-semibold text-brand-ink shadow-sm hover:bg-brand-ice transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <span className="flex items-center gap-2">
              <svg
                className="h-4 w-4 text-brand-blue"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filtros de búsqueda
            </span>
            <svg
              className={`h-4 w-4 text-brand-muted transition-transform duration-200 ${
                isMobileFiltersOpen ? 'rotate-180' : ''
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isMobileFiltersOpen && (
            <div id="mobile-search-filters" className="mt-3">
              <SearchFiltersPanel
                draftFilters={draftFilters}
                errors={errors}
                isValid={isValid}
                updateDraft={updateDraft}
                applyFilters={() => {
                  const applied = applyFilters();
                  if (applied) {
                    setIsMobileFiltersOpen(false);
                  }
                  return applied;
                }}
                resetFilters={resetFilters}
                setTradeCode={setTradeCode}
              />
            </div>
          )}
        </div>

        {/* Barra de filtros de ancho completo en desktop (hidden en mobile cuando no expandido) */}
        <div className="hidden lg:block">
          <SearchFiltersPanel
            draftFilters={draftFilters}
            errors={errors}
            isValid={isValid}
            updateDraft={updateDraft}
            applyFilters={applyFilters}
            resetFilters={resetFilters}
            setTradeCode={setTradeCode}
          />
        </div>

        {/* Contador de resultados */}
        {!isLoading && !error && (
          <div className="text-sm font-semibold text-brand-muted">
            {totalElements}{' '}
            {totalElements === 1 ? 'profesional disponible' : 'profesionales disponibles'}
          </div>
        )}

        {/* Contenido / Lista de resultados a ancho completo */}
        <main>
          {error ? (
            <div
              role="alert"
              className="rounded-card border border-brand-red/20 bg-brand-red-tint/30 p-6 text-center shadow-sm"
            >
              <p className="font-semibold text-brand-red">{error}</p>
            </div>
          ) : (
            <SearchResultsList
              professionals={professionals}
              isLoading={isLoading}
              isLoadingMore={isLoadingMore}
              hasNext={hasNext}
              totalElements={totalElements}
              onLoadMore={loadMore}
            />
          )}
        </main>
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}