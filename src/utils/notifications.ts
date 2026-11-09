import { chatConversationPath } from '../constants/routes';
import type { AppNotification } from '../types/notification';

/**
 * Destino de navegación de una notificación según su recurso asociado (US 28).
 *
 * - Chat: ruta del hilo de conversación.
 * - Solicitud: detalle para el profesional, listado de presupuestos para el cliente.
 * - Otros tipos (pago, cuando exista): `null` hasta que la pantalla destino exista.
 */
export function notificationDestination(
  notification: AppNotification,
  role?: string,
): string | null {
  if (notification.conversationId !== null) return chatConversationPath(notification.conversationId);
  if (notification.serviceRequestId !== null) {
    return role === 'PROFESSIONAL'
      ? `/solicitudes/${notification.serviceRequestId}`
      : `/solicitudes/${notification.serviceRequestId}/presupuestos`;
  }
  return null;
}
