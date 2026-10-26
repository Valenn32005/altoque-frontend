/**
 * Tipos compartidos de la agenda semanal del profesional (US 19A).
 * Los horarios viajan como cadenas `HH:mm`; el backend los deserializa a
 * `LocalTime`.
 */
export type ScheduleDay =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface ScheduleSlot {
  readonly dayOfWeek: ScheduleDay;
  readonly startTime: string;
  readonly endTime: string;
}

export interface ScheduleDayOption {
  readonly value: ScheduleDay;
  readonly label: string;
}

/** Orden y etiquetas es-AR de los días de la semana. */
export const SCHEDULE_DAYS: readonly ScheduleDayOption[] = [
  { value: 'MONDAY', label: 'Lunes' },
  { value: 'TUESDAY', label: 'Martes' },
  { value: 'WEDNESDAY', label: 'Miércoles' },
  { value: 'THURSDAY', label: 'Jueves' },
  { value: 'FRIDAY', label: 'Viernes' },
  { value: 'SATURDAY', label: 'Sábado' },
  { value: 'SUNDAY', label: 'Domingo' },
];

export function getScheduleDayLabel(day: ScheduleDay): string {
  return SCHEDULE_DAYS.find((option) => option.value === day)?.label ?? day;
}
