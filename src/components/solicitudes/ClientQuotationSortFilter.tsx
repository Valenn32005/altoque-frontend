import type { QuotationSortBy, QuotationStatus } from '../../types/quotation';
import { FilterChip } from '../ui/FilterChip';
import { FilterSelect } from '../ui/FilterSelect';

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
            <FilterChip
              key={filter.value}
              aria-selected={isActive}
              active={isActive}
              tone="green"
              onClick={() => onStatusChange(filter.value)}
            >
              {filter.label}
            </FilterChip>
          );
        })}
      </div>

      {/* Ordenamiento */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="client-quotation-sort-select"
          className="text-xs font-medium text-brand-muted whitespace-nowrap"
        >
          Ordenar por:
        </label>
        <FilterSelect
          id="client-quotation-sort-select"
          label="Ordenar por"
          tone="green"
          value={currentSort}
          onChange={(e) => onSortChange(e.target.value as QuotationSortBy)}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </FilterSelect>
      </div>
    </div>
  );
}
