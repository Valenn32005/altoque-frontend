/**
 * Regla compartida de estados de la solicitud sobre solicitudes del cliente
 * (US 17 y US 18). Espeja el backend: solo OPEN e IN_QUOTATION admiten editar
 * o cancelar.
 */
import type { ServiceRequestStatus } from '../types/solicitud';

export const NON_EDITABLE_STATUSES: readonly ServiceRequestStatus[] = [
  'HIRED',
  'COMPLETED',
  'CANCELLED',
];

export const NON_CANCELABLE_STATUSES: readonly ServiceRequestStatus[] = ['HIRED', 'COMPLETED', 'CANCELLED'];

export function isEditableStatus(status: ServiceRequestStatus): boolean {
  return !NON_EDITABLE_STATUSES.includes(status);
}

export function isCancelableStatus(status: ServiceRequestStatus): boolean {
  return !NON_CANCELABLE_STATUSES.includes(status);
}

export const STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  OPEN: 'Abierta',
  IN_QUOTATION: 'En cotización',
  HIRED: 'Con cotización aceptada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

export const STATUS_BADGE_STYLES: Record<ServiceRequestStatus, string> = {
  OPEN: 'bg-green-100 text-green-800',
  IN_QUOTATION: 'bg-amber-100 text-amber-800',
  HIRED: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-slate-200 text-slate-700',
  CANCELLED: 'bg-red-100 text-red-700',
};
