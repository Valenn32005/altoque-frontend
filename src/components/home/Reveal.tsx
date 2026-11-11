import type { ReactNode } from 'react';
import { useReveal } from '../../hooks/useReveal';

interface RevealProps {
  children: ReactNode;
  /** Retraso en ms para escalonar elementos hermanos. */
  delay?: number;
  className?: string;
  /** Elemento contenedor; `li` para usarlo dentro de listas. */
  as?: 'div' | 'li';
}

/** Hace aparecer a su contenido con un fundido suave al entrar en pantalla. */
export function Reveal({
  children,
  delay = 0,
  className = '',
  as = 'div',
}: RevealProps) {
  const { ref, isVisible } = useReveal<HTMLElement>();
  const Tag = as as 'div';
  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`reveal ${isVisible ? 'is-visible' : ''} ${className}`}
      style={{ '--rd': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
