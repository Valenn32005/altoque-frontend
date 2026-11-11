import { describe, expect, it } from 'vitest';
import type { AppNotification } from '../types/notification';
import {
  calculateCategoryUnreadCounts,
  filterNotificationsByCategory,
  getNotificationCategory,
} from './notificationUtils';

function notification(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 1,
    type: 'CHAT_MESSAGE',
    title: 'Título',
    message: 'Mensaje',
    quotationId: null,
    serviceRequestId: null,
    conversationId: null,
    readAt: null,
    createdAt: '2026-11-10T13:00:00Z',
    ...overrides,
  };
}

describe('getNotificationCategory — solicitud modificada (US 17)', () => {
  it('SERVICE_REQUEST_UPDATED se agrupa en Estado de solicitudes', () => {
    expect(getNotificationCategory(notification({ type: 'SERVICE_REQUEST_UPDATED' }))).toBe(
      'REQUEST_STATUS',
    );
  });

  it('el filtro de Estado de solicitudes incluye la notificación', () => {
    const updated = notification({ id: 1, type: 'SERVICE_REQUEST_UPDATED' });
    const received = notification({ id: 2, type: 'QUOTATION_RECEIVED' });

    expect(filterNotificationsByCategory([updated, received], 'REQUEST_STATUS')).toEqual([updated]);
  });

  it('suma al contador de no leídas de la categoría', () => {
    const counts = calculateCategoryUnreadCounts([
      notification({ id: 1, type: 'SERVICE_REQUEST_UPDATED' }),
      notification({ id: 2, type: 'SERVICE_REQUEST_UPDATED', readAt: '2026-11-10T14:00:00Z' }),
    ]);

    expect(counts.REQUEST_STATUS).toBe(1);
    expect(counts.ALL).toBe(1);
  });
});

describe('getNotificationCategory — cambio de la comisión de la plataforma', () => {
  it('PLATFORM_COMMISSION_UPDATED se agrupa en Pagos', () => {
    const item = notification({ type: 'PLATFORM_COMMISSION_UPDATED' });

    expect(getNotificationCategory(item)).toBe('PAYMENTS');
    expect(filterNotificationsByCategory([item], 'PAYMENTS')).toEqual([item]);
  });
});
