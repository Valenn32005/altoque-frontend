/** Rutas principales compartidas por los flujos de autenticación y navegación. */
export const DASHBOARD_PATH = '/dashboard';

export const DISPONIBILIDAD_PATH = '/mi-disponibilidad';

/** Listado de solicitudes: resuelve por rol en `SolicitudesIndexPage`. */
export const PROFESSIONAL_SOLICITUDES_PATH = '/solicitudes';

/** US 23: listado de cotizaciones realizadas por el profesional autenticado. */
export const PROFESSIONAL_QUOTATIONS_PATH = '/mis-cotizaciones';

export const professionalSolicitudDetailPath = (id: number): string =>
  `/solicitudes/${id}`;

/** US 19C / US 08: presupuestos recibidos por el Cliente para una solicitud propia. */
export const clientQuotationListPath = (id: number): string =>
  `/solicitudes/${id}/presupuestos`;

/** US 08: vista detallada de una cotización recibida (pantalla 8.2). */
export const clientQuotationDetailPath = (
  requestId: number,
  quotationId: number,
): string => `/solicitudes/${requestId}/presupuestos?cotizacion=${quotationId}`;

/** Vista pública de Términos y Condiciones. */
export const TERMS_AND_CONDITIONS_PATH = '/terminos-y-condiciones';

/** US 20: Vista de profesionales favoritos del cliente autenticado. */
export const FAVORITES_PATH = '/mis-favoritos';

/** US 9: chat interno entre Cliente y Profesional contratado. */
export const CHAT_PATH = '/chat';

export const NOTIFICATIONS_PATH = '/notificaciones';

export const chatConversationPath = (conversationId: number): string =>
  `${CHAT_PATH}?conversation=${conversationId}`;

/** US 13: historial de pagos del cliente. */
export const CLIENT_PAYMENTS_PATH = '/mis-pagos';

/** US 13: detalle de un pago propio del cliente (incluye el comprobante). */
export const clientPaymentDetailPath = (paymentId: number): string =>
  `${CLIENT_PAYMENTS_PATH}/${paymentId}`;

/** US 13: liquidaciones del profesional (bruto, comisión, neto y estado de la transferencia). */
export const PROFESSIONAL_SETTLEMENTS_PATH = '/mis-liquidaciones';

/** US 13: cuenta bancaria vinculada del profesional. */
export const PROFESSIONAL_BANK_ACCOUNT_PATH = '/mi-cuenta-bancaria';

/** US 13: página de pago (checkout) de la contratación de una cotización. Solo rol CLIENT. */
export const clientCheckoutPath = (requestId: number, quotationId: number): string =>
  `/solicitudes/${requestId}/presupuestos/${quotationId}/pago`;
