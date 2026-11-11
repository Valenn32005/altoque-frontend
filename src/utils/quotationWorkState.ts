import { DASHBOARD_PATH } from '../constants/routes';
import type { QuotationStatus } from '../types/quotation';

/** Estados del trabajo que implican que el servicio ya fue contratado. */
const ACTIVE_WORK_STATUSES: ReadonlySet<string> = new Set([
  'HIRED',
  'IN_PROGRESS',
]);

export interface QuotationWorkState {
  readonly quotationStatus?: QuotationStatus | string | null;
  readonly serviceRequestStatus?: string | null;
}

/**
 * Indica si el trabajo asociado a una cotización ya está activo o en curso.
 * Una cotización aceptada siempre se considera parte de un trabajo activo,
 * aun cuando el backend no informe el estado de la solicitud.
 */
export function isActiveWorkQuotation({
  quotationStatus,
  serviceRequestStatus,
}: QuotationWorkState): boolean {
  return (
    quotationStatus === 'ACCEPTED' ||
    (serviceRequestStatus != null &&
      ACTIVE_WORK_STATUSES.has(serviceRequestStatus))
  );
}

/**
 * Destino de un trabajo activo del profesional: el panel "Trabajos activos" del Dashboard.
 * Es el único lugar donde se gestiona un trabajo en curso, así que se navega ahí directo,
 * sin pantallas intermedias.
 */
export const ACTIVE_WORK_PATH = `${DASHBOARD_PATH}#trabajos-activos`;
