import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { FilterChip } from '../../components/ui/FilterChip';
import { Button } from '../../components/ui/Button';
import { adminService } from '../../services/adminService';
import type { AdminIdentityStatus, AdminIdentitySummary } from '../../types/admin';
import { ADMIN_IDENTITY_PATH } from '../../constants/routes';
import { ProBadge } from '../../components/plans/ProBadge';

const PAGE_SIZE = 10;

export const IDENTITY_STATUS_LABELS: Record<AdminIdentityStatus, string> = {
  PENDIENTE_DE_REVISION: 'Pendiente de revisión',
  VERIFICADA: 'Verificada',
  NO_VERIFICADA: 'No verificada',
};

const STATUSES = Object.keys(IDENTITY_STATUS_LABELS) as AdminIdentityStatus[];
type Filter = 'TODOS' | AdminIdentityStatus;

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });

function filterFromParam(raw: string | null): Filter {
  const candidate = raw?.toUpperCase();
  return STATUSES.find((status) => status === candidate) ?? 'TODOS';
}

export function AdminIdentityVerificationsPage() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>(() => filterFromParam(searchParams.get('estado')));
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<AdminIdentitySummary[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getIdentityVerifications({
        status: filter === 'TODOS' ? undefined : filter,
        page,
        size: PAGE_SIZE,
      });
      setItems(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las verificaciones.');
    } finally {
      setIsLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminLayout>
      <section aria-label="Verificaciones de identidad" className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-brand-ink">Verificaciones de identidad</h1>
            <p className="mt-0.5 text-xs text-brand-muted">
              {totalElements} {totalElements === 1 ? 'solicitud' : 'solicitudes'}
            </p>
          </div>
          <nav aria-label="Filtro por estado" className="flex flex-wrap gap-1.5">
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
                {option === 'TODOS' ? 'Todas' : IDENTITY_STATUS_LABELS[option]}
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
            Cargando verificaciones…
          </p>
        ) : items.length === 0 && !error ? (
          <p className="rounded-card border border-brand-line bg-white p-10 text-center text-sm text-brand-muted">
            No hay verificaciones.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-card border border-brand-line bg-white shadow-sm">
            <table className="min-w-full divide-y divide-brand-line text-sm">
              <thead className="bg-brand-ice text-left text-xs font-semibold uppercase text-brand-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Fecha</th>
                  <th scope="col" className="px-4 py-3">Profesional</th>
                  <th scope="col" className="px-4 py-3">DNI</th>
                  <th scope="col" className="px-4 py-3">Intentos</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line">
                {items.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3">{dateFormatter.format(new Date(item.createdAt))}</td>
                    <td className="px-4 py-3 font-medium text-brand-ink">
                      <span className="flex flex-wrap items-center gap-1.5">
                        {item.fullName}
                        <ProBadge badge={item.planBadge} />
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{item.dniMasked ?? '—'}</td>
                    <td className="px-4 py-3">{item.attemptsUsed}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-brand-ice px-2.5 py-0.5 text-xs font-semibold text-brand-ink">
                        {IDENTITY_STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`${ADMIN_IDENTITY_PATH}/${item.id}`} className="font-semibold text-brand-blue hover:underline">
                        Revisar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} disabled={isLoading} />
      </section>
    </AdminLayout>
  );
}
