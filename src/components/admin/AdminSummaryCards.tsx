import { Users, Briefcase, AlertTriangle, RefreshCw } from 'lucide-react';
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
        className="rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-bold text-red-900">
              Error al cargar las métricas
            </h3>
            <p className="text-sm text-red-700 mt-0.5">{error}</p>
          </div>
        </div>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="border-red-300 text-red-800 hover:bg-red-100"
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
        className="grid grid-cols-1 gap-5 sm:grid-cols-3"
      >
        {[1, 2, 3].map((key) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="h-10 w-10 bg-slate-200 rounded-lg" />
            </div>
            <div className="mt-4 h-8 w-20 bg-slate-200 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const hasPendingReports = summary.pendingReports > 0;

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
      {/* Tarjeta: Total de Clientes */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-600">Clientes</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-900">
          {numberFormatter.format(summary.totalClients)}
        </p>
      </div>

      {/* Tarjeta: Total de Profesionales */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-600">Profesionales</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-900">
          {numberFormatter.format(summary.totalProfessionals)}
        </p>
      </div>

      {/* Tarjeta: Reportes pendientes */}
      <div
        className={`rounded-xl border p-6 shadow-sm transition-shadow hover:shadow-md ${
          hasPendingReports
            ? 'border-amber-300 bg-amber-50/60 ring-1 ring-amber-300'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-sm font-semibold ${
              hasPendingReports ? 'text-amber-900' : 'text-slate-600'
            }`}
          >
            Reportes pendientes
          </span>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ${
              hasPendingReports
                ? 'bg-amber-100 text-amber-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <p
            className={`font-heading text-3xl font-extrabold tracking-tight ${
              hasPendingReports ? 'text-amber-900' : 'text-slate-900'
            }`}
          >
            {numberFormatter.format(summary.pendingReports)}
          </p>
          {hasPendingReports && (
            <span className="inline-flex items-center rounded-full bg-amber-200/80 px-2 py-0.5 text-xs font-semibold text-amber-900">
              Requieren atención
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
