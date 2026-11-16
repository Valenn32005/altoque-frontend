import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  AdminReportsFilter,
  type AdminReportsFilterStatus,
} from '../../components/admin/AdminReportsFilter';
import { AdminReportsTable } from '../../components/admin/AdminReportsTable';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { useAdminReports } from '../../hooks/useAdminReports';

const VALID_STATUS_PARAMS: readonly AdminReportsFilterStatus[] = [
  'TODOS',
  'PENDIENTE',
  'REVISADO',
  'DESESTIMADO',
];

/** Filtro inicial desde `?estado=`; un valor desconocido cae en "Todos". */
function statusFromParam(raw: string | null): AdminReportsFilterStatus {
  const candidate = raw?.toUpperCase();
  return VALID_STATUS_PARAMS.find((value) => value === candidate) ?? 'TODOS';
}

export function AdminReportsPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<AdminReportsFilterStatus>(() =>
    statusFromParam(searchParams.get('estado')),
  );
  const [page, setPage] = useState<number>(0);

  const { reports, totalElements, totalPages, isLoading, error, retry } = useAdminReports(
    status,
    page,
  );

  const tableSectionRef = useRef<HTMLHeadingElement>(null);
  const isFirstRenderRef = useRef<boolean>(true);

  const handleStatusChange = (newStatus: AdminReportsFilterStatus) => {
    setStatus(newStatus);
    setPage(0);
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
      <section aria-label="Moderación de reportes" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1
              ref={tableSectionRef}
              tabIndex={-1}
              className="font-heading text-2xl font-extrabold text-brand-ink outline-none focus:ring-2 focus:ring-brand-muted rounded"
            >
              Reportes de usuarios
            </h1>
            <p className="text-xs text-brand-muted mt-0.5">
              {totalElements} {totalElements === 1 ? 'reporte registrado' : 'reportes registrados'}
            </p>
          </div>

          <AdminReportsFilter
            selectedStatus={status}
            onStatusChange={handleStatusChange}
            disabled={isLoading}
          />
        </div>

        <AdminReportsTable reports={reports} isLoading={isLoading} error={error} onRetry={retry} />

        <AdminPagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          disabled={isLoading}
        />
      </section>
    </AdminLayout>
  );
}
