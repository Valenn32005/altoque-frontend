import { ChevronDown } from 'lucide-react';
import type { ReactNode, SelectHTMLAttributes } from 'react';
import type { FilterTone } from './FilterChip';
import { FILTER_FIELD_CLASS } from './FilterBar';

export interface FilterSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Identificador del `select`; vincula la etiqueta accesible. */
  readonly id: string;
  /** Etiqueta accesible (no visible). */
  readonly label: string;
  readonly tone?: FilterTone;
  /** `pill` (por defecto) o `field`: campo rectangular para las barras de filtros. */
  readonly variant?: 'pill' | 'field';
  readonly children: ReactNode;
}

const FOCUS_CLASSES: Readonly<Record<FilterTone, string>> = {
  green: 'focus-visible:ring-brand-green',
  blue: 'focus-visible:ring-brand-blue',
  neutral: 'focus-visible:ring-brand-muted',
  red: 'focus-visible:ring-brand-red',
};

/**
 * Selector de filtros con la misma estética que `FilterChip`: píldora con borde, texto
 * semibold y flecha propia, para que botones y desplegables se vean como una familia.
 */
export function FilterSelect({
  id,
  label,
  tone = 'green',
  variant = 'pill',
  className = '',
  children,
  ...rest
}: FilterSelectProps) {
  const isField = variant === 'field';
  return (
    <div className={`relative ${isField ? 'block' : 'inline-block'} ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        aria-label={label}
        className={
          isField
            ? `${FILTER_FIELD_CLASS} appearance-none pr-9 ${FOCUS_CLASSES[tone]}`
            : `w-full appearance-none rounded-full border border-brand-line bg-white py-1.5 pl-3.5 pr-8 text-xs font-semibold text-brand-ink transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_CLASSES[tone]}`
        }
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-brand-muted ${isField ? 'right-3 h-4 w-4' : 'right-2.5 h-3.5 w-3.5'}`}
      />
    </div>
  );
}
