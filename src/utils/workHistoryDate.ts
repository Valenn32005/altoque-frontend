import type { DatePeriodFilter } from '../types/workHistory';

const MONTH_NAMES_CAPITALIZED = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const SHORT_MONTH_NAMES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

/**
 * Período sin límites: muestra el historial completo (valor por defecto).
 */
export function getAllPeriod(): DatePeriodFilter {
  return { type: 'all', label: 'Todos los trabajos' };
}

/**
 * Texto descriptivo del período activo para el panel lateral.
 */
export function describePeriod(period: DatePeriodFilter): string {
  return period.type === 'all'
    ? 'Mostrando todos los trabajos finalizados.'
    : `Mostrando del ${period.label}.`;
}

/**
 * Devuelve el primer y último día del mes en curso en formato YYYY-MM-DD y la etiqueta legible.
 */
export function getCurrentMonthPeriod(referenceDate: Date = new Date()): DatePeriodFilter {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth(); // 0..11

  const firstDay = 1;
  const lastDay = new Date(year, month + 1, 0).getDate();

  const pad = (n: number) => String(n).padStart(2, '0');
  const from = `${year}-${pad(month + 1)}-${pad(firstDay)}`;
  const to = `${year}-${pad(month + 1)}-${pad(lastDay)}`;
  const label = `${firstDay} ${SHORT_MONTH_NAMES[month]} – ${lastDay} ${SHORT_MONTH_NAMES[month]} ${year}`;

  return {
    type: 'current_month',
    from,
    to,
    label,
  };
}

/**
 * Nombre del mes y año capitalizado (ej. "Noviembre 2026").
 */
export function getMonthAndYearLabel(referenceDate: Date = new Date()): string {
  const month = referenceDate.getMonth();
  const year = referenceDate.getFullYear();
  return `${MONTH_NAMES_CAPITALIZED[month]} ${year}`;
}

/**
 * Formatea una fecha YYYY-MM-DD a formato amigable (ej: "13 nov 2026").
 */
export function formatWorkDate(dateString: string): string {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length !== 3) return dateString;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  if (month < 0 || month > 11) return dateString;
  return `${day} ${SHORT_MONTH_NAMES[month]} ${year}`;
}

/**
 * Formatea una fecha o texto a etiqueta de período "D mmm – D mmm AAAA".
 */
export function formatCustomPeriodLabel(from: string, to: string): string {
  const fParts = from.split('-');
  const tParts = to.split('-');
  if (fParts.length !== 3 || tParts.length !== 3) {
    return `${from} – ${to}`;
  }

  const fDay = parseInt(fParts[2], 10);
  const fMonth = parseInt(fParts[1], 10) - 1;

  const tDay = parseInt(tParts[2], 10);
  const tMonth = parseInt(tParts[1], 10) - 1;
  const tYear = tParts[0];

  return `${fDay} ${SHORT_MONTH_NAMES[fMonth]} – ${tDay} ${SHORT_MONTH_NAMES[tMonth]} ${tYear}`;
}

/**
 * Valida un rango personalizado de fechas (YYYY-MM-DD).
 */
export function validateDateRange(from: string, to: string): { isValid: boolean; error?: string } {
  if (!from || !to) {
    return { isValid: false, error: 'Ambas fechas son obligatorias.' };
  }
  const fromTime = new Date(from).getTime();
  const toTime = new Date(to).getTime();

  if (isNaN(fromTime) || isNaN(toTime)) {
    return { isValid: false, error: 'El formato de fecha es inválido.' };
  }

  if (fromTime > toTime) {
    return { isValid: false, error: 'La fecha "Desde" no puede ser posterior a la fecha "Hasta".' };
  }

  return { isValid: true };
}
