import type { AppNotification, NotificationCategory } from '../types/notification';

export interface CategoryTabConfig {
  readonly id: NotificationCategory;
  readonly label: string;
}

export const NOTIFICATION_CATEGORIES: readonly CategoryTabConfig[] = [
  { id: 'ALL', label: 'Todas' },
  { id: 'MESSAGES', label: 'Mensajes' },
  { id: 'QUOTES', label: 'Cotizaciones' },
  { id: 'REQUEST_STATUS', label: 'Estado de solicitudes' },
  { id: 'PAYMENTS', label: 'Pagos' },
] as const;

export const PROFESSIONAL_NOTIFICATION_CATEGORIES: readonly CategoryTabConfig[] = [
  { id: 'ALL', label: 'Todas' },
  { id: 'QUOTES', label: 'Cotizaciones' },
  { id: 'REQUEST_STATUS', label: 'Estado de solicitudes' },
  { id: 'PAYMENTS', label: 'Pagos' },
] as const;

export function getNotificationCategory(notification: AppNotification): NotificationCategory {
  switch (notification.type) {
    case 'CHAT_MESSAGE':
      return 'MESSAGES';
    case 'QUOTATION_RECEIVED':
    case 'QUOTATION_ACCEPTED':
    case 'QUOTATION_REJECTED':
    case 'SERVICE_REQUEST_OFFER':
      return 'QUOTES';
    case 'REQUEST_STATUS_CHANGED':
    case 'SERVICE_REQUEST_COMPLETED':
    case 'SERVICE_REQUEST_UPDATED':
    case 'URGENT_REQUEST':
    case 'URGENT_REQUEST_ALERT':
    case 'DISPUTE_OPENED':
    case 'DISPUTE_RESOLVED':
    case 'NEW_SERVICE_REQUEST':
      return 'REQUEST_STATUS';
    case 'PAYMENT_RELEASED':
    case 'PLATFORM_COMMISSION_UPDATED':
    case 'PLATFORM_PLANS_UPDATED':
      return 'PAYMENTS';
    default:
      return 'ALL';
  }
}

export function filterNotificationsByCategory(
  notifications: readonly AppNotification[],
  category: NotificationCategory,
): readonly AppNotification[] {
  if (category === 'ALL') {
    return notifications;
  }
  return notifications.filter((item) => getNotificationCategory(item) === category);
}

export function calculateCategoryUnreadCounts(
  notifications: readonly AppNotification[],
): Record<NotificationCategory, number> {
  const counts: Record<NotificationCategory, number> = {
    ALL: 0,
    MESSAGES: 0,
    QUOTES: 0,
    REQUEST_STATUS: 0,
    PAYMENTS: 0,
  };

  for (const n of notifications) {
    if (n.readAt === null) {
      counts.ALL += 1;
      const cat = getNotificationCategory(n);
      if (cat !== 'ALL') {
        counts[cat] += 1;
      }
    }
  }

  return counts;
}

export function formatRelativeTime(dateString: string): string {
  const now = Date.now();
  const past = new Date(dateString).getTime();
  const diffSec = Math.max(0, Math.floor((now - past) / 1000));

  if (diffSec < 60) {
    return 'hace unos segundos';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `hace ${diffMin} min`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `hace ${diffHours} h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `hace ${diffDays} d`;
}
