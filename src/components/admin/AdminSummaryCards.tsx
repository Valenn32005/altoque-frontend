import {
  Users,
  Briefcase,
  AlertTriangle,
  RefreshCw,
  FileText,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import { useAdminSummary } from '../../hooks/useAdminSummary';
import type { AdminDashboardSummary } from '../../types/admin';
import { Button } from '../ui/Button';

export interface AdminSummaryCardsProps {
  summary?: AdminDashboardSummary | null;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const numberFormatter = new Intl.NumberFormat('es-AR');
const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
});

export function AdminSummaryCards(props: AdminSummaryCardsProps) {
  const hookResult = useAdminSummary();

  const summary = props.summary !== undefined ? props.summary : hookResult.summary;
  const isLoading = props.isLoading !== undefined ? props.isLoading : hookResult.isLoading;
  const error = props.error !== undefined ? props.error : hookResult.error;
  const onRetry = props.onRetry !== undefined ? props.onRetry : hookResult.retry;

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-card border border-brand-red/30 bg-brand-red-tint p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-red-tint text-brand-red">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-bold text-brand-red">
              Error al cargar las métricas
            </h3>
            <p className="text-sm text-brand-red mt-0.5">{error}</p>
          </div>
        </div>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="border-brand-red/30 text-brand-red hover:bg-brand-red-tint"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Reintentar
          </Button>
        )}
      </div>
    );
  }

  if (isLoading || !summary) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Cargando métricas del panel"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {[1, 2, 3, 4, 5, 6].map((key) => (
          <div
            key={key}
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 bg-brand-line rounded" />
              <div className="h-10 w-10 bg-brand-line rounded-lg" />
            </div>
            <div className="mt-4 h-8 w-20 bg-brand-line rounded" />
          </div>
        ))}
      </div>
    );
  }

  const hasPendingReports = summary.pendingReports > 0;

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {/* Tarjeta: Total de Clientes */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Clientes</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.totalClients)}
        </p>
      </div>

      {/* Tarjeta: Total de Profesionales */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Profesionales</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.totalProfessionals)}
        </p>
      </div>

      {/* Tarjeta: Solicitudes publicadas */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Solicitudes publicadas</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.publishedRequests ?? 0)}
        </p>
      </div>

      {/* Tarjeta: Trabajos completados */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Trabajos completados</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.completedJobs ?? 0)}
        </p>
      </div>

      {/* Tarjeta: Volumen financiero */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Volumen transaccionado</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {currencyFormatter.format(summary.transactedVolume ?? 0)}
        </p>
      </div>

      {/* Tarjeta: Reportes pendientes */}
      <div
        className={`rounded-card border p-6 shadow-sm transition-shadow hover:shadow-md ${
          hasPendingReports
            ? 'border-brand-warning-line bg-brand-warning-tint/60 ring-1 ring-brand-warning-line'
            : 'border-brand-line bg-white'
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-sm font-semibold ${
              hasPendingReports ? 'text-brand-warning-ink' : 'text-brand-muted'
            }`}
          >
            Reportes pendientes
          </span>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ${
              hasPendingReports
                ? 'bg-brand-warning-tint text-brand-warning-ink'
                : 'bg-brand-ice text-brand-ink'
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <p
            className={`font-heading text-3xl font-extrabold tracking-tight ${
              hasPendingReports ? 'text-brand-warning-ink' : 'text-brand-ink'
            }`}
          >
            {numberFormatter.format(summary.pendingReports)}
          </p>
          {hasPendingReports && (
            <span className="inline-flex items-center rounded-full bg-brand-warning-line/80 px-2 py-0.5 text-xs font-semibold text-brand-warning-ink">
              Requieren atención
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
