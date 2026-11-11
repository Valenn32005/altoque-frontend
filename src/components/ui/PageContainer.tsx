import type { HTMLAttributes, ReactNode } from 'react';

/**
 * Ancho de la página:
 * - `full`: ocupa todo el ancho disponible (listados, detalles, dashboards, encabezado y pie).
 * - `contained`: hasta 1200 px, centrado, para vistas de listados y paneles que no deben
 *   estirarse en monitores anchos (búsqueda, dashboard, notificaciones, favoritos).
 * - `reading`: ancho de lectura de 896 px, centrado, para formularios y texto corrido.
 * - `wide`: 1075 px (un 20 % más que `reading`), centrado, para formularios de dos columnas
 *   como el pago.
 */
export type PageContainerVariant = 'full' | 'contained' | 'reading' | 'wide';

export interface PageContainerProps extends HTMLAttributes<HTMLElement> {
  readonly children?: ReactNode;
  /** Elemento HTML a renderizar (por defecto `div`). */
  readonly as?: 'div' | 'section' | 'article' | 'main' | 'header' | 'footer';
  readonly variant?: PageContainerVariant;
  /**
   * Agrega el relleno lateral responsivo (16/24/32 px). Solo hace falta fuera de
   * `DashboardLayout`, que ya aporta el relleno del área principal.
   */
  readonly padded?: boolean;
}

const VARIANT_CLASSES: Readonly<Record<PageContainerVariant, string>> = {
  full: 'w-full',
  contained: 'mx-auto w-full max-w-[1200px]',
  reading: 'mx-auto w-full max-w-4xl',
  wide: 'mx-auto w-full max-w-[1075px]',
};

const PADDING_CLASSES = 'px-4 sm:px-6 lg:px-8';

/**
 * Contenedor de página compartido: único lugar donde se define el ancho del contenido,
 * para que cliente, profesional y páginas públicas sigan las mismas reglas.
 */
export function PageContainer({
  as: Tag = 'div',
  variant = 'full',
  padded = false,
  className = '',
  children,
  ...rest
}: PageContainerProps) {
  const classes = [VARIANT_CLASSES[variant], padded ? PADDING_CLASSES : '', className]
    .filter((value) => value.length > 0)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
