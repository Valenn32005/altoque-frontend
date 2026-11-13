import { useEffect, useState } from 'react';
import { ADMIN_REPORTS_PATH } from '../../constants/routes';
import { Link, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { adminService } from '../../services/adminService';
import type { AdminReportedUserReport } from '../../types/admin';
import { REPORT_REASON_LABELS, REPORT_STATUS_LABELS, formatReportDate } from '../../constants/reports';

export function AdminUserReportsPage() {
  const { userId } = useParams();
  const [reports, setReports] = useState<AdminReportedUserReport[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    adminService.getActiveUserReports(Number(userId)).then((items) => { if (active) setReports(items); })
      .catch(() => { if (active) setError('No se pudieron cargar los reportes vigentes.'); });
    return () => { active = false; };
  }, [userId]);
  return <AdminLayout><main className="space-y-5">
    <Link to={ADMIN_REPORTS_PATH} className="text-sm font-semibold text-brand-green">← Volver a reportes</Link>
    <h1 className="font-heading text-2xl font-bold text-brand-ink">Reportes vigentes de {reports[0]?.reportedUser.fullName ?? 'la persona'}</h1>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!error && reports.length === 0 && <p>No hay reportes vigentes para esta persona.</p>}
    <ul className="space-y-3">{reports.map((report) => <li key={report.id} className="rounded-xl border border-brand-line bg-white p-4">
      <p className="font-semibold">{report.reasons.map((reason) => REPORT_REASON_LABELS[reason] ?? reason).join(', ') || 'Sin motivo especificado'}</p>
      <p className="mt-1 text-sm text-brand-muted">Reportó: {report.reporter.fullName} · {formatReportDate(report.createdAt)}</p>
      <p className="mt-1 text-sm">Estado: {REPORT_STATUS_LABELS[report.status] ?? report.status}</p>
      <Link className="mt-2 inline-block text-sm font-semibold text-brand-green" to={`/admin/reportes/${report.id}`}>Ver reporte</Link>
    </li>)}</ul>
  </main></AdminLayout>;
}
