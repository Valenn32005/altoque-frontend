import { ChevronDown } from 'lucide-react';
import type { ReactNode, SelectHTMLAttributes } from 'react';
import type { FilterTone } from './FilterChip';

export interface FilterSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Identificador del `select`; vincula la etiqueta accesible. */
  readonly id: string;
  /** Etiqueta accesible (no visible). */
  readonly label: string;
  readonly tone?: FilterTone;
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
  className = '',
  children,
  ...rest
}: FilterSelectProps) {
  return (
    <div className={`relative inline-block ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        aria-label={label}
        className={`w-full appearance-none rounded-full border border-brand-line bg-white py-1.5 pl-3.5 pr-8 text-xs font-semibold text-brand-ink transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_CLASSES[tone]}`}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-muted"
      />
    </div>
  );
}
