/** Rutas principales compartidas por los flujos de autenticación y navegación. */
export const DASHBOARD_PATH = '/dashboard';

/** Edición de perfil. Los profesionales tienen pestañas: perfil, cuenta bancaria y disponibilidad. */
export const EDIT_PROFILE_PATH = '/mi-perfil/editar';

export type EditProfileTab = 'perfil' | 'cuenta-bancaria' | 'disponibilidad';

export const editProfileTabPath = (tab: EditProfileTab): string =>
  tab === 'perfil' ? EDIT_PROFILE_PATH : `${EDIT_PROFILE_PATH}?tab=${tab}`;

/** Rutas anteriores: redirigen a la pestaña correspondiente de editar perfil. */
export const LEGACY_DISPONIBILIDAD_PATH = '/mi-disponibilidad';
export const LEGACY_PROFESSIONAL_BANK_ACCOUNT_PATH = '/mi-cuenta-bancaria';

export const DISPONIBILIDAD_PATH = editProfileTabPath('disponibilidad');

/** Listado de solicitudes: resuelve por rol en `SolicitudesIndexPage`. */
export const PROFESSIONAL_SOLICITUDES_PATH = '/solicitudes';

/** US 37: creación de solicitud urgente (solo Cliente). */
export const NEW_URGENT_SOLICITUD_PATH = '/solicitudes/urgente';

/** US 37: listado de solicitudes del profesional con la pestaña "Urgentes" activa. */
export const PROFESSIONAL_URGENT_SOLICITUDES_PATH = '/solicitudes?filtro=urgentes';

/** Trabajos activos: del profesional (cotización aceptada) o del cliente (solicitud contratada). */
export const PROFESSIONAL_ACTIVE_JOBS_PATH = '/trabajos-activos';
export const ACTIVE_JOBS_PATH = PROFESSIONAL_ACTIVE_JOBS_PATH;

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

/** US 22: historial de trabajos del profesional (En curso / Completados). */
export const PROFESSIONAL_WORK_HISTORY_PATH = '/mis-trabajos';

/** US 22 (enmienda 2026-11-15): historial de trabajos terminados del cliente. */
export const CLIENT_WORK_HISTORY_PATH = '/mi-historial';

/** US 22: detalle de liquidación financiera de un servicio específico. */
export const professionalWorkSettlementPath = (serviceRequestId: number): string =>
  `${PROFESSIONAL_WORK_HISTORY_PATH}/${serviceRequestId}/liquidacion`;

/** US 13: cuenta bancaria vinculada del profesional. */
export const PROFESSIONAL_BANK_ACCOUNT_PATH = editProfileTabPath('cuenta-bancaria');

/** US 13: página de pago (checkout) de la contratación de una cotización. Solo rol CLIENT. */
export const clientCheckoutPath = (requestId: number, quotationId: number): string =>
  `/solicitudes/${requestId}/presupuestos/${quotationId}/pago`;

/** US 14: Inicio de reclamo o disputa sobre un servicio. */
export const clientInitiateClaimPath = (requestId: number): string =>
  `/solicitudes/${requestId}/reclamo`;

/** US 14: Detalle y seguimiento de un reclamo en curso. */
export const clientDisputeDetailPath = (
  requestId: number,
  disputeId: number,
): string => `/solicitudes/${requestId}/reclamos/${disputeId}`;

/** US 15: Notificación y detalle de reclamo para profesional. */
export const professionalDisputeDetailPath = (disputeId: number): string =>
  `/profesional/disputas/${disputeId}`;

/** US 15: Formulario para responder y presentar evidencias por profesional. */
export const professionalDisputeRespondPath = (disputeId: number): string =>
  `/profesional/disputas/${disputeId}/responder`;

/** US 15: Confirmación de descargo enviado. */
export const professionalDisputeConfirmationPath = (disputeId: number): string =>
  `/profesional/disputas/${disputeId}/confirmacion`;

/** US 30: Planes Premium y métricas exclusivas de Plan Max (layout de dashboard). */
export const PLANS_PATH = '/planes';
export const METRICS_PATH = '/metricas';
/** US 30: pasarela de pago de una suscripción (`?ciclo=MENSUAL|ANUAL`). */
export const planCheckoutPath = (planCode: string, cycle: 'MENSUAL' | 'ANUAL'): string =>
  `/planes/pagar/${planCode}?ciclo=${cycle}`;

/** Panel de administración: configuración global de la plataforma (comisión). */
export const ADMIN_SETTINGS_PATH = '/admin/configuracion';

/** Panel de administración: listado de reportes de usuarios. */
export const ADMIN_REPORTS_PATH = '/admin/reportes';

/** Panel de administración: bugs reportados por usuarios. */
export const ADMIN_BUGS_PATH = '/admin/bugs';

/** Panel de administración: reclamos entre clientes y profesionales. */
export const ADMIN_DISPUTES_PATH = '/admin/disputas';

/** Panel de administración: verificaciones de identidad pendientes de revisión. */
export const ADMIN_IDENTITY_PATH = '/admin/verificaciones';

/** US 34: verificación de identidad del Profesional (solo Profesional). */
export const IDENTITY_VERIFICATION_PATH = '/verificar-identidad';
