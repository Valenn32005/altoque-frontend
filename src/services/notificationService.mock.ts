import type { AppNotification } from '../types/notification';

/**
 * Fixtures iniciales fieles a la interfaz de referencia `docs/ui-reference/Us-26.png`.
 */
export const INITIAL_MOCK_NOTIFICATIONS: readonly AppNotification[] = [
  {
    id: 1,
    type: 'QUOTATION_RECEIVED',
    title: 'Paula B. te envió una cotización de $80.000',
    message: 'Presupuesto para reparación de cerradura.',
    quotationId: 101,
    serviceRequestId: 501,
    conversationId: null,
    requestTitle: 'Cerradura rota',
    professionalName: 'Paula B.',
    amount: 80000,
    readAt: null,
    createdAt: new Date(Date.now() - 17 * 60 * 1000).toISOString(), // hace 17 min
  },
  {
    id: 2,
    type: 'CHAT_MESSAGE',
    title: 'Paula B.: ¿Puedo pasar mañana a la mañana?',
    message: '¿Puedo pasar mañana a la mañana?',
    quotationId: null,
    serviceRequestId: 501,
    conversationId: 202,
    requestTitle: 'Cerradura rota',
    professionalName: 'Paula B.',
    amount: null,
    readAt: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // hace 2 h
  },
  {
    id: 3,
    type: 'SERVICE_REQUEST_COMPLETED',
    title: 'Paula B. marcó el trabajo como finalizado',
    message: 'El profesional finalizó las tareas en tu domicilio.',
    quotationId: null,
    serviceRequestId: 502,
    conversationId: null,
    requestTitle: 'Cambio de cerradura',
    professionalName: 'Paula B.',
    amount: null,
    readAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // leída
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // hace 1 d
  },
];

/**
 * Fixtures iniciales para profesional fieles a la interfaz de referencia `docs/ui-reference/Us27.png`.
 */
export const INITIAL_PROFESSIONAL_MOCK_NOTIFICATIONS: readonly AppNotification[] = [
  {
    id: 101,
    type: 'URGENT_REQUEST_ALERT',
    title: 'Urgencia: persona bloqueada fuera de su casa, a 2 km',
    message: 'Solicitud urgente en tu zona de cobertura: Apertura de puerta.',
    quotationId: null,
    serviceRequestId: 901,
    conversationId: null,
    requestTitle: 'Apertura de puerta',
    professionalName: null,
    clientName: null,
    amount: null,
    isUrgent: true,
    urgencyDistanceKm: 2,
    readAt: null,
    createdAt: new Date(Date.now() - 7 * 60 * 1000).toISOString(), // hace 7 min
  },
  {
    id: 102,
    type: 'QUOTATION_ACCEPTED',
    title: 'José Carlos S. aceptó tu cotización de $80.000',
    message: 'Tu cotización para Cerradura rota fue aceptada.',
    quotationId: 301,
    serviceRequestId: 902,
    conversationId: null,
    requestTitle: 'Cerradura rota',
    professionalName: null,
    clientName: 'José Carlos S.',
    amount: 80000,
    isUrgent: false,
    readAt: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // hace 2 h
  },
  {
    id: 103,
    type: 'PAYMENT_RELEASED',
    title: 'Se liberó tu pago de $45.000',
    message: 'El pago por Cambio de cerradura ya fue acreditado en tu cuenta.',
    quotationId: 299,
    serviceRequestId: 903,
    conversationId: null,
    requestTitle: 'Cambio de cerradura',
    professionalName: null,
    clientName: null,
    amount: 45000,
    isUrgent: false,
    readAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // leída
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // hace 1 d
  },
];
