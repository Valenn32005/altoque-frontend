import { describe, expect, it } from 'vitest';
import type { AppNotification } from '../types/notification';
import { notificationTargetRole } from './notifications';

const base: AppNotification = {
  id: 1,
  type: 'CHAT_MESSAGE',
  title: 't',
  message: 'm',
  quotationId: null,
  serviceRequestId: null,
  conversationId: null,
  readAt: null,
  createdAt: '2026-11-17T10:00:00Z',
};

describe('notificationTargetRole', () => {
  it('asigna al profesional las notificaciones que solo ve ese perfil', () => {
    for (const type of ['QUOTATION_ACCEPTED', 'URGENT_REQUEST', 'PAYMENT_SETTLED', 'DISPUTE_OPENED']) {
      expect(notificationTargetRole({ ...base, type })).toBe('PROFESSIONAL');
    }
  });

  it('asigna al cliente las notificaciones propias de ese perfil', () => {
    expect(notificationTargetRole({ ...base, type: 'QUOTATION_RECEIVED' })).toBe('CLIENT');
    expect(notificationTargetRole({ ...base, type: 'WORK_COMPLETED' })).toBe('CLIENT');
  });

  it('devuelve null si sirve para cualquiera de los dos perfiles', () => {
    expect(notificationTargetRole(base)).toBeNull();
  });
});
