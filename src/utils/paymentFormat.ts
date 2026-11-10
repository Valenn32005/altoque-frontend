/**
 * Formato de importes y fechas del módulo de pagos (US 13).
 * Importes en es-AR con dos decimales (`$ 12.500,00`) y fechas en la zona
 * `America/Argentina/Buenos_Aires` con formato `dd/MM/yyyy HH:mm`, sin
 * depender de la zona horaria del navegador. El frontend nunca calcula la
 * comisión ni la ventana de liberación: solo presenta lo que informa el backend.
 */

/** Texto que se muestra cuando falta el dato o es inválido. */
export const EMPTY_VALUE = '—';

const BUENOS_AIRES_TIME_ZONE = 'America/Argentina/Buenos_Aires';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-AR', {
  timeZone: BUENOS_AIRES_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** `15000` → `$ 15.000,00`. Intl usa un espacio de no separación; se normaliza a un espacio común. */
export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) {
    return EMPTY_VALUE;
  }
  return currencyFormatter.format(amount).replace(/\u00a0/g, ' ');
}

/** ISO-8601 → `dd/MM/yyyy HH:mm` en hora de Buenos Aires. */
export function formatDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return EMPTY_VALUE;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return EMPTY_VALUE;
  }

  const parts = new Map(dateTimeFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.get('day')}/${parts.get('month')}/${parts.get('year')} ${parts.get('hour')}:${parts.get('minute')}`;
}

export interface RemainingRelease {
  readonly expired: boolean;
  readonly hours: number;
  readonly minutes: number;
  readonly totalMinutes: number;
}

/**
 * Tiempo restante hasta `releaseDueAt` (valor informado por el backend).
 * Devuelve null si la fecha falta o es inválida: nunca se inventa un plazo.
 */
export function getRemainingRelease(
  releaseDueAt: string | null | undefined,
  now: Date = new Date(),
): RemainingRelease | null {
  if (!releaseDueAt) {
    return null;
  }
  const due = new Date(releaseDueAt);
  if (Number.isNaN(due.getTime())) {
    return null;
  }

  const remainingMs = due.getTime() - now.getTime();
  if (remainingMs <= 0) {
    return { expired: true, hours: 0, minutes: 0, totalMinutes: 0 };
  }

  const totalMinutes = Math.floor(remainingMs / 60_000);
  return {
    expired: false,
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    totalMinutes,
  };
}

function plural(value: number, singular: string, pluralForm: string): string {
  return `${value} ${value === 1 ? singular : pluralForm}`;
}

/** Texto de la cuenta regresiva de la ventana de revisión; cadena vacía si no hay fecha válida. */
export function formatRemainingReleaseTime(
  releaseDueAt: string | null | undefined,
  now: Date = new Date(),
): string {
  const remaining = getRemainingRelease(releaseDueAt, now);
  if (remaining === null) {
    return '';
  }
  if (remaining.expired) {
    return 'La ventana de revisión ya venció';
  }
  if (remaining.totalMinutes < 1) {
    return 'Queda menos de 1 minuto';
  }

  const verb = remaining.hours === 0 && remaining.minutes === 1 ? 'Queda' : remaining.hours === 1 ? 'Queda' : 'Quedan';
  if (remaining.hours === 0) {
    return `${verb} ${plural(remaining.minutes, 'minuto', 'minutos')}`;
  }
  const hours = plural(remaining.hours, 'hora', 'horas');
  return remaining.minutes === 0
    ? `${verb} ${hours}`
    : `${verb} ${hours} y ${plural(remaining.minutes, 'minuto', 'minutos')}`;
}

/** Fracción decimal → porcentaje es-AR: `0.1` → `10 %`, `0.125` → `12,5 %`. */
export function formatPercent(fraction: number): string {
  if (!Number.isFinite(fraction)) {
    return EMPTY_VALUE;
  }
  const percent = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(fraction * 100);
  return `${percent} %`;
}
