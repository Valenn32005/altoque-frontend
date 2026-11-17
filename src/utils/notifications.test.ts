import { describe, expect, it } from 'vitest';
import type { AppNotification } from '../types/notification';
import { notificationAction, notificationDestination } from './notifications';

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

describe('notificationDestination — reclamo abierto (US 15)', () => {
  const dispute = notification({
    type: 'DISPUTE_OPENED',
    serviceRequestId: 2020,
    deepLink: '/profesional/disputas/2',
  });

  it('el clic sobre la notificación no navega', () => {
    expect(notificationDestination(dispute, 'PROFESSIONAL')).toBeNull();
  });

  it('el botón "Presentar pruebas" lleva al formulario de descargo', () => {
    expect(notificationAction(dispute, 'PROFESSIONAL')).toEqual({
      label: 'Presentar pruebas',
      to: '/profesional/disputas/2/responder',
    });
  });

  it('otros roles no tienen botón', () => {
    expect(notificationAction(dispute, 'CLIENT')).toBeNull();
  });
});

describe('notificationDestination — destinos existentes', () => {
  it('chat: lleva a la conversación', () => {
    expect(notificationDestination(notification({ conversationId: 23 }))).toBe('/chat?conversation=23');
  });

  it('solicitud: detalle para el profesional y presupuestos para el cliente', () => {
    const withRequest = notification({ type: 'QUOTATION_ACCEPTED', serviceRequestId: 9 });

    expect(notificationDestination(withRequest, 'PROFESSIONAL')).toBe('/solicitudes/9');
    expect(notificationDestination(withRequest, 'CLIENT')).toBe('/solicitudes/9/presupuestos');
  });

  it('sin recurso asociado no navega', () => {
    expect(notificationDestination(notification({ type: 'OTRO_TIPO' }))).toBeNull();
  });
});

describe('notificationDestination — pagos (US 13)', () => {
  it('PAYMENT_SETTLED lleva a las liquidaciones del profesional', () => {
    expect(notificationDestination(notification({ type: 'PAYMENT_SETTLED' }), 'PROFESSIONAL')).toBe('/mis-liquidaciones');
  });

  it('PAYMENT_BANK_ACCOUNT_REQUIRED lleva a la cuenta bancaria del profesional', () => {
    expect(
      notificationDestination(notification({ type: 'PAYMENT_BANK_ACCOUNT_REQUIRED' }), 'PROFESSIONAL'),
    ).toBe('/mi-perfil/editar?tab=cuenta-bancaria');
  });

  it('el tipo manda sobre quotationId y serviceRequestId: no cae en el detalle de la solicitud', () => {
    const settled = notification({ type: 'PAYMENT_SETTLED', quotationId: 5, serviceRequestId: 11 });
    const required = notification({ type: 'PAYMENT_BANK_ACCOUNT_REQUIRED', quotationId: 5, serviceRequestId: 11 });

    expect(notificationDestination(settled, 'PROFESSIONAL')).toBe('/mis-liquidaciones');
    expect(notificationDestination(required, 'PROFESSIONAL')).toBe('/mi-perfil/editar?tab=cuenta-bancaria');
  });

  it('sin rol informado (llamadas sin sesión) resuelve el destino igual', () => {
    expect(notificationDestination(notification({ type: 'PAYMENT_SETTLED' }))).toBe('/mis-liquidaciones');
  });

  it('con el rol activo de cliente no navega a pantallas que solo existen para el profesional', () => {
    expect(notificationDestination(notification({ type: 'PAYMENT_SETTLED' }), 'CLIENT')).toBeNull();
    expect(notificationDestination(notification({ type: 'PAYMENT_BANK_ACCOUNT_REQUIRED', serviceRequestId: 11 }), 'CLIENT')).toBeNull();
  });
});
