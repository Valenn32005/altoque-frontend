import type { ProfessionalQuotationStatusFilter } from '../../types/quotation';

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
  { key: 'COMPLETED', label: 'Finalizadas' },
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
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => onSelectFilter(tab.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              isActive
                ? 'bg-brand-blue text-white shadow-sm'
                : 'bg-white text-brand-ink border border-brand-line hover:bg-brand-soft'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
