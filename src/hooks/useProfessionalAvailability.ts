import { useCallback, useEffect, useRef, useState } from 'react';
import { professionalService } from '../services/professionalService';
import type { UseProfessionalAvailabilityResult } from '../types/professional';

export const SUCCESS_ACTIVATION_MESSAGE =
  '¡Listo, te activaste para trabajos urgentes! Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad.';

/**
 * Hook para la gestión desacoplada de la disponibilidad operativa del profesional (US 21).
 * Implementa carga inicial, persistencia inmediata, prevención de concurrencia y rollback ante errores.
 */
export function useProfessionalAvailability(): UseProfessionalAvailabilityResult {
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const isUpdatingRef = useRef<boolean>(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchAvailability = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const profile = await professionalService.getMyProfile();
      if (!isMountedRef.current) return;
      setIsActive(Boolean(profile.acceptsUrgent));
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información de disponibilidad.';
      setErrorMessage(message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchAvailability();
  }, [fetchAvailability]);

  const toggleAvailability = useCallback(
    async (targetState?: boolean): Promise<boolean> => {
      if (isUpdatingRef.current) {
        return false;
      }

      const nextState = targetState !== undefined ? targetState : !isActive;
      const previousState = isActive;

      isUpdatingRef.current = true;
      setIsUpdating(true);
      setErrorMessage(null);

      try {
        const updatedProfile = await professionalService.updateMyProfile({
          accepts_urgent: nextState,
        });

        if (!isMountedRef.current) return true;

        const resolvedActive = Boolean(updatedProfile.acceptsUrgent);
        setIsActive(resolvedActive);

        if (resolvedActive) {
          setSuccessMessage(SUCCESS_ACTIVATION_MESSAGE);
        } else {
          setSuccessMessage(null);
        }

        return true;
      } catch (err: unknown) {
        if (!isMountedRef.current) return false;

        // Rollback visual
        setIsActive(previousState);
        const message =
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al actualizar la disponibilidad.';
        setErrorMessage(message);
        return false;
      } finally {
        isUpdatingRef.current = false;
        if (isMountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [isActive],
  );

  const dismissSuccessBanner = useCallback(() => {
    setSuccessMessage(null);
  }, []);

  return {
    isActive,
    isLoading,
    isUpdating,
    errorMessage,
    successMessage,
    toggleAvailability,
    dismissSuccessBanner,
    refetch: fetchAvailability,
  };
}
