import { ProfessionalSearchCard } from './ProfessionalSearchCard';
import type { ProfessionalSummaryItem } from '../../types/search';

export interface SearchResultsListProps {
  readonly professionals: readonly ProfessionalSummaryItem[];
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly hasNext: boolean;
  readonly totalElements: number;
  readonly onLoadMore: () => void;
}

function SearchSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando resultados de búsqueda"
      className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-5"
    >
      {[1, 2, 3].map((index) => (
        <div
          key={index}
          className="animate-pulse space-y-4 rounded-card border border-brand-line bg-white p-5 shadow-sm"
        >
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-full bg-brand-line" />
            <div className="flex-1 space-y-2.5">
              <div className="h-5 w-40 rounded bg-brand-line" />
              <div className="h-4 w-28 rounded bg-brand-line" />
              <div className="h-3 w-20 rounded bg-brand-line" />
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-brand-line pt-3">
            <div className="h-6 w-24 rounded bg-brand-line" />
            <div className="h-8 w-24 rounded-full bg-brand-line" />
          </div>
        </div>
      ))}
      <span className="sr-only">Cargando profesionales...</span>
    </div>
  );
}

export function SearchResultsList({
  professionals,
  isLoading,
  isLoadingMore,
  hasNext,
  totalElements,
  onLoadMore,
}: SearchResultsListProps) {
  if (isLoading) {
    return <SearchSkeleton />;
  }

  if (professionals.length === 0) {
    return (
      <div
        role="region"
        aria-label="Sin resultados de búsqueda"
        className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-ice text-brand-blue">
          <svg
            className="h-6 w-6"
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
        <h3 className="mt-3 font-heading text-lg font-bold text-brand-ink">
          No encontramos profesionales
        </h3>
        <p className="mt-1 text-sm text-brand-muted max-w-md mx-auto">
          No encontramos profesionales para tu búsqueda. Intentá con otra categoría o ajustá los
          filtros.
        </p>
      </div>
    );
  }

  const resultsCounterText = `${totalElements} ${
    totalElements === 1 ? 'profesional encontrado' : 'profesionales encontrados'
  }`;

  return (
    <section aria-label="Lista de profesionales encontrados" className="space-y-4">
      <div className="flex items-center justify-between pb-1">
        <p className="text-sm font-semibold text-brand-muted">{resultsCounterText}</p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-5">
        {professionals.map((prof) => (
          <ProfessionalSearchCard key={prof.id} professional={prof} />
        ))}
      </div>

      {/* Carga incremental o botón Ver más */}
      {isLoadingMore && (
        <div
          role="status"
          aria-label="Cargando más profesionales"
          className="flex items-center justify-center py-4"
        >
          <div className="flex items-center gap-2 text-sm text-brand-muted">
            <svg
              className="h-4 w-4 animate-spin text-brand-blue"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            <span>Cargando más profesionales...</span>
          </div>
        </div>
      )}

      {hasNext && !isLoadingMore && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={onLoadMore}
            className="inline-flex items-center justify-center rounded-full border border-brand-blue bg-white px-6 py-2.5 text-sm font-bold text-brand-blue shadow-sm hover:bg-brand-blue-tint transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
          >
            Ver más profesionales
          </button>
        </div>
      )}
    </section>
  );
}
