/**
 * Piezas de la "zona resumen" del dashboard: cada métrica o aviso resume una zona de la app
 * y enlaza a ella. Los iconos son los mismos que los de la barra lateral.
 */
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

type IconComponent = ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;
type Tone = 'brand' | 'urgent';

export interface OverviewMetric {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly to: string;
  readonly icon: IconComponent;
  readonly isLoading?: boolean;
  readonly tone?: Tone;
}

export interface OverviewAttentionItem {
  readonly key: string;
  /** Texto completo del aviso (ya con el número). */
  readonly text: string;
  readonly to: string;
  readonly icon: IconComponent;
  readonly tone?: Tone;
}

export type OverviewAccent = 'green' | 'blue';

const ACCENT_CLASSES: Record<OverviewAccent, string> = {
  green: 'bg-brand-green-tint text-brand-green',
  blue: 'bg-brand-blue-tint text-brand-blue',
};
const URGENT_CLASSES = 'bg-brand-red-tint text-brand-red';

function iconClasses(tone: Tone | undefined, accent: OverviewAccent): string {
  return tone === 'urgent' ? URGENT_CLASSES : ACCENT_CLASSES[accent];
}

export function DashboardMetricsRow({
  metrics,
  accent,
}: {
  readonly metrics: readonly OverviewMetric[];
  readonly accent: OverviewAccent;
}) {
  return (
    <section aria-labelledby="dashboard-metrics-title">
      <h2 id="dashboard-metrics-title" className="mb-3 font-heading text-lg font-bold text-brand-ink">
        Tu resumen
      </h2>
      <ul
        className={`grid grid-cols-2 gap-4 ${metrics.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}
      >
        {metrics.map(({ key, label, value, to, icon: Icon, isLoading, tone }) => (
          <li key={key}>
            <Link
              to={to}
              data-testid={`dashboard-metric-${key}`}
              className="flex h-full items-center gap-3 rounded-card border border-brand-line bg-white p-4 shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <span
                className={`flex h-10 w-10 flex-none items-center justify-center rounded-card ${iconClasses(tone, accent)}`}
              >
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-2xl font-bold tabular-nums text-brand-ink">
                  {isLoading ? (
                    <span
                      role="status"
                      aria-label="Cargando"
                      className="inline-block h-6 w-12 animate-pulse rounded bg-brand-line align-middle"
                    />
                  ) : (
                    value
                  )}
                </span>
                <span className="block text-xs text-brand-muted">{label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardAttentionList({
  items,
  isLoading,
  accent,
}: {
  readonly items: readonly OverviewAttentionItem[];
  readonly isLoading: boolean;
  readonly accent: OverviewAccent;
}) {
  return (
    <section
      aria-labelledby="dashboard-attention-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <h2 id="dashboard-attention-title" className="mb-4 text-lg font-bold text-brand-ink">
        Requiere tu atención
      </h2>

      {isLoading && items.length === 0 && (
        <div role="status" aria-label="Cargando avisos" className="space-y-3 py-1">
          <div className="h-10 w-full animate-pulse rounded bg-brand-ice" />
          <div className="h-10 w-full animate-pulse rounded bg-brand-ice" />
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <p
          data-testid="dashboard-attention-empty"
          className="flex items-center justify-center gap-2 py-2 text-sm text-brand-muted"
        >
          <CheckCircle2 size={18} className="text-brand-green" aria-hidden="true" />
          Estás al día, no tenés nada pendiente.
        </p>
      )}

      {items.length > 0 && (
        <ul className="divide-y divide-brand-line">
          {items.map(({ key, text, to, icon: Icon, tone }) => (
            <li key={key}>
              <Link
                to={to}
                data-testid={`dashboard-attention-${key}`}
                className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <span
                  className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg ${iconClasses(tone, accent)}`}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-brand-ink">{text}</span>
                <span className="text-xs font-bold text-brand-muted" aria-hidden="true">
                  Ver →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
