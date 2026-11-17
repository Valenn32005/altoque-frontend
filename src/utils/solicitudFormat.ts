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

/**
 * Normaliza una zona compuesta por segmentos separados por coma y elimina
 * repeticiones (por ejemplo CABA como localidad y provincia a la vez).
 */
export function dedupeLocationSegments(value: string): string {
  const segments: string[] = [];
  const seen = new Set<string>();

  for (const rawSegment of value.split(',')) {
    const segment = rawSegment.trim().replace(/\s+/g, ' ');
    if (segment.length === 0) {
      continue;
    }

    const key = segment.toLowerCase();
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    segments.push(segment);
  }

  return segments.join(', ');
}

export function getSolicitudLocation(serviceLocation: string): string {
  if (isBlank(serviceLocation)) {
    return 'Zona no especificada';
  }

  return dedupeLocationSegments(serviceLocation) || 'Zona no especificada';
}

export function getSolicitudAvailability(availability: string): string {
  return isBlank(availability)
    ? 'Disponibilidad no especificada'
    : availability;
}

/** US 4B: etiqueta es-AR de una franja horaria del backend. */
export function getTimeSlotLabel(
  timeSlot: string | null | undefined,
): string | null {
  if (timeSlot === 'MORNING') return 'Mañana (8 a 12)';
  if (timeSlot === 'AFTERNOON') return 'Tarde (12 a 17)';
  if (timeSlot === 'EVENING') return 'Noche (17 a 21)';
  return null;
}

/**
 * US 4B: describe la disponibilidad preferente combinando fecha y franja;
 * devuelve null cuando la solicitud legada no registra datos estructurados.
 */
export function formatPreferredSchedule(
  preferredDate: string | null | undefined,
  preferredTimeSlot: string | null | undefined,
): string | null {
  const slotLabel = getTimeSlotLabel(preferredTimeSlot);
  if (!preferredDate && !slotLabel) {
    return null;
  }

  const dateLabel = preferredDate
    ? formatSolicitudDate(`${preferredDate}${preferredDate.length === 10 ? 'T12:00:00' : ''}`)
    : null;

  if (dateLabel && slotLabel) {
    return `${dateLabel} · ${slotLabel}`;
  }
  return dateLabel ?? slotLabel;
}

/**
 * Tiempo estimado de una cotización, que se guarda en minutos pero el
 * profesional lo ingresa en horas: se muestra en horas ("2 hs", "1 h 30 min").
 * Solo los días exactos se expresan en días.
 */
export function formatEstimatedTime(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return 'A convenir';
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} ${days === 1 ? 'día' : 'días'}`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} ${hours === 1 ? 'h' : 'hs'}` : `${hours} h ${rest} min`;
}
