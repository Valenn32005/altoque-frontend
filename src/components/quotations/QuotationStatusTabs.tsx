import type { ProfessionalQuotationStatusFilter } from '../../types/quotation';
import { FilterChip } from '../ui/FilterChip';

export interface QuotationStatusTabsProps {
  readonly activeFilter: ProfessionalQuotationStatusFilter;
  readonly onSelectFilter: (filter: ProfessionalQuotationStatusFilter) => void;
  readonly disabled?: boolean;
}

const TABS: readonly {
  readonly key: ProfessionalQuotationStatusFilter;
  readonly label: string;
}[] = [
  { key: 'ALL', label: 'Todas' },
  { key: 'SENT', label: 'Enviadas' },
  { key: 'ACCEPTED', label: 'Aceptadas' },
  { key: 'REJECTED', label: 'Rechazadas' },
  { key: 'CANCELLED', label: 'Canceladas' },
];

export function QuotationStatusTabs({
  activeFilter,
  onSelectFilter,
  disabled = false,
}: QuotationStatusTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filtrar cotizaciones por estado"
      className="flex flex-wrap gap-2"
    >
      {TABS.map((tab) => {
        const isActive = activeFilter === tab.key;
        return (
          <FilterChip
            key={tab.key}
            role="tab"
            aria-selected={isActive}
            active={isActive}
            tone="blue"
            disabled={disabled}
            onClick={() => onSelectFilter(tab.key)}
          >
            {tab.label}
          </FilterChip>
        );
      })}
    </div>
  );
}
