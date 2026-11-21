/** Modos del filtro del gráfico de volumen del panel de administración. */
export type VolumeFilterMode = 'MONTH' | 'YEAR' | 'RANGE';

export interface VolumeRange {
  /** `yyyy-MM-dd`. */
  readonly from: string;
  /** `yyyy-MM-dd`. */
  readonly to: string;
  /** `undefined` deja que el backend elija: por día hasta 62 días y por mes en rangos más largos. */
  readonly granularity?: 'DAY' | 'MONTH';
}

/** El backend rechaza períodos de más de 10 años. */
export const VOLUME_MAX_RANGE_DAYS = 3660;

const pad = (value: number) => String(value).padStart(2, '0');

/** `2026-11` → `{ 2026-11-01, 2026-11-30, DAY }`; `null` si el texto no es un mes válido. */
export function monthToRange(month: string): VolumeRange | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]);
  if (monthIndex < 1 || monthIndex > 12) return null;
  const lastDay = new Date(year, monthIndex, 0).getDate();
  return {
    from: `${match[1]}-${match[2]}-01`,
    to: `${match[1]}-${match[2]}-${pad(lastDay)}`,
    granularity: 'DAY',
  };
}

/** `2026` → `{ 2026-01-01, 2026-12-31, MONTH }`; `null` si el año no es válido. */
export function yearToRange(year: number): VolumeRange | null {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return null;
  return { from: `${year}-01-01`, to: `${year}-12-31`, granularity: 'MONTH' };
}

/** Rango libre: `null` si faltan fechas, están invertidas o superan el máximo. */
export function customRange(from: string, to: string): VolumeRange | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return null;
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  const days = Math.round((end - start) / 86_400_000) + 1;
  if (days > VOLUME_MAX_RANGE_DAYS) return null;
  return { from, to };
}

const MONTH_NAMES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

/** Etiqueta corta del eje X: `2026-11-05` → `5`, `2026-03` → `mar`. */
export function shortPeriodLabel(period: string): string {
  const parts = period.split('-');
  if (parts.length === 3) return String(Number(parts[2]));
  return MONTH_NAMES[Number(parts[1]) - 1] ?? period;
}

/** Etiqueta larga del tooltip: `2026-11-05` → `5 nov 2026`, `2026-03` → `mar 2026`. */
export function longPeriodLabel(period: string): string {
  const parts = period.split('-');
  if (parts.length === 3) {
    return `${Number(parts[2])} ${MONTH_NAMES[Number(parts[1]) - 1]} ${parts[0]}`;
  }
  return `${MONTH_NAMES[Number(parts[1]) - 1]} ${parts[0]}`;
}
