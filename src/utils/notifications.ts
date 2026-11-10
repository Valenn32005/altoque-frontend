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
  if (notification.conversationId !== null) return chatConversationPath(notification.conversationId);
  if (notification.serviceRequestId !== null) {
    return role === 'PROFESSIONAL'
      ? `/solicitudes/${notification.serviceRequestId}`
      : `/solicitudes/${notification.serviceRequestId}/presupuestos`;
  }
  return null;
}
