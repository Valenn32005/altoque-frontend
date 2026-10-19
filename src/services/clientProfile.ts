import axios from 'axios';
import apiClient from './apiClient';
import type { ApiErrorResponse, ClientProfile } from '../types/clientProfile';

export class ClientProfileApiError extends Error {
  readonly statusCode?: number;
  readonly apiError?: ApiErrorResponse;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    statusCode?: number,
    apiError?: ApiErrorResponse,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'ClientProfileApiError';
    this.statusCode = statusCode;
    this.apiError = apiError;
    this.isNetworkError = isNetworkError;
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const clientProfileService = {
  isValidUuid(id: string): boolean {
    return UUID_REGEX.test(id.trim());
  },

  async getClientProfile(clientId: string, token?: string): Promise<ClientProfile> {
    const trimmedId = clientId ? clientId.trim() : '';

    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await apiClient.get<ClientProfile>(
        `/api/v1/clients/${trimmedId}/profile`,
        { headers },
      );
      return response.data;
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const status = err.response.status;
          const apiError = err.response.data as ApiErrorResponse;
          const message =
            apiError?.message || `Error en la solicitud con código ${status}`;
          throw new ClientProfileApiError(message, status, apiError, false);
        }
        if (err.request) {
          throw new ClientProfileApiError(
            'Fallo de conexión de red al comunicarse con el servidor.',
            undefined,
            undefined,
            true,
          );
        }
        throw new ClientProfileApiError(err.message);
      }
      if (err instanceof Error) {
        throw new ClientProfileApiError(err.message);
      }
      throw new ClientProfileApiError('Ocurrió un error inesperado.');
    }
  },
};
