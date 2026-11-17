import { Button } from '../components/ui/Button';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { MetricsPanel } from '../components/metrics/MetricsPanel';
import { MetricsLockedView } from '../components/metrics/MetricsLockedView';
import { useProfessionalMetrics } from '../hooks/useProfessionalMetrics';

/** Panel de métricas: 200 → datos; 403 PLAN_UPGRADE_REQUIRED → vista bloqueada. */
export function ProfessionalMetricsPage() {
  const { metrics, isLoading, error, isLocked, retry } = useProfessionalMetrics();

  return (
    <DashboardLayout variant="professional">
      <PageContainer variant="contained">
      <h1 className="text-3xl font-extrabold text-brand-ink" data-testid="metrics-title">
        Métricas e insights
      </h1>
      <p className="mt-2 text-brand-muted">
        Precios promedio y demanda de tu zona y oficio
      </p>

      <div className="mt-8">
        {isLoading ? (
          <div role="status" aria-label="Cargando métricas" className="h-64 animate-pulse rounded-card bg-brand-ice" />
        ) : isLocked ? (
          <MetricsLockedView />
        ) : error ? (
          <div className="rounded-card border border-brand-danger-line bg-brand-danger-tint p-6 text-center">
            <p role="alert" className="text-sm text-brand-danger-ink" data-testid="metrics-error">
              {error}
            </p>
            <Button className="mt-4" variant="outline" onClick={retry}>
              Reintentar
            </Button>
          </div>
        ) : metrics ? (
          <MetricsPanel metrics={metrics} />
        ) : null}
      </div>
      </PageContainer>
    </DashboardLayout>
  );
}
