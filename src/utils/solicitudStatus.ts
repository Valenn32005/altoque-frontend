/**
 * Regla compartida de estados de la solicitud sobre solicitudes del cliente
 * (US 17 y US 18). Espeja el backend: solo OPEN e IN_QUOTATION admiten editar
 * o cancelar (US 13: CLOSED tampoco).
 */
import type { ServiceRequestStatus } from '../types/solicitud';

export const NON_EDITABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'HIRED',
  'IN_DISPUTE',
  'COMPLETED',
  'CANCELLED',
  'CLOSED',
];

export const NON_CANCELABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'HIRED',
  'IN_DISPUTE',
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
    case 'IN_DISPUTE':
      return 'Esta solicitud está en disputa y no puede editarse.';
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
    case 'IN_DISPUTE':
      return 'No puede cancelarse: la solicitud está en disputa.';
    case 'HIRED':
    default:
      return 'No puede cancelarse: la solicitud tiene una cotización aceptada o el trabajo avanzó.';
  }
}

export const STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  OPEN: 'Abierta',
  IN_QUOTATION: 'En cotización',
  HIRED: 'Con cotización aceptada',
  IN_DISPUTE: 'En disputa',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  CLOSED: 'Cerrado',
};

export const STATUS_BADGE_STYLES: Record<ServiceRequestStatus, string> = {
  OPEN: 'bg-brand-green-tint text-brand-green-dark',
  IN_QUOTATION: 'bg-brand-warning-tint text-brand-warning-ink',
  HIRED: 'bg-brand-blue-tint text-brand-blue-dark',
  IN_DISPUTE: 'bg-brand-danger-tint text-brand-danger-ink',
  COMPLETED: 'bg-slate-200 text-slate-700',
  CANCELLED: 'bg-brand-danger-tint text-brand-danger-ink',
  CLOSED: 'bg-slate-200 text-slate-700',
};
