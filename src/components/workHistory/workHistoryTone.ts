/** Identidad por rol del historial de trabajos: azul (profesional, por defecto) o verde (cliente). */
export type WorkHistoryTone = 'blue' | 'green';

/** Botón principal sólido de las pantallas del historial, según el rol. */
export const WORK_HISTORY_PRIMARY_BUTTON: Readonly<Record<WorkHistoryTone, string>> = {
  blue: 'bg-brand-blue hover:bg-blue-700',
  green: 'bg-brand-green hover:bg-brand-green-dark',
};
