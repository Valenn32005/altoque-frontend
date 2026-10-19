import { useCallback, useEffect, useState } from 'react';
import { clientProfileService, ClientProfileApiError } from '../services/clientProfile';
import type {
  ClientProfile,
  ClientProfileUIState,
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

export interface UseClientProfileReturn extends ClientProfileUIState {
  retry: () => void;
}

export function useClientProfile(
  clientId: string | undefined,
  authToken?: string,
): UseClientProfileReturn {
  const [state, setState] = useState<ClientProfileUIState>({
    isLoading: true,
    data: null,
    errorType: null,
    errorMessage: null,
    statusCode: null,
  });

  const fetchProfile = useCallback(async () => {
    if (!clientId || !clientId.trim()) {
      setState({
        isLoading: false,
        data: null,
        errorType: 'INVALID_ID',
        errorMessage: ERROR_MESSAGES.INVALID_ID,
        statusCode: 400,
      });
      return;
    }

    const trimmedId = clientId.trim();

    // Validación client-side de identificador numérico (Long del backend)
    if (!clientProfileService.isValidClientId(trimmedId)) {
      setState({
        isLoading: false,
        data: null,
        errorType: 'INVALID_ID',
        errorMessage: ERROR_MESSAGES.INVALID_ID,
        statusCode: 400,
      });
      return;
    }

    setState({
      isLoading: true,
      data: null,
      errorType: null,
      errorMessage: null,
      statusCode: null,
    });

    try {
      const data: ClientProfile = await clientProfileService.getClientProfile(
        trimmedId,
        authToken,
      );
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
            errorMessage: ERROR_MESSAGES.NETWORK_ERROR,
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
              errorMessage: ERROR_MESSAGES.INVALID_ID,
              statusCode: 400,
            });
            break;
          case 401:
            setState({
              isLoading: false,
              data: null,
              errorType: 'UNAUTHORIZED',
              errorMessage: ERROR_MESSAGES.UNAUTHORIZED,
              statusCode: 401,
            });
            break;
          case 403:
            setState({
              isLoading: false,
              data: null,
              errorType: 'FORBIDDEN',
              errorMessage: ERROR_MESSAGES.FORBIDDEN,
              statusCode: 403,
            });
            break;
          case 404:
            setState({
              isLoading: false,
              data: null,
              errorType: 'NOT_FOUND',
              errorMessage: ERROR_MESSAGES.NOT_FOUND,
              statusCode: 404,
            });
            break;
          default:
            setState({
              isLoading: false,
              data: null,
              errorType: 'UNKNOWN',
              errorMessage: err.message || ERROR_MESSAGES.UNKNOWN,
              statusCode: err.statusCode || 500,
            });
            break;
        }
      } else {
        setState({
          isLoading: false,
          data: null,
          errorType: 'UNKNOWN',
          errorMessage: ERROR_MESSAGES.UNKNOWN,
          statusCode: 500,
        });
      }
    }
  }, [clientId, authToken]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return { ...state, retry: fetchProfile };
}
