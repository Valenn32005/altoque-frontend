import { useEffect, useRef, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminSummaryCards } from '../../components/admin/AdminSummaryCards';
import {
  AdminReportsFilter,
  type AdminReportsFilterStatus,
} from '../../components/admin/AdminReportsFilter';
import { AdminReportsTable } from '../../components/admin/AdminReportsTable';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { useAdminReports } from '../../hooks/useAdminReports';

export function AdminDashboardPage() {
  const [status, setStatus] = useState<AdminReportsFilterStatus>('TODOS');
  const [page, setPage] = useState<number>(0);

  const {
    reports,
    totalElements,
    totalPages,
    isLoading,
    error,
    retry,
  } = useAdminReports(status, page);

  const tableSectionRef = useRef<HTMLHeadingElement>(null);
  const isFirstRenderRef = useRef<boolean>(true);

  const handleStatusChange = (newStatus: AdminReportsFilterStatus) => {
    setStatus(newStatus);
    setPage(0);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  // Tras cambiar de filtro o página, desplaza y lleva el foco al inicio del listado
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    tableSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    tableSectionRef.current?.focus?.();
  }, [status, page]);

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Encabezado del panel */}
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-ink tracking-tight">
            Panel de administración
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Supervisá la actividad global de la plataforma y gestioná los reportes de moderación.
          </p>
        </div>

        {/* Tarjetas de métricas operativas */}
        <section aria-label="Métricas del sistema">
          <AdminSummaryCards />
        </section>

        {/* Sección de reportes: filtro, tabla y paginación */}
        <section aria-label="Moderación de reportes" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2
                ref={tableSectionRef}
                tabIndex={-1}
                className="font-heading text-lg font-bold text-brand-ink outline-none focus:ring-2 focus:ring-brand-muted rounded"
              >
                Reportes de usuarios
              </h2>
              <p className="text-xs text-brand-muted mt-0.5">
                {totalElements}{' '}
                {totalElements === 1 ? 'reporte registrado' : 'reportes registrados'}
              </p>
            </div>

            <AdminReportsFilter
              selectedStatus={status}
              onStatusChange={handleStatusChange}
              disabled={isLoading}
            />
          </div>

          <AdminReportsTable
            reports={reports}
            isLoading={isLoading}
            error={error}
            onRetry={retry}
          />

          <AdminPagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            disabled={isLoading}
          />
        </section>
      </div>
    </AdminLayout>
  );
}
