import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { FilterChip } from '../../components/ui/FilterChip';
import { Button } from '../../components/ui/Button';
import { adminService } from '../../services/adminService';
import type { AdminDisputeStatus, AdminDisputeSummary } from '../../types/admin';
import { ADMIN_DISPUTES_PATH } from '../../constants/routes';
import { ProBadge } from '../../components/plans/ProBadge';

const PAGE_SIZE = 10;

export const DISPUTE_STATUS_LABELS: Record<AdminDisputeStatus, string> = {
  OPEN: 'Esperando descargo',
  RESPONDED: 'Respondido',
  IN_MEDIATION: 'En mediación',
  RESOLVED: 'Resuelto',
  CANCELLED: 'Cancelado',
};

export const DISPUTE_REASON_LABELS: Record<string, string> = {
  JOB_INCOMPLETE: 'El trabajo quedó incompleto',
  POOR_QUALITY: 'El problema continúa',
  PROPERTY_DAMAGE: 'Daños durante el servicio',
  UNJUSTIFIED_ABSENCE: 'Ausencia injustificada',
  INCORRECT_PRICING: 'Cobro incorrecto',
  OTHER: 'Otro motivo',
};

const STATUSES = Object.keys(DISPUTE_STATUS_LABELS) as AdminDisputeStatus[];
type Filter = 'TODOS' | 'POR_RESOLVER' | AdminDisputeStatus;

/** Filtro inicial desde `?estado=`; un valor desconocido cae en "Todos". */
function filterFromParam(raw: string | null): Filter {
  const candidate = raw?.toUpperCase();
  if (candidate === 'POR_RESOLVER') return 'POR_RESOLVER';
  return STATUSES.find((status) => status === candidate) ?? 'TODOS';
}

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });
const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function AdminDisputesPage() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>(() => filterFromParam(searchParams.get('estado')));
  const [page, setPage] = useState(0);
  const [disputes, setDisputes] = useState<AdminDisputeSummary[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getDisputes({
        status: filter === 'TODOS' || filter === 'POR_RESOLVER' ? undefined : filter,
        pending: filter === 'POR_RESOLVER',
        page,
        size: PAGE_SIZE,
      });
      setDisputes(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los reclamos.');
    } finally {
      setIsLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminLayout>
      <section aria-label="Reclamos" className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-brand-ink">Reclamos</h1>
            <p className="mt-0.5 text-xs text-brand-muted">
              {totalElements} {totalElements === 1 ? 'reclamo' : 'reclamos'}
            </p>
          </div>
          <nav aria-label="Filtro de reclamos por estado" className="flex flex-wrap gap-1.5">
            {(['TODOS', 'POR_RESOLVER', ...STATUSES] as Filter[]).map((option) => (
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
                {option === 'TODOS'
                  ? 'Todos'
                  : option === 'POR_RESOLVER'
                    ? 'Por resolver'
                    : DISPUTE_STATUS_LABELS[option]}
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
            Cargando reclamos…
          </p>
        ) : disputes.length === 0 && !error ? (
          <p className="rounded-card border border-brand-line bg-white p-10 text-center text-sm text-brand-muted">
            No hay reclamos.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-card border border-brand-line bg-white shadow-sm">
            <table className="min-w-full divide-y divide-brand-line text-sm">
              <thead className="bg-brand-ice text-left text-xs font-semibold uppercase text-brand-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Fecha</th>
                  <th scope="col" className="px-4 py-3">Servicio</th>
                  <th scope="col" className="px-4 py-3">Partes</th>
                  <th scope="col" className="px-4 py-3">Motivo</th>
                  <th scope="col" className="px-4 py-3">Monto retenido</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line">
                {disputes.map((dispute) => (
                  <tr key={dispute.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3">
                      {dateFormatter.format(new Date(dispute.createdAt))}
                    </td>
                    <td className="px-4 py-3 font-medium text-brand-ink">
                      {dispute.serviceTitle}
                      <div className="text-xs font-normal text-brand-muted">#REC-{String(dispute.id).padStart(4, '0')}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>Cliente: {dispute.clientName}</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-brand-muted">
                        Profesional: {dispute.professionalName ?? '—'}
                        <ProBadge badge={dispute.professionalPlanBadge} />
                      </div>
                    </td>
                    <td className="px-4 py-3">{DISPUTE_REASON_LABELS[dispute.reason] ?? dispute.reason}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {dispute.retainedAmount != null ? currencyFormatter.format(dispute.retainedAmount) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-brand-ice px-2.5 py-0.5 text-xs font-semibold text-brand-ink">
                        {DISPUTE_STATUS_LABELS[dispute.status]}
                      </span>
                      {dispute.professionalResponded && dispute.status !== 'RESOLVED' && (
                        <div className="mt-1 text-xs text-brand-muted">Con descargo</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`${ADMIN_DISPUTES_PATH}/${dispute.id}`}
                        className="font-semibold text-brand-blue hover:underline"
                      >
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
