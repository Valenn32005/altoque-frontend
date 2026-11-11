import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface EmptyStateAction {
  readonly label: string;
  readonly to: string;
  /** `primary` rellena el botón con el color del rol; `secondary` solo lo contornea. */
  readonly variant?: 'primary' | 'secondary';
}

export interface EmptyStateProps {
  readonly icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  readonly title: string;
  readonly description?: ReactNode;
  readonly actions?: readonly EmptyStateAction[];
  /** Color de la identidad: verde para el cliente, azul para el profesional. */
  readonly tone?: 'green' | 'blue';
  readonly className?: string;
}

const TONES = {
  green: {
    icon: 'bg-brand-green-tint text-brand-green',
    primary: 'bg-brand-green text-white hover:bg-brand-green-dark',
    secondary: 'border border-brand-green text-brand-green hover:bg-brand-green-tint',
    ring: 'focus-visible:ring-brand-green',
  },
  blue: {
    icon: 'bg-brand-blue-tint text-brand-blue',
    primary: 'bg-brand-blue text-white hover:bg-brand-blue-dark',
    secondary: 'border border-brand-blue text-brand-blue hover:bg-brand-blue-tint',
    ring: 'focus-visible:ring-brand-blue',
  },
} as const;

/**
 * Estado vacío compartido: ícono, título, explicación y acciones directas, en una tarjeta
 * centrada de hasta 800 px. Sustituye a los textos sueltos para que una pantalla sin datos
 * siempre diga qué hacer a continuación.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actions = [],
  tone = 'green',
  className = '',
}: EmptyStateProps) {
  const palette = TONES[tone];

  return (
    <section
      className={`mx-auto w-full max-w-[800px] rounded-card border border-brand-line bg-white px-6 py-8 text-center shadow-sm ${className}`}
    >
      <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${palette.icon}`}>
        <Icon size={26} aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-xl font-bold text-brand-ink">{title}</h2>
      {description !== undefined && (
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-brand-muted">{description}</p>
      )}
      {actions.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {actions.map((action) => (
            <Link
              key={action.to + action.label}
              to={action.to}
              className={`inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${palette.ring} ${
                action.variant === 'secondary' ? palette.secondary : palette.primary
              }`}
            >
              {action.label}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
