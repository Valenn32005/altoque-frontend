import { AlertTriangle, ClipboardList, FileText, Hammer } from 'lucide-react';
import { PROFESSIONAL_ACTIVE_JOBS_PATH, PROFESSIONAL_SOLICITUDES_PATH } from '../../constants/routes';
import { useMisSolicitudes } from '../../hooks/useMisSolicitudes';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { useReceivedQuotationsCount } from '../../hooks/useReceivedQuotationsCount';
import {
  DashboardAttentionList,
  DashboardMetricsRow,
  type OverviewAttentionItem,
  type OverviewMetric,
} from './DashboardOverview';

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** Zona resumen del dashboard del cliente: métricas y pendientes de las demás zonas. */
export function ClientOverview() {
  const { status, requests, reload } = useMisSolicitudes();
  useRefreshOnFocus(reload);
  // Solo la primera carga muestra el esqueleto: los refrescos al volver a la pestaña son silenciosos.
  const isLoading = status === 'loading' && requests.length === 0;
  const openRequestIds = requests
    .filter((request) => request.status === 'OPEN' || request.status === 'IN_QUOTATION')
    .map((request) => request.id);
  // Cotizaciones recibidas solo de las solicitudes abiertas actualmente.
  const received = useReceivedQuotationsCount(openRequestIds, status === 'success');
  const receivedCount = received.count;
  const receivedLoading = isLoading || received.isLoading;

  const openCount = requests.filter(
    (request) => request.status === 'OPEN' || request.status === 'IN_QUOTATION',
  ).length;
  const hiredCount = requests.filter((request) => request.status === 'HIRED').length;
  const urgentOpenCount = requests.filter(
    (request) =>
      request.isUrgent === true && (request.status === 'OPEN' || request.status === 'IN_QUOTATION'),
  ).length;

  const metrics: OverviewMetric[] = [
    {
      key: 'open',
      label: 'Solicitudes abiertas',
      value: String(openCount),
      to: PROFESSIONAL_SOLICITUDES_PATH,
      icon: ClipboardList,
      isLoading,
    },
    {
      key: 'quotations',
      label: 'Cotizaciones recibidas',
      value: String(receivedCount),
      to: PROFESSIONAL_SOLICITUDES_PATH,
      icon: FileText,
      isLoading: receivedLoading,
    },
    {
      key: 'hired',
      label: 'Trabajos en curso',
      value: String(hiredCount),
      to: PROFESSIONAL_ACTIVE_JOBS_PATH,
      icon: Hammer,
      isLoading,
    },
  ];

  const attention: OverviewAttentionItem[] = [];
  if (receivedCount > 0) {
    attention.push({
      key: 'quotations',
      text: `${plural(receivedCount, 'cotización recibida espera', 'cotizaciones recibidas esperan')} tu revisión`,
      to: PROFESSIONAL_SOLICITUDES_PATH,
      icon: FileText,
    });
  }
  if (hiredCount > 0) {
    attention.push({
      key: 'hired',
      text: `${plural(hiredCount, 'trabajo en curso', 'trabajos en curso')}: confirmá la conformidad cuando terminen`,
      to: PROFESSIONAL_ACTIVE_JOBS_PATH,
      icon: Hammer,
    });
  }
  if (urgentOpenCount > 0) {
    attention.push({
      key: 'urgent',
      text: `${plural(urgentOpenCount, 'solicitud urgente sigue', 'solicitudes urgentes siguen')} abierta${urgentOpenCount === 1 ? '' : 's'}`,
      to: PROFESSIONAL_SOLICITUDES_PATH,
      icon: AlertTriangle,
      tone: 'urgent',
    });
  }

  return (
    <div className="space-y-6">
      <DashboardMetricsRow metrics={metrics} accent="green" />
      <DashboardAttentionList items={attention} isLoading={receivedLoading} accent="green" />
    </div>
  );
}
