import { useState } from 'react';
import { useSearchFilters } from '../hooks/useSearchFilters';
import { useProfessionalSearch } from '../hooks/useProfessionalSearch';
import { SearchFiltersPanel } from '../components/search/SearchFiltersPanel';
import { SearchResultsList } from '../components/search/SearchResultsList';
import { DashboardLayout } from '../components/layout/DashboardLayout';

export function SearchPage() {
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
  } = useSearchFilters();

  const {
    professionals,
    isLoading,
    isLoadingMore,
    error,
    totalElements,
    hasNext,
    loadMore,
  } = useProfessionalSearch(appliedFilters);

  const hasSelectedTrade = Boolean(
    appliedFilters.tradeCode && appliedFilters.tradeCode.trim().length > 0,
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Encabezado de la página */}
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
            Buscar profesionales
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Encontrá especialistas calificados para resolver tus tareas del hogar o comercio.
          </p>
        </div>

        {/* Botón de acordeón colapsable para mobile (< lg) */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileFiltersOpen((prev) => !prev)}
            aria-expanded={isMobileFiltersOpen}
            aria-controls="mobile-search-filters"
            className="inline-flex w-full items-center justify-between rounded-lg border border-brand-line bg-white px-4 py-2.5 text-sm font-semibold text-brand-ink shadow-sm hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue"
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
        {hasSelectedTrade && !isLoading && !error && (
          <div className="text-sm font-semibold text-brand-muted">
            {totalElements}{' '}
            {totalElements === 1 ? 'profesional disponible' : 'profesionales disponibles'}
          </div>
        )}

        {/* Contenido / Lista de resultados a ancho completo */}
        <main>
          {!hasSelectedTrade ? (
            <div
              role="region"
              aria-label="Estado inicial de búsqueda"
              className="rounded-card border border-brand-line bg-white p-10 text-center shadow-sm"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-ice text-brand-blue">
                <svg
                  className="h-7 w-7"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
              </div>
              <h2 className="mt-4 font-heading text-lg font-bold text-brand-ink">
                Seleccioná una categoría para comenzar
              </h2>
              <p className="mt-1.5 text-sm text-brand-muted max-w-md mx-auto">
                Elegí un oficio en los filtros para explorar los profesionales disponibles y comparar
                calificaciones, costos y documentación.
              </p>
            </div>
          ) : error ? (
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
      </div>
    </DashboardLayout>
  );
}