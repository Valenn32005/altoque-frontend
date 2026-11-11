import type { ReactNode } from 'react';
import { StatusBadge } from './StatusBadge';

export interface HealthStatusCardProps {
  title: string;
  status: 'UP' | 'DOWN';
  description?: string;
  details?: Record<string, unknown>;
  iconName?: 'server' | 'database' | 'globe';
}

const iconPaths: Record<NonNullable<HealthStatusCardProps['iconName']>, ReactNode> = {
  server: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
    />
  ),
  database: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
    />
  ),
  globe: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
    />
  ),
};

export function HealthStatusCard({
  title,
  status,
  description,
  details,
  iconName = 'server',
}: HealthStatusCardProps) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {iconPaths[iconName]}
            </svg>
          </span>
          <h3 className="text-sm font-semibold text-brand-ink">{title}</h3>
        </div>
        <StatusBadge status={status} size="sm" />
      </div>
      {description && <p className="mt-3 text-sm text-brand-muted">{description}</p>}
      {details && Object.keys(details).length > 0 && (
        <dl className="mt-3 space-y-1 border-t border-brand-line pt-3">
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="flex justify-between text-xs">
              <dt className="text-brand-muted">{key}</dt>
              <dd className="font-mono text-brand-ink">{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
