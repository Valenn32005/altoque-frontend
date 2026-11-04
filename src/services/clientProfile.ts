import axios from 'axios';
import apiClient from './apiClient';
import { clientProfileMockService } from './clientProfile.mock';
import type {
  ApiErrorResponse,
  ClientProfile,
  UpdateClientProfileRequest,
} from '../types/clientProfile';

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

function mapClientProfileError(err: unknown): never {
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

export interface IClientProfileService {
  isValidClientId(id: string): boolean;
  getClientProfile(clientId: string, token?: string): Promise<ClientProfile>;
  getMyProfile(): Promise<ClientProfile>;
  getMyClientProfile(token?: string): Promise<ClientProfile>;
  updateMyProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile>;
  uploadMyProfilePhoto(file: File): Promise<ClientProfile>;
}

export const clientProfileServiceReal: IClientProfileService = {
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
      mapClientProfileError(err);
    }
  },

  async getMyClientProfile(_token?: string): Promise<ClientProfile> { // eslint-disable-line @typescript-eslint/no-unused-vars
    try {
      const response = await apiClient.get<ClientProfile>('/api/v1/clients/me/profile');
      return response.data;
    } catch (err: unknown) {
      mapClientProfileError(err);
    }
  },

  async getMyProfile(): Promise<ClientProfile> {
    try {
      const response = await apiClient.get<ClientProfile>('/api/v1/clients/me/profile');
      return response.data;
    } catch (err: unknown) {
      mapClientProfileError(err);
    }
  },

  async updateMyProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile> {
    try {
      const response = await apiClient.patch<ClientProfile>(
        '/api/v1/clients/me/profile',
        payload,
      );
      return response.data;
    } catch (err: unknown) {
      mapClientProfileError(err);
    }
  },

  /**
   * Sube la foto de perfil del cliente como archivo de imagen.
   * El backend valida el archivo (JPG, JPEG, PNG o WEBP de hasta 5 MB), lo almacena
   * bajo `/media/**` y devuelve el perfil actualizado con la nueva URL.
   */
  async uploadMyProfilePhoto(file: File): Promise<ClientProfile> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiClient.post<ClientProfile>(
        '/api/v1/clients/me/profile/photo',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000,
        },
      );
      return response.data;
    } catch (err: unknown) {
      mapClientProfileError(err);
    }
  },
};

export const clientProfileService: IClientProfileService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? clientProfileMockService
    : clientProfileServiceReal;
