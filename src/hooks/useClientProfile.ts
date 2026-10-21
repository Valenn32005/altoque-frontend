import { useCallback, useEffect, useState } from 'react';
import { clientProfileService, ClientProfileApiError } from '../services/clientProfile';
import type {
  ClientProfile,
  ClientProfileUIState,
  UseClientProfileOptions,
} from '../types/clientProfile';

export const ERROR_MESSAGES = {
  INVALID_ID: 'El identificador del cliente no tiene un formato válido.',
  UNAUTHORIZED: 'Debés iniciar sesión para ver el perfil del cliente.',
  FORBIDDEN:
    'Acceso exclusivo para profesionales. Esta información y sus reseñas no están disponibles para tu rol.',
  NOT_FOUND: 'El cliente solicitado no existe o no se encuentra disponible.',
  NETWORK_ERROR:
    'Error de conexión. Verificá tu conexión a internet o intentá nuevamente más tarde.',
  UNKNOWN: 'Ocurrió un error inesperado al cargar el perfil del cliente.',
} as const;

export const OWN_PROFILE_ERROR_MESSAGES = {
  ...ERROR_MESSAGES,
  UNAUTHORIZED: 'Debés iniciar sesión para ver tu perfil.',
  FORBIDDEN: 'No tenés permisos para ver tu perfil de cliente.',
  NOT_FOUND: 'No se encontró tu perfil de cliente.',
} as const;

export interface UseClientProfileReturn extends ClientProfileUIState {
  retry: () => void;
}

export function useClientProfile(
  clientId: string | undefined,
  options: UseClientProfileOptions = {},
): UseClientProfileReturn {
  const { authToken, useOwnProfile = false, autoFetch = true } = options;
  const messages = useOwnProfile ? OWN_PROFILE_ERROR_MESSAGES : ERROR_MESSAGES;

  const [state, setState] = useState<ClientProfileUIState>({
    isLoading: autoFetch && (useOwnProfile || Boolean(clientId?.trim())),
    data: null,
    errorType: null,
    errorMessage: null,
    statusCode: null,
  });

  const fetchProfile = useCallback(async () => {
    const trimmedId = clientId?.trim() ?? '';

    if (!useOwnProfile) {
      if (!trimmedId || !clientProfileService.isValidClientId(trimmedId)) {
        setState({
          isLoading: false,
          data: null,
          errorType: 'INVALID_ID',
          errorMessage: ERROR_MESSAGES.INVALID_ID,
          statusCode: 400,
        });
        return;
      }
    }

    setState({
      isLoading: true,
      data: null,
      errorType: null,
      errorMessage: null,
      statusCode: null,
    });

    try {
      const data: ClientProfile = useOwnProfile
        ? await clientProfileService.getMyClientProfile(authToken)
        : await clientProfileService.getClientProfile(trimmedId, authToken);
      setState({
        isLoading: false,
        data,
        errorType: null,
        errorMessage: null,
        statusCode: 200,
      });
    } catch (err: unknown) {
      if (err instanceof ClientProfileApiError) {
        if (err.isNetworkError) {
          setState({
            isLoading: false,
            data: null,
            errorType: 'NETWORK_ERROR',
            errorMessage: messages.NETWORK_ERROR,
            statusCode: null,
          });
          return;
        }

        switch (err.statusCode) {
          case 400:
            setState({
              isLoading: false,
              data: null,
              errorType: 'INVALID_ID',
              errorMessage: messages.INVALID_ID,
              statusCode: 400,
            });
            break;
          case 401:
            setState({
              isLoading: false,
              data: null,
              errorType: 'UNAUTHORIZED',
              errorMessage: messages.UNAUTHORIZED,
              statusCode: 401,
            });
            break;
          case 403:
            setState({
              isLoading: false,
              data: null,
              errorType: 'FORBIDDEN',
              errorMessage: messages.FORBIDDEN,
              statusCode: 403,
            });
            break;
          case 404:
            setState({
              isLoading: false,
              data: null,
              errorType: 'NOT_FOUND',
              errorMessage: messages.NOT_FOUND,
              statusCode: 404,
            });
            break;
          default:
            setState({
              isLoading: false,
              data: null,
              errorType: 'UNKNOWN',
              errorMessage: err.message || messages.UNKNOWN,
              statusCode: err.statusCode || 500,
            });
            break;
        }
      } else {
        setState({
          isLoading: false,
          data: null,
          errorType: 'UNKNOWN',
          errorMessage: messages.UNKNOWN,
          statusCode: 500,
        });
      }
    }
  }, [clientId, authToken, useOwnProfile, messages]);

  useEffect(() => {
    if (!autoFetch) {
      return;
    }
    void fetchProfile();
  }, [autoFetch, fetchProfile]);

  return { ...state, retry: fetchProfile };
}
