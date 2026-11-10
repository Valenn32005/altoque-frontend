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
 * Ruta de la vista de trabajo activo. Reutiliza la misma ruta que usa el
 * botón "Ver trabajo" del contenedor "Trabajos activos" del Dashboard.
 */
export function activeWorkPath(serviceRequestId: number): string {
  return `/solicitudes/${serviceRequestId}`;
}
