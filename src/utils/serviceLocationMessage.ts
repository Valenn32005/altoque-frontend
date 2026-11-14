/**
 * Mensaje automático con la ubicación del servicio que el cliente envía al profesional
 * al abrirse el chat (cuando se acepta y paga una cotización).
 */
export interface ServiceLocationSource {
  readonly serviceAddressNormalized?: string | null;
  /** Texto de ubicación del encabezado de cotizaciones (respaldo si no hay dirección normalizada). */
  readonly serviceLocation?: string | null;
  readonly serviceLocationNotes?: string | null;
  readonly serviceLatitude?: number | null;
  readonly serviceLongitude?: number | null;
}

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function hasCoordinates(source: ServiceLocationSource): boolean {
  return (
    typeof source.serviceLatitude === 'number' &&
    typeof source.serviceLongitude === 'number' &&
    Number.isFinite(source.serviceLatitude) &&
    Number.isFinite(source.serviceLongitude)
  );
}

/** Enlace de Google Maps: por coordenadas si existen; si no, por búsqueda de la dirección. */
export function buildGoogleMapsUrl(source: ServiceLocationSource): string | null {
  const base = 'https://www.google.com/maps/search/?api=1&query=';
  if (hasCoordinates(source)) {
    return `${base}${source.serviceLatitude},${source.serviceLongitude}`;
  }
  const address = clean(source.serviceAddressNormalized) ?? clean(source.serviceLocation);
  return address !== null ? `${base}${encodeURIComponent(address)}` : null;
}

/** Texto del mensaje o `null` si la solicitud no tiene dirección ni coordenadas. */
export function buildServiceLocationMessage(source: ServiceLocationSource): string | null {
  const address = clean(source.serviceAddressNormalized) ?? clean(source.serviceLocation);
  const url = buildGoogleMapsUrl(source);
  if (address === null && url === null) {
    return null;
  }
  const lines = ['Hola, esta es la dirección del servicio:'];
  if (address !== null) {
    lines.push(address);
  }
  const notes = clean(source.serviceLocationNotes);
  if (notes !== null) {
    lines.push(`Aclaraciones: ${notes}`);
  }
  if (url !== null) {
    lines.push(`Ver en Google Maps: ${url}`);
  }
  return lines.join('\n');
}
