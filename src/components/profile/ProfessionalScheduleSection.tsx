import { useCallback, useEffect, useRef, useState } from 'react';
import {
  professionalService,
  type IProfessionalService,
} from '../../services/professionalService';
import type { ScheduleSlot } from '../../types/schedule';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import {
  isScheduleValid,
  WeeklyScheduleEditor,
} from './WeeklyScheduleEditor';

type ScheduleService = Pick<
  IProfessionalService,
  'getMySchedule' | 'updateMySchedule'
>;

export interface ProfessionalScheduleSectionProps {
  /** Permite inyectar el servicio en tests o composición. */
  readonly service?: ScheduleService;
}

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim().length > 0
    ? error.message
    : fallback;
}

/**
 * Sección de configuración de la agenda semanal (US 19A).
 * Carga la agenda vigente y la reemplaza atómicamente al guardar.
 */
export function ProfessionalScheduleSection({
  service = professionalService,
}: ProfessionalScheduleSectionProps) {
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSavingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadSchedule = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const loaded = await service.getMySchedule();
      if (!isMountedRef.current) {
        return;
      }
      setSlots([...loaded]);
    } catch (loadError: unknown) {
      if (!isMountedRef.current) {
        return;
      }
      setError(
        toErrorMessage(loadError, 'No pudimos cargar tu agenda semanal.'),
      );
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [service]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const handleChange = (nextSlots: ScheduleSlot[]) => {
    setSlots(nextSlots);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    if (isSavingRef.current) {
      return;
    }

    if (!isScheduleValid(slots)) {
      setError('Revisá las franjas horarias antes de guardar la agenda.');
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await service.updateMySchedule(slots);
      if (!isMountedRef.current) {
        return;
      }
      setSlots([...updated]);
      setSuccess('Agenda semanal guardada.');
    } catch (saveError: unknown) {
      if (!isMountedRef.current) {
        return;
      }
      setError(
        toErrorMessage(saveError, 'No pudimos guardar tu agenda semanal.'),
      );
    } finally {
      isSavingRef.current = false;
      if (isMountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  return (
    <section
      aria-labelledby="professional-schedule-title"
      className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="border-b border-gray-100 pb-4">
        <h2
          id="professional-schedule-title"
          className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl"
        >
          Agenda semanal
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Definí los días y horarios en los que querés recibir alertas de
          solicitudes urgentes. Sin franjas, la disponibilidad es 24/7.
        </p>
      </div>

      {error && (
        <div className="mt-4">
          <Alert variant="error" title="Error">
            {error}
          </Alert>
        </div>
      )}

      {success && (
        <div className="mt-4">
          <Alert variant="success" title="Éxito">
            {success}
          </Alert>
        </div>
      )}

      <div className="mt-5">
        {isLoading ? (
          <p role="status" className="text-sm text-gray-500">
            Cargando agenda semanal...
          </p>
        ) : (
          <WeeklyScheduleEditor
            value={slots}
            onChange={handleChange}
            disabled={isSaving}
          />
        )}
      </div>

      <div className="mt-5 flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="primary"
          isLoading={isSaving}
          disabled={isLoading || isSaving}
          onClick={handleSave}
          className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
        >
          {isSaving ? 'Guardando...' : 'Guardar agenda'}
        </Button>
      </div>
    </section>
  );
}
