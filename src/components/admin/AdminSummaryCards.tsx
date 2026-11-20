import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bug,
  Gavel,
  ScanFace,
  Users,
  Briefcase,
  AlertTriangle,
  RefreshCw,
  FileText,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAdminSummary } from '../../hooks/useAdminSummary';
import type { AdminDashboardSummary } from '../../types/admin';
import { Button } from '../ui/Button';
import { ADMIN_BUGS_PATH, ADMIN_DISPUTES_PATH, ADMIN_IDENTITY_PATH, ADMIN_REPORTS_PATH } from '../../constants/routes';

/** Destino de la tarjeta de reportes: bandeja filtrada por estado pendiente. */
export const ADMIN_PENDING_REPORTS_HREF = `${ADMIN_REPORTS_PATH}?estado=PENDIENTE`;

/** Destino de la tarjeta de bugs: bandeja filtrada por estado pendiente. */
export const ADMIN_PENDING_BUGS_HREF = `${ADMIN_BUGS_PATH}?estado=PENDIENTE`;

/** Destino de la tarjeta de reclamos: los que esperan decisión del admin. */
export const ADMIN_PENDING_DISPUTES_HREF = `${ADMIN_DISPUTES_PATH}?estado=POR_RESOLVER`;

/** Destino de la tarjeta de verificaciones: las pendientes de revisión. */
export const ADMIN_PENDING_IDENTITY_HREF = `${ADMIN_IDENTITY_PATH}?estado=PENDIENTE_DE_REVISION`;

export interface AdminSummaryCardsProps {
  summary?: AdminDashboardSummary | null;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const numberFormatter = new Intl.NumberFormat('es-AR');
const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
});

export function AdminSummaryCards(props: AdminSummaryCardsProps) {
  const hookResult = useAdminSummary();

  const summary = props.summary !== undefined ? props.summary : hookResult.summary;
  const isLoading = props.isLoading !== undefined ? props.isLoading : hookResult.isLoading;
  const error = props.error !== undefined ? props.error : hookResult.error;
  const onRetry = props.onRetry !== undefined ? props.onRetry : hookResult.retry;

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
              Error al cargar las métricas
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

  if (isLoading || !summary) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Cargando métricas del panel"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {[1, 2, 3, 4, 5, 6, 7].map((key) => (
          <div
            key={key}
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 bg-brand-line rounded" />
              <div className="h-10 w-10 bg-brand-line rounded-lg" />
            </div>
            <div className="mt-4 h-8 w-20 bg-brand-line rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {/* Tarjeta: Total de Clientes */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Clientes</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.totalClients)}
        </p>
      </div>

      {/* Tarjeta: Total de Profesionales */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Profesionales</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.totalProfessionals)}
        </p>
      </div>

      {/* Tarjeta: Solicitudes publicadas */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Solicitudes publicadas</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.publishedRequests ?? 0)}
        </p>
      </div>

      {/* Tarjeta: Trabajos completados */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Trabajos completados</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {numberFormatter.format(summary.completedJobs ?? 0)}
        </p>
      </div>

      {/* Tarjeta: Volumen financiero */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-brand-muted">Volumen transaccionado</span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-ice text-brand-ink">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-ink">
          {currencyFormatter.format(summary.transactedVolume ?? 0)}
        </p>
      </div>

      {/* Tarjetas "pendientes": enlazan a su bandeja filtrada por estado PENDIENTE. */}
      <PendingLinkCard
        to={ADMIN_PENDING_REPORTS_HREF}
        label="Reportes pendientes"
        linkLabel="Ver reportes pendientes"
        count={summary.pendingReports}
        icon={AlertTriangle}
      />
      <PendingLinkCard
        to={ADMIN_PENDING_BUGS_HREF}
        label="Problemas pendientes"
        linkLabel="Ver problemas pendientes"
        count={summary.pendingBugReports ?? 0}
        icon={Bug}
      />
      <PendingLinkCard
        to={ADMIN_PENDING_DISPUTES_HREF}
        label="Reclamos pendientes"
        linkLabel="Ver reclamos pendientes"
        count={summary.pendingDisputes ?? 0}
        icon={Gavel}
      />
      <PendingLinkCard
        to={ADMIN_PENDING_IDENTITY_HREF}
        label="Verificaciones pendientes"
        linkLabel="Ver verificaciones pendientes"
        count={summary.pendingIdentityVerifications ?? 0}
        icon={ScanFace}
      />
    </div>
  );
}

interface PendingLinkCardProps {
  readonly to: string;
  readonly label: string;
  readonly linkLabel: string;
  readonly count: number;
  readonly icon: LucideIcon;
}

/** Tarjeta de pendientes clicable; se resalta en amarillo cuando hay pendientes. */
function PendingLinkCard({ to, label, linkLabel, count, icon: Icon }: PendingLinkCardProps) {
  const hasPending = count > 0;
  return (
    <Link
      to={to}
      aria-label={`${label}: ${numberFormatter.format(count)}. ${linkLabel}`}
      className={`group relative block cursor-pointer rounded-card border p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 ${
        hasPending
          ? 'border-brand-warning-line bg-brand-warning-tint/60 ring-1 ring-brand-warning-line hover:border-brand-warning-ink/40'
          : 'border-brand-line bg-white hover:border-brand-muted'
      }`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`text-sm font-semibold ${
            hasPending ? 'text-brand-warning-ink' : 'text-brand-muted'
          }`}
        >
          {label}
        </span>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${
            hasPending ? 'bg-brand-warning-tint text-brand-warning-ink' : 'bg-brand-ice text-brand-ink'
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <p
          className={`font-heading text-3xl font-extrabold tracking-tight ${
            hasPending ? 'text-brand-warning-ink' : 'text-brand-ink'
          }`}
        >
          {numberFormatter.format(count)}
        </p>
        {hasPending && (
          <span className="inline-flex items-center rounded-full bg-brand-warning-line/80 px-2 py-0.5 text-xs font-semibold text-brand-warning-ink">
            Requieren atención
          </span>
        )}
      </div>
      <ArrowRight
        className="absolute bottom-4 right-4 h-4 w-4 text-brand-muted opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
        aria-hidden="true"
      />
    </Link>
  );
}
