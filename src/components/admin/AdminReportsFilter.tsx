import type { ReportStatus } from '../../types/reports';
import { REPORT_STATUS_LABELS } from '../../constants/reports';
import { Filter } from 'lucide-react';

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
      <div className="flex items-center gap-2 text-slate-700">
        <Filter className="h-4 w-4 text-slate-500" aria-hidden="true" />
        <span className="text-sm font-semibold">Filtrar por estado:</span>
      </div>

      <nav
        aria-label="Filtro de reportes por estado"
        className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
      >
        {FILTER_OPTIONS.map((option) => {
          const isSelected = selectedStatus === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              onClick={() => onStatusChange(option.value)}
              aria-pressed={isSelected}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
