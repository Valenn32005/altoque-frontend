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
import { ProBadge } from '../plans/ProBadge';

export interface AdminReportsTableProps {
  reports: AdminReportListItem[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
}

function getStatusBadgeStyle(status: ReportStatus): string {
  switch (status) {
    case 'PENDIENTE':
      return 'bg-brand-warning-tint text-brand-warning-ink border-brand-warning-line';
    case 'REVISADO':
      return 'bg-brand-green-tint text-brand-green-dark border-brand-green/30';
    case 'DESESTIMADO':
      return 'bg-brand-ice text-brand-ink border-brand-line';
    default:
      return 'bg-brand-ice text-brand-ink border-brand-line';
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
        className="rounded-card border border-brand-red/30 bg-brand-red-tint p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-red-tint text-brand-red">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-bold text-brand-red">
              Error al cargar los reportes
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

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Cargando reportes"
        className="overflow-hidden rounded-card border border-brand-line bg-white shadow-sm"
      >
        <div className="divide-y divide-brand-line animate-pulse">
          <div className="bg-brand-ice px-6 py-4">
            <div className="h-4 w-48 bg-brand-line rounded" />
          </div>
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-1/4">
                <div className="h-4 w-8 bg-brand-line rounded" />
                <div className="h-4 w-28 bg-brand-line rounded" />
              </div>
              <div className="h-4 w-24 bg-brand-line rounded" />
              <div className="h-4 w-24 bg-brand-line rounded" />
              <div className="h-6 w-20 bg-brand-line rounded-full" />
              <div className="h-4 w-16 bg-brand-line rounded" />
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
        className="rounded-card border border-brand-line bg-white p-12 text-center shadow-sm"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-ice text-brand-muted">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-heading text-base font-bold text-brand-ink">
          No hay reportes para este filtro.
        </h3>
        <p className="mt-1 text-sm text-brand-muted">
          No se encontraron reportes que coincidan con el estado seleccionado.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-card border border-brand-line bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-brand-line text-left text-sm">
          <thead className="bg-brand-ice text-xs font-semibold uppercase tracking-wider text-brand-muted">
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
          <tbody className="divide-y divide-brand-line bg-white">
            {reports.map((report) => {
              const profileLinks = getReportedPublicProfileLinks(report.reportedUser);
              const primaryLink = profileLinks[0];
              const reportedRoleLabel = report.reportedUser.role
                ? ADMIN_USER_ROLE_LABELS[report.reportedUser.role]
                : undefined;

              return (
                <tr
                  key={report.id}
                  className="hover:bg-brand-ice/80 transition-colors"
                >
                  {/* ID */}
                  <td className="whitespace-nowrap px-6 py-4 font-mono font-medium text-brand-muted">
                    #{report.id}
                  </td>

                  {/* Fecha */}
                  <td className="whitespace-nowrap px-6 py-4 text-brand-muted">
                    {formatReportDate(report.createdAt)}
                  </td>

                  {/* Reportado */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <Link to={`/admin/reportes/usuario/${report.reportedUser.id}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-ink hover:text-brand-ink hover:underline transition-colors" title="Ver reportes vigentes de esta persona">
                            <span>{report.reportedUser.fullName}</span>
                        </Link>
                        <ProBadge badge={report.reportedUser.planBadge} />
                        {primaryLink && (
                          <a
                            href={primaryLink.path}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`${primaryLink.label} (abre en nueva pestaña)`}
                            className="inline-flex items-center"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {reportedRoleLabel && (
                          <span className="inline-flex items-center rounded bg-brand-ice px-1.5 py-0.5 text-xs font-medium text-brand-muted">
                            {reportedRoleLabel}
                          </span>
                        )}
                        <span className="text-xs text-brand-muted truncate max-w-[180px]">
                          {report.reportedUser.email}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Reportante */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="flex items-center gap-1.5 font-semibold text-brand-ink">
                        {report.reporter.fullName}
                        <ProBadge badge={report.reporter.planBadge} />
                      </span>
                      <span className="text-xs text-brand-muted truncate max-w-[180px]">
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
                          className="inline-flex items-center rounded-lg border border-brand-line bg-brand-ice px-2 py-0.5 text-xs font-medium text-brand-ink"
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3 py-1.5 text-xs font-semibold text-brand-ink shadow-sm hover:bg-brand-ice hover:text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-ink transition-colors"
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
