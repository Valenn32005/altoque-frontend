import { useState } from 'react';
import { ADMIN_REPORTS_PATH } from '../../constants/routes';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Gavel,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminEvidenceGallery } from '../../components/admin/AdminEvidenceGallery';
import { AdminStatusActionButtons } from '../../components/admin/AdminStatusActionButtons';
import { ActiveSanctionCard } from '../../components/admin/ActiveSanctionCard';
import { ApplySanctionModal } from '../../components/admin/ApplySanctionModal';
import { useAdminReportDetail } from '../../hooks/useAdminReportDetail';
import {
  ADMIN_USER_ROLE_LABELS,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  formatReportDate,
  getReportedPublicProfileLinks,
} from '../../constants/reports';
import type { ReportStatus } from '../../types/reports';
import { Button } from '../../components/ui/Button';

function getStatusBadgeClass(status: ReportStatus): string {
  switch (status) {
    case 'PENDIENTE':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    case 'REVISADO':
      return 'bg-brand-green-tint text-brand-green-dark border-brand-green/30';
    case 'DESESTIMADO':
      return 'bg-brand-ice text-brand-ink border-brand-line';
    default:
      return 'bg-brand-ice text-brand-ink border-brand-line';
  }
}

export function AdminReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const reportId = parseInt(id || '0', 10);

  const { report, isLoading, error, refetch, updateStatus } =
    useAdminReportDetail(reportId);

  const [isSanctionModalOpen, setIsSanctionModalOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const showSuccess = (message: string) => {
    setSuccessBanner(message);
    void refetch();
    setTimeout(() => {
      setSuccessBanner(null);
    }, 6000);
  };

  const handleStatusChange = async (newStatus: 'REVISADO' | 'DESESTIMADO') => {
    await updateStatus(newStatus);
    showSuccess(
      newStatus === 'REVISADO'
        ? 'El reporte fue marcado como revisado exitosamente.'
        : 'El reporte fue desestimado.',
    );
  };

  const handleSanctionApplied = () => {
    showSuccess('La sanción fue aplicada exitosamente al usuario.');
  };

  const handleSanctionRevoked = () => {
    showSuccess('La sanción activa fue levantada exitosamente.');
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6 animate-pulse" role="status" aria-busy="true">
          <div className="h-4 w-32 bg-brand-line rounded" />
          <div className="h-10 w-64 bg-brand-line rounded" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-48 bg-brand-line rounded-2xl" />
            <div className="h-48 bg-brand-line rounded-2xl" />
          </div>
          <div className="h-64 bg-brand-line rounded-2xl" />
        </div>
      </AdminLayout>
    );
  }

  if (error || !report) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Link
            to={ADMIN_REPORTS_PATH}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-muted hover:text-brand-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>← Volver al listado</span>
          </Link>

          <div
            role="alert"
            className="rounded-2xl border border-brand-red/30 bg-brand-red-tint p-8 text-center shadow-sm max-w-xl mx-auto"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-red-tint text-brand-red">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-bold text-brand-red">
              {error || 'Reporte no encontrado'}
            </h2>
            <p className="mt-1 text-sm text-brand-red">
              No fue posible cargar los datos del reporte solicitado.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
                className="border-brand-red/30 text-brand-red hover:bg-brand-red-tint"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Reintentar
              </Button>
              <Link
                to={ADMIN_REPORTS_PATH}
                className="inline-flex items-center justify-center rounded-md border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink shadow-sm hover:bg-brand-ice transition-colors"
              >
                Volver al panel
              </Link>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const publicProfileLinks = getReportedPublicProfileLinks(report.reportedUser);
  const reportedRoleLabel = report.reportedUser.role
    ? ADMIN_USER_ROLE_LABELS[report.reportedUser.role]
    : null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Navegación y encabezado */}
        <div>
          <Link
            to={ADMIN_REPORTS_PATH}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-muted hover:text-brand-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>← Volver al listado</span>
          </Link>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-ink tracking-tight">
                  Reporte #{report.id}
                </h1>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                    report.status,
                  )}`}
                >
                  {REPORT_STATUS_LABELS[report.status] || report.status}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-brand-muted">
                Creado el {formatReportDate(report.createdAt)}
              </p>
            </div>

            {/* Acciones de estado */}
            <AdminStatusActionButtons
              status={report.status}
              onChangeStatus={handleStatusChange}
              onReload={refetch}
            />
          </div>
        </div>

        {/* Banner de feedback de éxito */}
        {successBanner && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-brand-green/30 bg-brand-green-tint p-4 text-xs sm:text-sm font-semibold text-brand-green-dark shadow-sm animate-fadeIn"
          >
            <CheckCircle2 className="h-5 w-5 text-brand-green flex-shrink-0" aria-hidden="true" />
            <span>{successBanner}</span>
          </div>
        )}

        {/* Tarjeta de sanción activa */}
        <ActiveSanctionCard
          sanction={report.activeSanction}
          onRevokeSuccess={handleSanctionRevoked}
          userName={report.reportedUser.fullName}
        />

        {/* Partes involucradas (Reportante y Reportado) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Tarjeta: Usuario reportado */}
          <div className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-brand-line pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                Usuario reportado
              </span>
              {reportedRoleLabel && (
                <span className="inline-flex items-center rounded-md bg-brand-ice px-2 py-0.5 text-xs font-semibold text-brand-ink">
                  {reportedRoleLabel}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h2 className="font-heading text-lg font-bold text-brand-ink">
                {report.reportedUser.fullName}
              </h2>
              <p className="text-xs text-brand-muted">{report.reportedUser.email}</p>
              <p className="text-xs text-brand-muted">ID de cuenta: #{report.reportedUser.id}</p>
            </div>

            {/* Enlaces a perfiles públicos */}
            {publicProfileLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-brand-line">
                {publicProfileLinks.map((link) => (
                  <a
                    key={link.path}
                    href={link.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-brand-ice px-3 py-1.5 text-xs font-semibold text-brand-ink hover:bg-brand-ice hover:text-brand-ink transition-colors"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="h-3 w-3 text-brand-muted" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}

            {/* Botón de sanción disciplinaria */}
            <div className="pt-3 border-t border-brand-line">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsSanctionModalOpen(true)}
                className="w-full text-xs font-semibold border-brand-line text-brand-ink hover:bg-amber-50 hover:text-amber-900 hover:border-amber-300"
              >
                <Gavel className="mr-1.5 h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                {report.activeSanction ? 'Aplicar otra sanción' : 'Aplicar sanción'}
              </Button>
            </div>
          </div>

          {/* Tarjeta: Reportante */}
          <div className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-brand-line pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                Denunciante (Reportante)
              </span>
              <span className="text-xs text-brand-muted">Cuenta verificada</span>
            </div>

            <div className="space-y-1">
              <h2 className="font-heading text-lg font-bold text-brand-ink">
                {report.reporter.fullName}
              </h2>
              <p className="text-xs text-brand-muted">{report.reporter.email}</p>
              <p className="text-xs text-brand-muted">ID de cuenta: #{report.reporter.id}</p>
            </div>
          </div>
        </div>

        {/* Motivos y descripción de la denuncia */}
        <div className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2">
              Motivos alegados
            </h3>
            <div className="flex flex-wrap gap-2">
              {report.reasons.map((reason) => (
                <span
                  key={reason}
                  className="inline-flex items-center rounded-lg border border-brand-line bg-brand-ice px-3 py-1 text-xs font-semibold text-brand-ink"
                >
                  {REPORT_REASON_LABELS[reason] || reason}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-2">
              Descripción del reporte
            </h3>
            <div className="rounded-xl border border-brand-line bg-brand-ice p-4 text-xs sm:text-sm text-brand-ink leading-relaxed whitespace-pre-wrap">
              {report.description && report.description.trim()
                ? report.description
                : 'Sin descripción adicional provista por el denunciante.'}
            </div>
          </div>
        </div>

        {/* Galería de evidencias autenticadas */}
        <section aria-label="Galería de evidencias del reporte">
          <AdminEvidenceGallery reportId={report.id} evidences={report.evidences} />
        </section>

        {/* Modal para aplicar sanción */}
        <ApplySanctionModal
          isOpen={isSanctionModalOpen}
          onClose={() => setIsSanctionModalOpen(false)}
          userId={report.reportedUser.id}
          userName={report.reportedUser.fullName}
          originReportId={report.id}
          onSuccess={handleSanctionApplied}
        />
      </div>
    </AdminLayout>
  );
}
