import React from 'react';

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

const variantConfig: Record<AlertVariant, { container: string; title: string; icon: string }> = {
  info: {
    container: 'border-blue-200 bg-blue-50 text-blue-800',
    title: 'text-blue-900',
    icon: 'ℹ️',
  },
  success: {
    container: 'border-green-200 bg-green-50 text-green-800',
    title: 'text-green-900',
    icon: '✅',
  },
  warning: {
    container: 'border-yellow-200 bg-yellow-50 text-yellow-800',
    title: 'text-yellow-900',
    icon: '⚠️',
  },
  error: {
    container: 'border-red-200 bg-red-50 text-red-800',
    title: 'text-red-900',
    icon: '⛔',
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
      <span aria-hidden="true" className="text-base leading-5">
        {config.icon}
      </span>
      <div className="flex-1">
        {title && <p className={`font-semibold ${config.title}`}>{title}</p>}
        <div className={title ? 'mt-0.5' : undefined}>{children}</div>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
