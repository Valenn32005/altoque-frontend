import { SCHEDULE_DAYS, type ScheduleDay } from '../../types/schedule';

export const PHOTOS_HINT =
  'Opcional: hasta 5 fotos (.jpg, .png o .jpeg) con un peso total de hasta 30 MB. Podés agregarlas de a una, pegarlas con Ctrl+V o arrastrarlas a la zona de carga.';

/** US 4B (V116): ordena los días elegidos según el orden de la semana. */
export function sortScheduleDays(days: readonly ScheduleDay[]): readonly ScheduleDay[] {
  return SCHEDULE_DAYS.filter((option) => days.includes(option.value)).map(
    (option) => option.value,
  );
}
