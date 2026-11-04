import { Link } from 'react-router-dom';
import { ExternalLink, Eye, RefreshCw, AlertTriangle, Inbox } from 'lucide-react';
import type { AdminReportListItem } from '../../types/admin';
import type { ReportStatus } from '../../types/reports';
import {
  ADMIN_USER_ROLE_LABELS,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  formatReportDate,
  getReportedPublicProfileLinks,
} from '../../constants/reports';
import { Button } from '../ui/Button';

export interface AdminReportsTableProps {
  reports: AdminReportListItem[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
}

function getStatusBadgeStyle(status: ReportStatus): string {
  switch (status) {
    case 'PENDIENTE':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'REVISADO':
      return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    case 'DESESTIMADO':
      return 'bg-slate-100 text-slate-800 border-slate-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
}

export function AdminReportsTable({
  reports,
  isLoading,
  error,
  onRetry,
}: AdminReportsTableProps) {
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
              Error al cargar los reportes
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

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Cargando reportes"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="divide-y divide-slate-200 animate-pulse">
          <div className="bg-slate-50 px-6 py-4">
            <div className="h-4 w-48 bg-slate-200 rounded" />
          </div>
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-1/4">
                <div className="h-4 w-8 bg-slate-200 rounded" />
                <div className="h-4 w-28 bg-slate-200 rounded" />
              </div>
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="h-6 w-20 bg-slate-200 rounded-full" />
              <div className="h-4 w-16 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div
        role="region"
        aria-label="Sin reportes"
        className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-heading text-base font-bold text-slate-900">
          No hay reportes para este filtro.
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          No se encontraron reportes que coincidan con el estado seleccionado.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th scope="col" className="px-6 py-3.5">
                ID
              </th>
              <th scope="col" className="px-6 py-3.5">
                Fecha
              </th>
              <th scope="col" className="px-6 py-3.5">
                Reportado
              </th>
              <th scope="col" className="px-6 py-3.5">
                Reportante
              </th>
              <th scope="col" className="px-6 py-3.5">
                Motivos
              </th>
              <th scope="col" className="px-6 py-3.5">
                Estado
              </th>
              <th scope="col" className="px-6 py-3.5 text-right">
                Acción
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {reports.map((report) => {
              const profileLinks = getReportedPublicProfileLinks(report.reportedUser);
              const primaryLink = profileLinks[0];
              const reportedRoleLabel = report.reportedUser.role
                ? ADMIN_USER_ROLE_LABELS[report.reportedUser.role]
                : undefined;

              return (
                <tr
                  key={report.id}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  {/* ID */}
                  <td className="whitespace-nowrap px-6 py-4 font-mono font-medium text-slate-600">
                    #{report.id}
                  </td>

                  {/* Fecha */}
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                    {formatReportDate(report.createdAt)}
                  </td>

                  {/* Reportado */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        {primaryLink ? (
                          <a
                            href={primaryLink.path}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`${primaryLink.label} (abre en nueva pestaña)`}
                            className="inline-flex items-center gap-1.5 font-semibold text-slate-900 hover:text-slate-700 hover:underline transition-colors"
                          >
                            <span>{report.reportedUser.fullName}</span>
                            <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span className="sr-only">({primaryLink.label})</span>
                          </a>
                        ) : (
                          <span className="font-semibold text-slate-900">
                            {report.reportedUser.fullName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {reportedRoleLabel && (
                          <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">
                            {reportedRoleLabel}
                          </span>
                        )}
                        <span className="text-xs text-slate-500 truncate max-w-[180px]">
                          {report.reportedUser.email}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Reportante */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900">
                        {report.reporter.fullName}
                      </span>
                      <span className="text-xs text-slate-500 truncate max-w-[180px]">
                        {report.reporter.email}
                      </span>
                    </div>
                  </td>

                  {/* Motivos */}
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5 max-w-xs">
                      {report.reasons.map((reason) => (
                        <span
                          key={reason}
                          className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
                        >
                          {REPORT_REASON_LABELS[reason] || reason}
                        </span>
                      ))}
                    </div>
                  </td>

                  {/* Estado */}
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                        report.status,
                      )}`}
                    >
                      {REPORT_STATUS_LABELS[report.status] || report.status}
                    </span>
                  </td>

                  {/* Acción */}
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <Link
                      to={`/admin/reportes/${report.id}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ver detalle</span>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
