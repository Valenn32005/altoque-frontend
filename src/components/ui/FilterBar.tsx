import type { ReactNode } from 'react';

/**
 * Piezas compartidas de las barras de filtros de /buscar (cliente) y /solicitudes
 * (profesional): una sola tarjeta con los campos en cuadrícula, cada uno con su
 * etiqueta visible, y las acciones al pie separadas por una línea.
 */

/** Clases comunes de los controles de campo (select, input, desplegable). */
export const FILTER_FIELD_CLASS =
  'h-10 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-medium text-brand-ink transition hover:border-brand-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50';

export interface FilterBarProps {
  readonly children: ReactNode;
  /** Contenido de la parte superior de la tarjeta (por ejemplo, pestañas). */
  readonly header?: ReactNode;
  readonly className?: string;
}

/** Tarjeta contenedora de toda la barra de filtros. */
export function FilterBar({ children, header, className = '' }: FilterBarProps) {
  return (
    <div className={`rounded-card border border-brand-line bg-white shadow-sm ${className}`}>
      {header !== undefined && (
        <div className="border-b border-brand-line px-4 py-3 sm:px-5">{header}</div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

export interface FilterFieldProps {
  /** Etiqueta visible; la etiqueta accesible la aporta el propio control. */
  readonly label: string;
  readonly children: ReactNode;
  readonly className?: string;
}

/** Campo de la barra: etiqueta pequeña arriba y el control debajo. */
export function FilterField({ label, children, className = '' }: FilterFieldProps) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span aria-hidden="true" className="text-xs font-semibold text-brand-muted">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Cuadrícula responsiva de campos. */
export function FilterFields({ children }: { readonly children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

/** Pie de la tarjeta con las acciones (limpiar / aplicar), alineadas a la derecha. */
export function FilterBarActions({ children }: { readonly children: ReactNode }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-brand-line pt-4">
      {children}
    </div>
  );
}
