import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ImageIcon } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { FilterChip } from '../../components/ui/FilterChip';
import { Button } from '../../components/ui/Button';
import { adminService } from '../../services/adminService';
import type { BugReport, BugReportStatus } from '../../types/admin';

const PAGE_SIZE = 10;

export const BUG_STATUS_LABELS: Record<BugReportStatus, string> = {
  PENDIENTE: 'Pendiente',
  EN_REVISION: 'En revisión',
  RESUELTO: 'Resuelto',
};

const STATUSES = Object.keys(BUG_STATUS_LABELS) as BugReportStatus[];
type Filter = 'TODOS' | BugReportStatus;

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });

/** Filtro inicial desde `?estado=`; un valor desconocido cae en "Todos". */
function filterFromParam(raw: string | null): Filter {
  const candidate = raw?.toUpperCase();
  return STATUSES.find((status) => status === candidate) ?? 'TODOS';
}

export function AdminBugReportsPage() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>(() => filterFromParam(searchParams.get('estado')));
  const [page, setPage] = useState(0);
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getBugReports({
        status: filter === 'TODOS' ? undefined : filter,
        page,
        size: PAGE_SIZE,
      });
      setBugs(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los problemas.');
    } finally {
      setIsLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStatusChange = async (bug: BugReport, status: BugReportStatus) => {
    if (status === bug.status) return;
    try {
      const updated = await adminService.updateBugReportStatus(bug.id, status);
      setBugs((current) => current.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    }
  };

  const handleOpenScreenshot = async (bug: BugReport) => {
    try {
      const blob = await adminService.getBugScreenshotBlob(bug.id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir la captura.');
    }
  };

  return (
    <AdminLayout>
      <section aria-label="Problemas reportados" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-brand-ink">Problemas reportados</h1>
            <p className="text-xs text-brand-muted mt-0.5">
              {totalElements} {totalElements === 1 ? 'reporte' : 'reportes'}
            </p>
          </div>
          <nav aria-label="Filtro de problemas por estado" className="flex flex-wrap gap-1.5">
            {(['TODOS', ...STATUSES] as Filter[]).map((option) => (
              <FilterChip
                key={option}
                tone="neutral"
                active={filter === option}
                disabled={isLoading}
                onClick={() => {
                  setFilter(option);
                  setPage(0);
                }}
              >
                {option === 'TODOS' ? 'Todos' : BUG_STATUS_LABELS[option]}
              </FilterChip>
            ))}
          </nav>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm text-brand-red"
          >
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              Reintentar
            </Button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-10 text-center text-sm text-brand-muted">
            Cargando problemas…
          </p>
        ) : bugs.length === 0 && !error ? (
          <p className="rounded-card border border-brand-line bg-white p-10 text-center text-sm text-brand-muted">
            No hay problemas reportados.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-card border border-brand-line bg-white shadow-sm">
            <table className="min-w-full divide-y divide-brand-line text-sm">
              <thead className="bg-brand-ice text-left text-xs font-semibold uppercase text-brand-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Fecha</th>
                  <th scope="col" className="px-4 py-3">Usuario</th>
                  <th scope="col" className="px-4 py-3">Descripción</th>
                  <th scope="col" className="px-4 py-3">Captura</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line">
                {bugs.map((bug) => (
                  <tr key={bug.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3">
                      {dateFormatter.format(new Date(bug.createdAt))}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-brand-ink">{bug.reporterName}</div>
                      <div className="text-xs text-brand-muted">{bug.reporterEmail}</div>
                    </td>
                    <td className="max-w-md whitespace-pre-wrap break-words px-4 py-3">
                      {bug.description}
                    </td>
                    <td className="px-4 py-3">
                      {bug.hasScreenshot ? (
                        <button
                          type="button"
                          onClick={() => void handleOpenScreenshot(bug)}
                          className="inline-flex items-center gap-1 font-medium text-brand-blue hover:underline"
                        >
                          <ImageIcon className="h-4 w-4" aria-hidden="true" />
                          Ver captura
                        </button>
                      ) : (
                        <span className="text-brand-muted">Sin captura</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Estado del bug ${bug.id}`}
                        value={bug.status}
                        onChange={(e) => void handleStatusChange(bug, e.target.value as BugReportStatus)}
                        className="rounded-lg border border-brand-line bg-white px-2 py-1 text-sm"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {BUG_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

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
