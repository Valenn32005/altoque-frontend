import { formatCurrency } from '../../utils/paymentFormat';
import type { ProfessionalMetricsResponse } from '../../types/subscription';

export interface MetricsPanelProps {
  readonly metrics: ProfessionalMetricsResponse;
}

const TREND_LABEL: Record<string, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
};

/** Panel de insights de mercado del Plan Max. */
export function MetricsPanel({ metrics }: MetricsPanelProps) {
  const cards = [
    { label: 'Precio promedio', value: formatCurrency(metrics.averageQuotationPrice) },
    { label: 'Mediana', value: metrics.medianPrice === null ? 'Sin datos' : formatCurrency(metrics.medianPrice) },
    {
      label: 'Rango de precios',
      value:
        metrics.minPrice === null || metrics.maxPrice === null
          ? 'Sin datos'
          : `${formatCurrency(metrics.minPrice)} – ${formatCurrency(metrics.maxPrice)}`,
    },
    { label: 'Solicitudes completadas', value: String(metrics.totalCompletedRequestsInZone) },
    {
      label: 'Tiempo medio de adjudicación',
      value: metrics.averageAwardTimeHours === null ? 'Sin datos' : `${metrics.averageAwardTimeHours} h`,
    },
    {
      label: 'Tendencia de demanda',
      value: metrics.demandTrend === null ? 'Sin datos' : TREND_LABEL[metrics.demandTrend],
    },
  ];

  return (
    <section data-testid="metrics-panel">
      <p className="text-sm text-brand-muted">
        {metrics.zoneName ?? 'Sin zona'} · {metrics.tradeName ?? 'Sin oficio'}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <article key={card.label} className="rounded-card border border-brand-line bg-white p-5">
            <h2 className="text-sm text-brand-muted">{card.label}</h2>
            <p className="mt-2 text-lg font-bold text-brand-ink">{card.value}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
