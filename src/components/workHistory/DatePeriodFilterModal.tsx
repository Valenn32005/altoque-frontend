import { useState, useEffect } from 'react';
import type { DatePeriodFilter } from '../../types/workHistory';
import {
  formatCustomPeriodLabel,
  getAllPeriod,
  getCurrentMonthPeriod,
  getMonthAndYearLabel,
  validateDateRange,
} from '../../utils/workHistoryDate';
import type { WorkHistoryTone } from './workHistoryTone';

const MODAL_TONES: Readonly<Record<WorkHistoryTone, {
  selected: string;
  radio: string;
  field: string;
  primary: string;
}>> = {
  blue: {
    selected: 'border-brand-blue bg-blue-50/30',
    radio: 'text-brand-blue focus:ring-brand-blue',
    field: 'focus:border-brand-blue focus:ring-brand-blue/20',
    primary: 'bg-brand-blue hover:bg-blue-700 focus:ring-brand-blue/20',
  },
  green: {
    selected: 'border-brand-green bg-brand-green-tint/40',
    radio: 'text-brand-green focus:ring-brand-green',
    field: 'focus:border-brand-green focus:ring-brand-green/20',
    primary: 'bg-brand-green hover:bg-brand-green-dark focus:ring-brand-green/20',
  },
};

export interface DatePeriodFilterModalProps {
  readonly isOpen: boolean;
  readonly currentFilter: DatePeriodFilter;
  readonly onApply: (newFilter: DatePeriodFilter) => void;
  readonly onClose: () => void;
  /** Color según el rol: azul (profesional, por defecto) o verde (cliente). */
  readonly tone?: WorkHistoryTone;
}

export function DatePeriodFilterModal({
  isOpen,
  currentFilter,
  onApply,
  onClose,
  tone = 'blue',
}: DatePeriodFilterModalProps) {
  const palette = MODAL_TONES[tone];
  const [selectedType, setSelectedType] = useState<
    'all' | 'current_month' | 'custom_range'
  >(currentFilter.type);
  const [fromDate, setFromDate] = useState(currentFilter.from ?? '');
  const [toDate, setToDate] = useState(currentFilter.to ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedType(currentFilter.type);
      setFromDate(currentFilter.from ?? '');
      setToDate(currentFilter.to ?? '');
      setValidationError(null);
    }
  }, [isOpen, currentFilter]);

  if (!isOpen) return null;

  const monthLabel = getMonthAndYearLabel();
  const statusLabel = 'Completados';

  const handleApply = () => {
    if (selectedType === 'all') {
      onApply(getAllPeriod());
      return;
    }

    if (selectedType === 'current_month') {
      onApply(getCurrentMonthPeriod());
      return;
    }

    const { isValid, error } = validateDateRange(fromDate, toDate);
    if (!isValid) {
      setValidationError(error ?? 'Fechas inválidas');
      return;
    }

    const label = formatCustomPeriodLabel(fromDate, toDate);
    onApply({
      type: 'custom_range',
      from: fromDate,
      to: toDate,
      label,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="period-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <h2
          id="period-modal-title"
          className="font-heading text-2xl font-bold text-brand-ink"
        >
          ¿Qué período querés consultar?
        </h2>
        <p className="mt-1 text-sm text-brand-muted">
          El filtro se aplica al estado seleccionado:{' '}
          <span className="font-semibold text-brand-ink">{statusLabel}</span>.
        </p>

        <div className="mt-6 space-y-4">
          {/* Opción 0: Todos los trabajos */}
          <label
            className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
              selectedType === 'all'
                ? palette.selected
                : 'border-brand-line hover:border-slate-300'
            }`}
          >
            <span className="text-sm font-semibold text-brand-ink">
              Todos los trabajos
            </span>
            <input
              type="radio"
              name="periodType"
              value="all"
              checked={selectedType === 'all'}
              onChange={() => {
                setSelectedType('all');
                setValidationError(null);
              }}
              className={`h-4 w-4 ${palette.radio}`}
            />
          </label>

          {/* Opción 1: Este mes */}
          <label
            className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
              selectedType === 'current_month'
                ? palette.selected
                : 'border-brand-line hover:border-slate-300'
            }`}
          >
            <span className="text-sm font-semibold text-brand-ink">
              Este mes · {monthLabel}
            </span>
            <input
              type="radio"
              name="periodType"
              value="current_month"
              checked={selectedType === 'current_month'}
              onChange={() => {
                setSelectedType('current_month');
                setValidationError(null);
              }}
              className={`h-4 w-4 ${palette.radio}`}
            />
          </label>

          {/* Opción 2: Rango personalizado */}
          <div
            className={`rounded-xl border p-4 transition ${
              selectedType === 'custom_range'
                ? palette.selected
                : 'border-brand-line'
            }`}
          >
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-sm font-semibold text-brand-ink">
                Rango personalizado
              </span>
              <input
                type="radio"
                name="periodType"
                value="custom_range"
                checked={selectedType === 'custom_range'}
                onChange={() => setSelectedType('custom_range')}
                className={`h-4 w-4 ${palette.radio}`}
              />
            </label>

            {selectedType === 'custom_range' && (
              <div className="mt-4 space-y-3 pt-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="modal-from-date"
                      className="block text-xs font-semibold text-brand-muted"
                    >
                      Desde
                    </label>
                    <input
                      id="modal-from-date"
                      type="date"
                      value={fromDate}
                      onChange={(e) => {
                        setFromDate(e.target.value);
                        setValidationError(null);
                      }}
                      className={`mt-1 block w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-sm text-brand-ink focus:outline-none focus:ring-2 ${palette.field}`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal-to-date"
                      className="block text-xs font-semibold text-brand-muted"
                    >
                      Hasta
                    </label>
                    <input
                      id="modal-to-date"
                      type="date"
                      value={toDate}
                      onChange={(e) => {
                        setToDate(e.target.value);
                        setValidationError(null);
                      }}
                      className={`mt-1 block w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-sm text-brand-ink focus:outline-none focus:ring-2 ${palette.field}`}
                    />
                  </div>
                </div>

                {validationError ? (
                  <p className="text-xs font-semibold text-red-600">
                    {validationError}
                  </p>
                ) : (
                  <p className="text-xs text-brand-muted">
                    Incluye trabajos dentro de ambas fechas.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleApply}
            className={`flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 ${palette.primary}`}
          >
            Aplicar período
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-brand-line bg-white py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-line"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
