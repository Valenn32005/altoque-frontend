/**
 * Regla compartida de estados de la solicitud sobre solicitudes del cliente
 * (US 17 y US 18). Espeja el backend: solo OPEN e IN_QUOTATION admiten editar
 * o cancelar (US 13: CLOSED tampoco).
 */
import type { ServiceRequestStatus } from '../types/solicitud';

export const NON_EDITABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'HIRED',
  'COMPLETED',
  'CANCELLED',
  'CLOSED',
];

export const NON_CANCELABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'HIRED',
  'COMPLETED',
  'CANCELLED',
  'CLOSED',
];

export function isEditableStatus(status: ServiceRequestStatus): boolean {
  return !NON_EDITABLE_STATUSES.includes(status);
}

export function isCancelableStatus(status: ServiceRequestStatus): boolean {
  return !NON_CANCELABLE_STATUSES.includes(status);
}

/** Explica por qué una solicitud no admite edición sin atribuirle un estado incorrecto. */
export function nonEditableReason(status: ServiceRequestStatus): string {
  switch (status) {
    case 'CANCELLED':
      return 'Esta solicitud está cancelada y no puede editarse.';
    case 'CLOSED':
      return 'Esta solicitud está cerrada y no puede editarse.';
    case 'COMPLETED':
      return 'Esta solicitud ya fue completada y no puede editarse.';
    case 'HIRED':
    default:
      return 'Esta solicitud ya no puede editarse porque tiene una cotización aceptada o el trabajo avanzó.';
  }
}

/** Explica por qué una solicitud no admite cancelación sin atribuirle un estado incorrecto. */
export function nonCancelableReason(status: ServiceRequestStatus): string {
  switch (status) {
    case 'CANCELLED':
      return 'No puede cancelarse: la solicitud ya está cancelada.';
    case 'CLOSED':
      return 'No puede cancelarse: la solicitud ya fue completada y cerrada.';
    case 'COMPLETED':
      return 'No puede cancelarse: la solicitud ya fue completada.';
    case 'HIRED':
    default:
      return 'No puede cancelarse: la solicitud tiene una cotización aceptada o el trabajo avanzó.';
  }
}

export const STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  OPEN: 'Abierta',
  IN_QUOTATION: 'En cotización',
  HIRED: 'Con cotización aceptada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  CLOSED: 'Cerrado',
};

export const STATUS_BADGE_STYLES: Record<ServiceRequestStatus, string> = {
  OPEN: 'bg-brand-green-tint text-brand-green-dark',
  IN_QUOTATION: 'bg-brand-warning-tint text-brand-warning-ink',
  HIRED: 'bg-brand-blue-tint text-brand-blue-dark',
  COMPLETED: 'bg-slate-200 text-slate-700',
  CANCELLED: 'bg-brand-danger-tint text-brand-danger-ink',
  CLOSED: 'bg-slate-200 text-slate-700',
};

/**
 * US 6: solo con el servicio cerrado (COMPLETED: visita confirmada, o CLOSED:
 * post-liquidación) el cliente puede calificar al profesional.
 */
export const REVIEWABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'COMPLETED',
  'CLOSED',
];

export function isReviewableStatus(status: ServiceRequestStatus): boolean {
  return REVIEWABLE_STATUSES.includes(status);
}

/** Aviso para el botón de calificar deshabilitado fuera de los estados cerrados. */
export function ratingAvailabilityHint(status: ServiceRequestStatus): string {
  return status === 'COMPLETED' || status === 'CLOSED'
    ? 'Podés calificar este servicio.'
    : 'Podrás calificar al profesional cuando el servicio esté cerrado.';
}
