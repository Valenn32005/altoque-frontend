export interface StatusBadgeProps {
  status: 'UP' | 'DOWN' | 'PENDING';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig: Record<StatusBadgeProps['status'], { bg: string; text: string; dot: string }> = {
  UP: { bg: 'bg-green-100', text: 'text-green-800', dot: 'bg-green-500' },
  DOWN: { bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-red-500' },
  PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-500' },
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
