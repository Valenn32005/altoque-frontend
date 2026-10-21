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

function buildHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function requestProfile(path: string, token?: string): Promise<ClientProfile> {
  try {
    const response = await apiClient.get<ClientProfile>(path, {
      headers: buildHeaders(token),
    });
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
}

export const clientProfileService = {
  /**
   * El backend identifica a los usuarios con un BIGSERIAL (Long), por lo que
   * el clientId de la ruta debe ser un entero positivo.
   */
  isValidClientId(id: string): boolean {
    const trimmedId = id.trim();
    if (!/^\d+$/.test(trimmedId)) {
      return false;
    }
    const numericId = Number(trimmedId);
    return Number.isSafeInteger(numericId) && numericId > 0;
  },

  async getClientProfile(clientId: string, token?: string): Promise<ClientProfile> {
    const trimmedId = clientId ? clientId.trim() : '';
    return requestProfile(`/api/v1/clients/${trimmedId}/profile`, token);
  },

  async getMyClientProfile(token?: string): Promise<ClientProfile> {
    return requestProfile('/api/v1/clients/me/profile', token);
  },
};
