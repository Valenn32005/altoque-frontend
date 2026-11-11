import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
} from '../../constants/routes';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';
import { useProfessionalSettlements } from '../../hooks/useProfessionalSettlements';

const MONEY = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

interface StatRowProps {
  readonly label: string;
  readonly value: string;
  readonly to?: string;
  readonly isLoading: boolean;
}

function StatRow({ label, value, to, isLoading }: StatRowProps) {
  const content = (
    <>
      <dt className="text-sm text-brand-muted">{label}</dt>
      <dd className="font-heading text-lg font-bold tabular-nums text-brand-ink">
        {isLoading ? (
          <span
            aria-label="Cargando"
            className="inline-block h-5 w-12 animate-pulse rounded bg-brand-line align-middle"
          />
        ) : (
          value
        )}
      </dd>
    </>
  );

  const className =
    'flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 -mx-2 transition';

  return to ? (
    <Link
      to={to}
      className={`${className} hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue`}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

function SummaryGroup({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div className="border-t border-brand-line pt-4 first:border-t-0 first:pt-0">
      <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-brand-muted">{title}</h3>
      <dl className="space-y-0.5">{children}</dl>
    </div>
  );
}

function SummaryShell({ children }: { readonly children: ReactNode }) {
  return (
    <aside
      aria-labelledby="dashboard-summary-title"
      className="space-y-4 rounded-card border border-brand-line bg-white p-5 shadow-sm lg:sticky lg:top-0 lg:self-start"
    >
      <h2 id="dashboard-summary-title" className="font-heading text-lg font-bold text-brand-ink">
        Tu resumen
      </h2>
      {children}
    </aside>
  );
}

function ProfessionalSummary() {
  const sent = useProfessionalQuotations({ initialFilter: 'SENT', pageSize: 1 });
  const accepted = useProfessionalQuotations({ initialFilter: 'ACCEPTED', pageSize: 1 });
  const completed = useProfessionalQuotations({ initialFilter: 'COMPLETED', pageSize: 1 });
  const { status: settlementsStatus, data: settlements } = useProfessionalSettlements();

  const items = settlements?.content ?? [];
  const pending = items.filter(
    (item) => item.status === 'PENDING_TRANSFER' || item.status === 'PENDING',
  );
  const pendingTotal = pending.reduce((sum, item) => sum + item.netAmount, 0);
  // Cobrado: lo transferido por la plataforma más lo que el profesional declaró haber cobrado
  // por fuera (se carga en Mis liquidaciones). `totalCollectedAmount` ya suma ambos.
  const collectedTotal = items.reduce(
    (sum, item) =>
      sum +
      (item.status === 'TRANSFERRED'
        ? (item.totalCollectedAmount ?? item.netAmount)
        : (item.directChargeAmount ?? 0)),
    0,
  );
  const settlementsLoading = settlementsStatus === 'loading';

  return (
    <SummaryShell>
      <SummaryGroup title="Cotizaciones">
        <StatRow
          label="Enviadas"
          value={String(sent.pagination?.totalElements ?? 0)}
          to={PROFESSIONAL_QUOTATIONS_PATH}
          isLoading={sent.isLoading}
        />
        <StatRow
          label="Aceptadas"
          value={String(accepted.pagination?.totalElements ?? 0)}
          to={PROFESSIONAL_QUOTATIONS_PATH}
          isLoading={accepted.isLoading}
        />
        <StatRow
          label="Trabajos finalizados"
          value={String(completed.pagination?.totalElements ?? 0)}
          to={PROFESSIONAL_QUOTATIONS_PATH}
          isLoading={completed.isLoading}
        />
      </SummaryGroup>
      <SummaryGroup title="Cobros">
        <StatRow
          label="Pendiente de cobro"
          value={pending.length > 0 ? MONEY.format(pendingTotal) : '$ 0'}
          to={PROFESSIONAL_SETTLEMENTS_PATH}
          isLoading={settlementsLoading}
        />
        <StatRow
          label="Cobrado"
          value={MONEY.format(collectedTotal)}
          to={PROFESSIONAL_SETTLEMENTS_PATH}
          isLoading={settlementsLoading}
        />
      </SummaryGroup>
    </SummaryShell>
  );
}

/**
 * Panel lateral del dashboard del profesional con un resumen de su actividad, armado solo con
 * datos que el backend ya devuelve: cotizaciones y cobros.
 */
export function DashboardSummaryPanel() {
  return <ProfessionalSummary />;
}
