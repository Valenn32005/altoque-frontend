import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { professionalService } from '../services/professionalService';
import { isValidUuid } from '../utils/uuid';
import type {
  ProfileFetchError,
  ProfessionalProfile,
  UseProfessionalProfileOptions,
  UseProfessionalProfileResult,
} from '../types/professional';

function mapFetchError(error: unknown): ProfileFetchError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 404) {
      return {
        type: 'NOT_FOUND',
        message: 'El profesional solicitado no existe o no está activo.',
        status,
      };
    }

    if (status !== undefined) {
      return {
        type: 'SERVER_ERROR',
        message: 'Ocurrió un error en el servidor al cargar el perfil.',
        status,
      };
    }

    return {
      type: 'NETWORK_ERROR',
      message: 'No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
    };
  }

  return {
    type: 'SERVER_ERROR',
    message: 'Ocurrió un error inesperado al cargar el perfil.',
  };
}

export function useProfessionalProfile(
  id: string | undefined,
  options: UseProfessionalProfileOptions = {},
): UseProfessionalProfileResult {
  const { autoFetch = true, useOwnProfile = false } = options;
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [isLoading, setIsLoading] = useState(autoFetch && (useOwnProfile || Boolean(id)));
  const [error, setError] = useState<ProfileFetchError | null>(null);

  const fetchProfile = useCallback(async (): Promise<void> => {
    if (!useOwnProfile && !isValidUuid(id)) {
      setProfile(null);
      setError({
        type: 'INVALID_UUID',
        message: 'El identificador del profesional no es válido.',
      });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = useOwnProfile
        ? await professionalService.getMyProfessionalProfile()
        : await professionalService.getProfessionalProfile(id as string);
      setProfile(data);
    } catch (fetchError) {
      setProfile(null);
      setError(mapFetchError(fetchError));
    } finally {
      setIsLoading(false);
    }
  }, [id, useOwnProfile]);

  useEffect(() => {
    if (!autoFetch) {
      return;
    }
    void fetchProfile();
  }, [autoFetch, fetchProfile]);

  return { profile, isLoading, error, refetch: fetchProfile };
}
