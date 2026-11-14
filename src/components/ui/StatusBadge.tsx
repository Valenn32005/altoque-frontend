export interface StatusBadgeProps {
  status: 'UP' | 'DOWN' | 'PENDING';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig: Record<StatusBadgeProps['status'], { bg: string; text: string; dot: string }> = {
  UP: { bg: 'bg-brand-green-tint', text: 'text-brand-green-dark', dot: 'bg-brand-green' },
  DOWN: { bg: 'bg-brand-danger-tint', text: 'text-brand-danger-ink', dot: 'bg-brand-danger' },
  PENDING: { bg: 'bg-brand-warning-tint', text: 'text-brand-warning-ink', dot: 'bg-brand-warning' },
};

const defaultLabels: Record<StatusBadgeProps['status'], string> = {
  UP: 'Operativo',
  DOWN: 'Caído',
  PENDING: 'Verificando...',
};

const sizeClasses: Record<NonNullable<StatusBadgeProps['size']>, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
};

export function StatusBadge({ status, label, size = 'md' }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${config.bg} ${config.text} ${sizeClasses[size]}`}
    >
      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      {label ?? defaultLabels[status]}
    </span>
  );
}
