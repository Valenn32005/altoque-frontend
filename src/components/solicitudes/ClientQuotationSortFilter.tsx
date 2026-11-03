import type { QuotationSortBy, QuotationStatus } from '../../types/quotation';

export interface ClientQuotationSortFilterProps {
  readonly currentSort: QuotationSortBy;
  readonly currentStatus: QuotationStatus | 'ALL';
  readonly onSortChange: (sort: QuotationSortBy) => void;
  readonly onStatusChange: (status: QuotationStatus | 'ALL') => void;
}

const SORT_OPTIONS: readonly { value: QuotationSortBy; label: string }[] = [
  { value: 'DATE_DESC', label: 'Más recientes' },
  { value: 'PRICE_ASC', label: 'Menor precio' },
  { value: 'PRICE_DESC', label: 'Mayor precio' },
  { value: 'RATING_DESC', label: 'Mejor calificación' },
  { value: 'TIME_ASC', label: 'Menor tiempo' },
];

const STATUS_FILTERS: readonly { value: QuotationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'SENT', label: 'Recibidas' },
  { value: 'ACCEPTED', label: 'Aceptadas' },
  { value: 'REJECTED', label: 'Rechazadas' },
];

export function ClientQuotationSortFilter({
  currentSort,
  currentStatus,
  onSortChange,
  onStatusChange,
}: ClientQuotationSortFilterProps) {
  return (
    <div className="flex flex-col gap-3 rounded-card border border-brand-line bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      {/* Filtros de estado */}
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrar por estado">
        {STATUS_FILTERS.map((filter) => {
          const isActive = currentStatus === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onStatusChange(filter.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Ordenamiento */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="client-quotation-sort-select"
          className="text-xs font-medium text-slate-500 whitespace-nowrap"
        >
          Ordenar por:
        </label>
        <select
          id="client-quotation-sort-select"
          value={currentSort}
          onChange={(e) => onSortChange(e.target.value as QuotationSortBy)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
