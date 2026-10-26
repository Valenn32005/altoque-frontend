/**
 * Utilidades de presentación del panel de solicitudes del profesional.
 * Formato determinista (sin `Intl` para distancia) y fallbacks de texto.
 */

export const DISTANCE_FALLBACK = 'Distancia no disponible';
export const DATE_FALLBACK = 'Fecha no disponible';

function isBlank(value: string | null): boolean {
  return value === null || value.trim().length === 0;
}

/** `2.4 → "2,4 km"`, `3 → "3,0 km"`. No usa `Intl`. */
export function formatDistanceKm(distanceKm: number | null | undefined): string {
  if (
    distanceKm === null ||
    distanceKm === undefined ||
    !Number.isFinite(distanceKm) ||
    distanceKm < 0
  ) {
    return DISTANCE_FALLBACK;
  }

  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}

/** `2.4 → "A 2,4 km"`; usa el fallback cuando no hay distancia. */
export function formatDistanceBadge(
  distanceKm: number | null | undefined,
): string {
  const formatted = formatDistanceKm(distanceKm);
  return formatted === DISTANCE_FALLBACK ? formatted : `A ${formatted}`;
}

/** Formatea una fecha ISO-8601 como fecha absoluta local es-AR. */
export function formatSolicitudDate(isoDate: string): string {
  if (typeof isoDate !== 'string' || isoDate.trim().length === 0) {
    return DATE_FALLBACK;
  }

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return DATE_FALLBACK;
  }

  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/** Solo ids positivos, enteros y seguros; el resto devuelve `null`. */
export function parseSolicitudRouteId(
  raw: string | undefined,
): number | null {
  if (raw === undefined || !/^\d+$/.test(raw)) {
    return null;
  }

  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function getSolicitudTitle(title: string): string {
  return isBlank(title) ? 'Sin título' : title;
}

export function getSolicitudDescription(description: string): string {
  return isBlank(description) ? 'Sin descripción' : description;
}

export function getSolicitudTradeName(tradeName: string | null): string {
  return tradeName === null || tradeName.trim().length === 0
    ? 'Oficio no especificado'
    : tradeName;
}

export function getSolicitudLocation(serviceLocation: string): string {
  return isBlank(serviceLocation) ? 'Zona no especificada' : serviceLocation;
}

export function getSolicitudAvailability(availability: string): string {
  return isBlank(availability)
    ? 'Disponibilidad no especificada'
    : availability;
}
