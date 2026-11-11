import type { ReportStatus } from '../../types/reports';
import { REPORT_STATUS_LABELS } from '../../constants/reports';
import { Filter } from 'lucide-react';
import { FilterChip } from '../ui/FilterChip';

export type AdminReportsFilterStatus = 'TODOS' | ReportStatus;

export interface AdminReportsFilterProps {
  selectedStatus: AdminReportsFilterStatus;
  onStatusChange: (status: AdminReportsFilterStatus) => void;
  disabled?: boolean;
}

interface FilterOption {
  value: AdminReportsFilterStatus;
  label: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'PENDIENTE', label: REPORT_STATUS_LABELS.PENDIENTE },
  { value: 'REVISADO', label: REPORT_STATUS_LABELS.REVISADO },
  { value: 'DESESTIMADO', label: REPORT_STATUS_LABELS.DESESTIMADO },
];

export function AdminReportsFilter({
  selectedStatus,
  onStatusChange,
  disabled = false,
}: AdminReportsFilterProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-2 text-brand-ink">
        <Filter className="h-4 w-4 text-brand-muted" aria-hidden="true" />
        <span className="text-sm font-semibold">Filtrar por estado:</span>
      </div>

      <nav aria-label="Filtro de reportes por estado" className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.map((option) => (
          <FilterChip
            key={option.value}
            tone="neutral"
            active={selectedStatus === option.value}
            aria-pressed={selectedStatus === option.value}
            disabled={disabled}
            onClick={() => onStatusChange(option.value)}
          >
            {option.label}
          </FilterChip>
        ))}
      </nav>
    </div>
  );
}
