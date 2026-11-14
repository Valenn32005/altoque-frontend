import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XOctagon, type LucideIcon } from 'lucide-react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  /** Variante visual del banner. */
  variant?: AlertVariant;
  /** Título opcional resaltado. */
  title?: string;
  /** Contenido del banner. */
  children: React.ReactNode;
  /** Acción opcional (ej. botón "Reenviar correo de activación"). */
  action?: React.ReactNode;
  className?: string;
}

const variantConfig: Record<AlertVariant, { container: string; title: string; icon: LucideIcon }> = {
  info: {
    container: 'border-brand-blue/30 bg-brand-blue-tint text-brand-blue-dark',
    title: 'text-brand-blue-dark',
    icon: Info,
  },
  success: {
    container: 'border-brand-green/30 bg-brand-green-tint text-brand-green-dark',
    title: 'text-brand-green-dark',
    icon: CheckCircle2,
  },
  warning: {
    container: 'border-brand-warning-line bg-brand-warning-tint text-brand-warning-ink',
    title: 'text-brand-warning-ink',
    icon: AlertTriangle,
  },
  error: {
    container: 'border-brand-danger-line bg-brand-danger-tint text-brand-danger-ink',
    title: 'text-brand-danger-ink',
    icon: XOctagon,
  },
};

export function Alert({
  variant = 'info',
  title,
  children,
  action,
  className = '',
}: AlertProps) {
  const config = variantConfig[variant];

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${config.container} ${className}`}
    >
      <config.icon aria-hidden="true" className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <div className="flex-1">
        {title && <p className={`font-semibold ${config.title}`}>{title}</p>}
        <div className={title ? 'mt-0.5' : undefined}>{children}</div>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
