import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type FilterTone = 'green' | 'blue' | 'neutral' | 'red';

export interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** `submit` para el botón que envía el formulario de filtros; por defecto `button`. */
  readonly type?: 'button' | 'submit';
  /** Filtro seleccionado actualmente. */
  readonly active: boolean;
  /**
   * Color del filtro activo: verde para pantallas de cliente, azul para las de
   * profesional y neutro para administración.
   */
  readonly tone?: FilterTone;
  /** Cantidad opcional que se muestra como insignia roja (por ejemplo, no leídas). */
  readonly count?: number;
  readonly countTestId?: string;
  readonly children: ReactNode;
}

const ACTIVE_CLASSES: Readonly<Record<FilterTone, string>> = {
  green: 'border-brand-green bg-brand-green text-white',
  blue: 'border-brand-blue bg-brand-blue text-white',
  neutral: 'border-brand-night bg-brand-night text-white',
  red: 'border-brand-red bg-brand-red text-white hover:brightness-95',
};

const FOCUS_CLASSES: Readonly<Record<FilterTone, string>> = {
  green: 'focus-visible:ring-brand-green',
  blue: 'focus-visible:ring-brand-blue',
  neutral: 'focus-visible:ring-brand-muted',
  red: 'focus-visible:ring-brand-red',
};

/**
 * Botón de filtro con una única estética para toda la web: píldora con borde, fondo
 * blanco cuando está inactivo y relleno del color del rol cuando está activo.
 */
export function FilterChip({
  active,
  type = 'button',
  tone = 'green',
  count,
  countTestId,
  className = '',
  children,
  ...rest
}: FilterChipProps) {
  return (
    <button
      type={type}
      className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_CLASSES[tone]} ${
        active
          ? `${ACTIVE_CLASSES[tone]} shadow-sm`
          : 'border-brand-line bg-white text-brand-ink hover:bg-brand-ice'
      } ${className}`}
      {...rest}
    >
      {children}
      {count !== undefined && count > 0 && (
        <span
          data-testid={countTestId}
          className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-red px-1 text-xs font-bold leading-none text-white"
        >
          {count}
        </span>
      )}
    </button>
  );
}
