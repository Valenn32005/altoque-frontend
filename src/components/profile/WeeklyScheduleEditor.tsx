import { Button } from '../ui/Button';
import {
  SCHEDULE_DAYS,
  type ScheduleDay,
  type ScheduleSlot,
} from '../../types/schedule';

export interface ScheduleSlotValidationError {
  readonly index: number;
  readonly message: string;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(time: string): number | null {
  if (!TIME_PATTERN.test(time)) {
    return null;
  }
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function overlaps(left: ScheduleSlot, right: ScheduleSlot): boolean {
  if (left.dayOfWeek !== right.dayOfWeek) {
    return false;
  }

  const leftStart = toMinutes(left.startTime);
  const leftEnd = toMinutes(left.endTime);
  const rightStart = toMinutes(right.startTime);
  const rightEnd = toMinutes(right.endTime);

  if (leftStart === null || leftEnd === null || rightStart === null || rightEnd === null) {
    return false;
  }

  // El fin de una franja puede coincidir con el inicio de la siguiente.
  return leftStart < rightEnd && rightStart < leftEnd;
}

/**
 * Valida las franjas de la agenda en el cliente (US 19A).
 * Devuelve un error por franja para poder señalarla en la UI.
 */
export function validateScheduleSlots(
  slots: readonly ScheduleSlot[],
): ScheduleSlotValidationError[] {
  const errors = new Map<number, string>();

  slots.forEach((slot, index) => {
    if (!slot.startTime || !slot.endTime) {
      errors.set(index, 'Completá la hora de inicio y de fin.');
      return;
    }

    const start = toMinutes(slot.startTime);
    const end = toMinutes(slot.endTime);
    if (start === null || end === null) {
      errors.set(index, 'Ingresá un horario válido en formato HH:mm.');
      return;
    }

    if (start >= end) {
      errors.set(index, 'La hora de inicio debe ser anterior a la hora de fin.');
    }
  });

  for (let i = 0; i < slots.length; i += 1) {
    for (let j = i + 1; j < slots.length; j += 1) {
      if (!overlaps(slots[i], slots[j])) {
        continue;
      }
      errors.set(
        i,
        errors.get(i) ?? 'Existen franjas horarias superpuestas para el día especificado.',
      );
      errors.set(
        j,
        errors.get(j) ?? 'Existen franjas horarias superpuestas para el día especificado.',
      );
    }
  }

  return Array.from(errors, ([index, message]) => ({ index, message })).sort(
    (left, right) => left.index - right.index,
  );
}

export function isScheduleValid(slots: readonly ScheduleSlot[]): boolean {
  return validateScheduleSlots(slots).length === 0;
}

function createDefaultSlot(): ScheduleSlot {
  return {
    dayOfWeek: 'MONDAY',
    startTime: '08:00',
    endTime: '17:00',
  };
}

export interface WeeklyScheduleEditorProps {
  readonly value: readonly ScheduleSlot[];
  readonly onChange: (slots: ScheduleSlot[]) => void;
  readonly disabled?: boolean;
  /** Mensaje externo (por ejemplo, error de guardado del backend). */
  readonly error?: string | null;
}

/**
 * Editor visual de la agenda semanal del profesional (US 19A).
 *
 * <p>Una lista vacía representa disponibilidad total 24/7. Cada franja usa
 * `input type="time"` y se valida en cliente que el inicio sea anterior al
 * fin y que no existan superposiciones para el mismo día.</p>
 */
export function WeeklyScheduleEditor({
  value,
  onChange,
  disabled = false,
  error = null,
}: WeeklyScheduleEditorProps) {
  const is24x7 = value.length === 0;
  const validationErrors = validateScheduleSlots(value);
  const errorByIndex = new Map(validationErrors.map((item) => [item.index, item.message]));

  const updateSlot = (index: number, patch: Partial<ScheduleSlot>) => {
    const next = value.map((slot, slotIndex) =>
      slotIndex === index ? { ...slot, ...patch } : slot,
    );
    onChange(next);
  };

  const removeSlot = (index: number) => {
    onChange(value.filter((_, slotIndex) => slotIndex !== index));
  };

  const addSlot = () => {
    onChange([...value, createDefaultSlot()]);
  };

  const toggle24x7 = (checked: boolean) => {
    onChange(checked ? [] : [createDefaultSlot()]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">
            Disponibilidad 24/7 (sin restricciones)
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Si la activás, no se aplican franjas horarias y podés recibir alertas a
            cualquier hora.
          </p>
        </div>
        <label className="relative inline-flex cursor-pointer items-center">
          <input
            type="checkbox"
            role="switch"
            aria-label="Disponibilidad 24/7 (sin restricciones)"
            checked={is24x7}
            disabled={disabled}
            onChange={(event) => toggle24x7(event.target.checked)}
            className="peer sr-only"
          />
          <span className="h-6 w-11 rounded-full bg-gray-200 transition-colors peer-checked:bg-blue-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 peer-focus:ring-offset-2 peer-disabled:opacity-50" />
          <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full border border-gray-300 bg-white transition-transform peer-checked:translate-x-5 peer-checked:border-white" />
          <span className="ml-3 text-sm font-medium text-gray-900">
            {is24x7 ? 'Activa' : 'Inactiva'}
          </span>
        </label>
      </div>

      {is24x7 ? (
        <p className="rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-sm text-blue-900">
          Tu agenda está vacía: se interpreta como disponibilidad total (24/7).
        </p>
      ) : (
        <div className="space-y-3">
          {value.map((slot, index) => {
            const rowError = errorByIndex.get(index);
            const startId = `schedule-start-${index}`;
            const endId = `schedule-end-${index}`;
            const dayId = `schedule-day-${index}`;

            return (
              <div
                key={index}
                className={`rounded-lg border p-3 ${
                  rowError ? 'border-red-300 bg-red-50/50' : 'border-gray-200 bg-white'
                }`}
              >
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                  <div className="flex flex-col gap-1">
                    <label htmlFor={dayId} className="text-xs font-medium text-gray-700">
                      Día
                    </label>
                    <select
                      id={dayId}
                      value={slot.dayOfWeek}
                      disabled={disabled}
                      onChange={(event) =>
                        updateSlot(index, {
                          dayOfWeek: event.target.value as ScheduleDay,
                        })
                      }
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:bg-gray-100"
                    >
                      {SCHEDULE_DAYS.map((day) => (
                        <option key={day.value} value={day.value}>
                          {day.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor={startId} className="text-xs font-medium text-gray-700">
                      Hora de inicio
                    </label>
                    <input
                      id={startId}
                      type="time"
                      value={slot.startTime}
                      disabled={disabled}
                      aria-invalid={rowError ? true : undefined}
                      onChange={(event) =>
                        updateSlot(index, { startTime: event.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:bg-gray-100"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor={endId} className="text-xs font-medium text-gray-700">
                      Hora de fin
                    </label>
                    <input
                      id={endId}
                      type="time"
                      value={slot.endTime}
                      disabled={disabled}
                      aria-invalid={rowError ? true : undefined}
                      onChange={(event) =>
                        updateSlot(index, { endTime: event.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:bg-gray-100"
                    />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={() => removeSlot(index)}
                    aria-label={`Quitar franja ${index + 1}`}
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    Quitar
                  </Button>
                </div>

                {rowError && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                    {rowError}
                  </p>
                )}
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={addSlot}
            disabled={disabled}
          >
            Agregar franja horaria
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
