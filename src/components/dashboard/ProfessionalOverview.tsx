import { AlertTriangle, ClipboardList, FileCheck, FileText, Hammer, Wallet } from 'lucide-react';
import {
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  PROFESSIONAL_URGENT_SOLICITUDES_PATH,
  professionalSolicitudDetailPath,
} from '../../constants/routes';
import { useDirectOffers } from '../../hooks/useDirectOffers';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { useProfessionalQuotationCounts } from '../../hooks/useProfessionalQuotationCounts';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';
import { useProfessionalSettlements } from '../../hooks/useProfessionalSettlements';
import { useUrgentSolicitudes } from '../../hooks/useUrgentSolicitudes';
import {
  DashboardAttentionList,
  DashboardMetricsRow,
  type OverviewAttentionItem,
  type OverviewMetric,
} from './DashboardOverview';

const MONEY = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** Zona resumen del dashboard del profesional: métricas y pendientes de las demás zonas. */
export function ProfessionalOverview() {
  const active = useProfessionalQuotations({ initialFilter: 'ACCEPTED', pageSize: 50 });
  // Los cuatro contadores del resumen salen de un único endpoint agregado.
  const quotationCounts = useProfessionalQuotationCounts();
  const urgent = useUrgentSolicitudes();
  const settlements = useProfessionalSettlements();
  const directOffers = useDirectOffers();

  useRefreshOnFocus(() => {
    void active.refetch();
    void quotationCounts.refetch();
    void urgent.refetch();
    void directOffers.refetch();
  });

  // Mismo criterio que la zona "Trabajos activos": cotización aceptada y solicitud contratada.
  const activeJobsCount = active.quotations.filter(
    (quotation) => quotation.status === 'ACCEPTED' && quotation.serviceRequest.status === 'HIRED',
  ).length;
  // Cotizaciones enviadas: total histórico sin contar las canceladas.
  const sentCount = Math.max(
    (quotationCounts.counts?.total ?? 0) - (quotationCounts.counts?.cancelled ?? 0),
    0,
  );
  // Aceptadas: las que siguen en curso más las que ya se finalizaron.
  const acceptedCount =
    (quotationCounts.counts?.accepted ?? 0) + (quotationCounts.counts?.completed ?? 0);
  const quotationsLoading = quotationCounts.isLoading;
  const acceptedLoading = active.isLoading || quotationCounts.isLoading;
  const urgentCount = urgent.totalElements;

  const settlementItems = settlements.data?.content ?? [];
  const pendingSettlements = settlementItems.filter(
    (item) => item.status === 'PENDING_TRANSFER' || item.status === 'PENDING',
  );
  const pendingTotal = pendingSettlements.reduce((sum, item) => sum + item.netAmount, 0);

  const metrics: OverviewMetric[] = [
    {
      key: 'active-jobs',
      label: 'Trabajos activos',
      value: String(activeJobsCount),
      to: PROFESSIONAL_ACTIVE_JOBS_PATH,
      icon: Hammer,
      isLoading: active.isLoading,
    },
    {
      key: 'quotations',
      label: 'Cotizaciones enviadas',
      value: String(sentCount),
      to: PROFESSIONAL_QUOTATIONS_PATH,
      icon: FileText,
      isLoading: quotationsLoading,
    },
    {
      key: 'accepted',
      label: 'Cotizaciones aceptadas',
      value: String(acceptedCount),
      to: PROFESSIONAL_QUOTATIONS_PATH,
      icon: FileCheck,
      isLoading: acceptedLoading,
    },
    {
      key: 'settlements',
      label: 'Pendiente de cobro',
      value: MONEY.format(pendingTotal),
      to: PROFESSIONAL_SETTLEMENTS_PATH,
      icon: Wallet,
      isLoading: settlements.status === 'loading',
    },
  ];

  const attention: OverviewAttentionItem[] = [];
  const firstOffer = directOffers.offers[0];
  if (firstOffer !== undefined) {
    attention.push({
      key: 'direct-offers',
      text: `${plural(directOffers.offers.length, 'oferta directa espera', 'ofertas directas esperan')} tu respuesta`,
      to: professionalSolicitudDetailPath(firstOffer.id),
      icon: ClipboardList,
    });
  }
  if (activeJobsCount > 0) {
    attention.push({
      key: 'active-jobs',
      text: `Tenés ${plural(activeJobsCount, 'trabajo activo', 'trabajos activos')}: marcalos como finalizados cuando terminen`,
      to: PROFESSIONAL_ACTIVE_JOBS_PATH,
      icon: Hammer,
    });
  }
  if (urgentCount > 0) {
    attention.push({
      key: 'urgent',
      text: `Hay ${plural(urgentCount, 'solicitud urgente', 'solicitudes urgentes')} en tu zona`,
      to: PROFESSIONAL_URGENT_SOLICITUDES_PATH,
      icon: AlertTriangle,
      tone: 'urgent',
    });
  }
  if (pendingSettlements.length > 0) {
    attention.push({
      key: 'settlements',
      text: `${plural(pendingSettlements.length, 'liquidación pendiente', 'liquidaciones pendientes')} de cobro (${MONEY.format(pendingTotal)})`,
      to: PROFESSIONAL_SETTLEMENTS_PATH,
      icon: Wallet,
    });
  }

  const isLoading =
    active.isLoading || urgent.isLoading || settlements.status === 'loading' || directOffers.isLoading;

  return (
    <div className="space-y-6">
      <DashboardMetricsRow metrics={metrics} accent="blue" />
      <DashboardAttentionList items={attention} isLoading={isLoading} accent="blue" />
    </div>
  );
}
