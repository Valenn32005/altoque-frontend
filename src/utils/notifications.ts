import {
  PROFESSIONAL_BANK_ACCOUNT_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  chatConversationPath,
} from '../constants/routes';
import type { AppNotification } from '../types/notification';

/**
 * Destino de navegación de una notificación según su recurso asociado (US 28).
 *
 * - Chat: ruta del hilo de conversación.
 * - Solicitud: detalle para el profesional, listado de presupuestos para el cliente.
 * - Pagos (US 13): liquidaciones o cuenta bancaria del profesional. El TIPO manda sobre
 *   `quotationId` y `serviceRequestId`, que estas notificaciones también traen. Con el rol
 *   activo de cliente no se navega, porque esas pantallas son solo del profesional.
 * - Otros tipos: `null` si no hay un recurso asociado.
 */
export function notificationDestination(
  notification: AppNotification,
  role?: string,
): string | null {
  if (notification.type === 'PAYMENT_SETTLED' || notification.type === 'PAYMENT_BANK_ACCOUNT_REQUIRED') {
    if (role !== undefined && role !== 'PROFESSIONAL') return null;
    return notification.type === 'PAYMENT_SETTLED'
      ? PROFESSIONAL_SETTLEMENTS_PATH
      : PROFESSIONAL_BANK_ACCOUNT_PATH;
  }
  // US 15: el reclamo no se abre con un clic sobre la notificación; se accede con el botón
  // de acción (ver `notificationAction`).
  if (notification.type === 'DISPUTE_OPENED') return null;
  // Resolución del reclamo: el cliente vuelve a su solicitud; el profesional no tiene
  // una pantalla para el trabajo en disputa, así que la notificación solo informa.
  if (notification.type === 'DISPUTE_RESOLVED') {
    return role === 'PROFESSIONAL' || notification.serviceRequestId === null
      ? null
      : `/solicitudes/${notification.serviceRequestId}`;
  }
  if (notification.conversationId !== null) return chatConversationPath(notification.conversationId);
  if (notification.serviceRequestId !== null) {
    return role === 'PROFESSIONAL'
      ? `/solicitudes/${notification.serviceRequestId}`
      : `/solicitudes/${notification.serviceRequestId}/presupuestos`;
  }
  return null;
}

export interface NotificationAction {
  readonly label: string;
  readonly to: string;
}

/**
 * Botón de acción propio de una notificación (distinto del clic sobre la tarjeta).
 * US 15: el reclamo abierto ofrece "Presentar pruebas", que lleva al formulario de descargo.
 */
export function notificationAction(
  notification: AppNotification,
  role?: string,
): NotificationAction | null {
  if (notification.type !== 'DISPUTE_OPENED' || !notification.deepLink) return null;
  if (role !== undefined && role !== 'PROFESSIONAL') return null;
  return {
    label: 'Presentar pruebas',
    to: `${notification.deepLink.replace(/\/+$/, '')}/responder`,
  };
}

export type NotificationTargetRole = 'CLIENT' | 'PROFESSIONAL';

const PROFESSIONAL_NOTIFICATION_TYPES: ReadonlySet<string> = new Set([
  'QUOTATION_ACCEPTED',
  'QUOTATION_REJECTED',
  'SERVICE_REQUEST_OFFER',
  'URGENT_REQUEST',
  'URGENT_REQUEST_ALERT',
  'NEW_SERVICE_REQUEST',
  'SERVICE_REQUEST_UPDATED',
  'WORK_CONFORMITY_CONFIRMED',
  'PAYMENT_SETTLED',
  'PAYMENT_BANK_ACCOUNT_REQUIRED',
  'PLATFORM_COMMISSION_UPDATED',
  'PLATFORM_PLANS_UPDATED',
  'DISPUTE_OPENED',
  'SUBSCRIPTION_ACTIVATED',
  'SUBSCRIPTION_RENEWED',
  'SUBSCRIPTION_CANCELLED',
  'SUBSCRIPTION_EXPIRED',
]);

const CLIENT_NOTIFICATION_TYPES: ReadonlySet<string> = new Set([
  'QUOTATION_RECEIVED',
  'WORK_COMPLETED',
]);

/**
 * Perfil al que pertenece una notificación. Una cuenta con los dos perfiles recibe todas en la
 * misma bandeja, así que el tipo indica en cuál hay que estar para abrirla. `null` si sirve
 * para cualquiera de los dos (por ejemplo, un mensaje de chat).
 */
export function notificationTargetRole(notification: AppNotification): NotificationTargetRole | null {
  if (PROFESSIONAL_NOTIFICATION_TYPES.has(notification.type)) return 'PROFESSIONAL';
  if (CLIENT_NOTIFICATION_TYPES.has(notification.type)) return 'CLIENT';
  return null;
}
