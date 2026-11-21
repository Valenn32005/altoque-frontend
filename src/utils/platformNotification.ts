import type { AppNotification } from '../types/notification';

/**
 * Avisos que emite la propia plataforma (AlToque) a los profesionales: cambios de comisión y de
 * precios de los planes premium. Se muestran destacados como un cartel en `/notificaciones`.
 */
export const PLATFORM_NOTIFICATION_TYPES: ReadonlySet<string> = new Set([
  'PLATFORM_COMMISSION_UPDATED',
  'PLATFORM_PLANS_UPDATED',
]);

export function isPlatformNotification(notification: Pick<AppNotification, 'type'>): boolean {
  return PLATFORM_NOTIFICATION_TYPES.has(notification.type);
}
