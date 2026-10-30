/** Rutas principales compartidas por los flujos de autenticación y navegación. */
export const DASHBOARD_PATH = '/dashboard';

export const DISPONIBILIDAD_PATH = '/mi-disponibilidad';

/** Listado de solicitudes: resuelve por rol en `SolicitudesIndexPage`. */
export const PROFESSIONAL_SOLICITUDES_PATH = '/solicitudes';

export const professionalSolicitudDetailPath = (id: number): string =>
  `/solicitudes/${id}`;

/** US 19C: presupuestos recibidos por el Cliente para una solicitud propia. */
export const clientQuotationListPath = (id: number): string =>
  `/solicitudes/${id}/presupuestos`;

/** Vista pública de Términos y Condiciones. */
export const TERMS_AND_CONDITIONS_PATH = '/terminos-y-condiciones';

/** US 20: Vista de profesionales favoritos del cliente autenticado. */
export const FAVORITES_PATH = '/mis-favoritos';
