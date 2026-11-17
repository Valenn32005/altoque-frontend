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
