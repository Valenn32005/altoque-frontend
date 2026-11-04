import axios from 'axios';
import apiClient from './apiClient';
import { professionalMockService } from './professionalService.mock';
import type { ApiErrorResponse } from '../types/clientProfile';
import type {
  ChangeProfessionalTradesRequest,
  CreateProfessionalSpecialtyRequest,
  CreateCredentialRequest,
  CredentialResponseDTO,
  ProfessionalProfile,
  ProfessionalProfileOwnResponse,
  Specialty,
  UpdateProfessionalLocationRequest,
  UpdateProfessionalProfileRequest,
} from '../types/professional';
import type { ScheduleSlot } from '../types/schedule';

export class ProfessionalApiError extends Error {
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
    this.name = 'ProfessionalApiError';
    this.statusCode = statusCode;
    this.apiError = apiError;
    this.isNetworkError = isNetworkError;
  }
}

function mapProfessionalError(err: unknown): never {
  if (axios.isAxiosError(err)) {
    if (err.response) {
      const status = err.response.status;
      let apiError: ApiErrorResponse | undefined;
      let message = `Error en la solicitud con código ${status}`;

      if (
        typeof err.response.data === 'object' &&
        err.response.data !== null &&
        !(err.response.data instanceof Blob)
      ) {
        apiError = err.response.data as ApiErrorResponse;
        if (apiError.message) {
          message = apiError.message;
        }
      }

      throw new ProfessionalApiError(message, status, apiError, false);
    }
    if (err.request) {
      throw new ProfessionalApiError(
        'Fallo de conexión de red al comunicarse con el servidor.',
        undefined,
        undefined,
        true,
      );
    }
    throw new ProfessionalApiError(err.message);
  }
  if (err instanceof Error) {
    throw new ProfessionalApiError(err.message);
  }
  throw new ProfessionalApiError('Ocurrió un error inesperado.');
}

export interface IProfessionalService {
  getProfessionalProfile(id: string): Promise<ProfessionalProfile>;
  getMyProfessionalProfile(): Promise<ProfessionalProfile>;
  getMyProfile(): Promise<ProfessionalProfileOwnResponse>;
  updateMyProfile(
    payload: UpdateProfessionalProfileRequest,
  ): Promise<ProfessionalProfileOwnResponse>;
  addMySpecialty(payload: CreateProfessionalSpecialtyRequest): Promise<Specialty>;
  /** Cambia la profesión exigiendo la nueva firma de la declaración jurada. */
  changeMyTrades(
    payload: ChangeProfessionalTradesRequest,
  ): Promise<ProfessionalProfileOwnResponse>;
  createCredential(payload: CreateCredentialRequest): Promise<CredentialResponseDTO>;
  updateCredential(
    credentialId: string,
    payload: CreateCredentialRequest,
  ): Promise<CredentialResponseDTO>;
  deleteCredential(credentialId: string): Promise<void>;
  uploadCredentialDocument(credentialId: string, file: File): Promise<CredentialResponseDTO>;
  getCredentialDocument(publicId: string, credentialId: string): Promise<Blob>;
  uploadMyProfilePhoto(file: File): Promise<ProfessionalProfileOwnResponse>;
  /** US 19A: agenda semanal del profesional autenticado. */
  getMySchedule(): Promise<ScheduleSlot[]>;
  updateMySchedule(slots: readonly ScheduleSlot[]): Promise<ScheduleSlot[]>;
  /** US 19B: reporta la última ubicación conocida del profesional. */
  updateMyLocation(payload: UpdateProfessionalLocationRequest): Promise<void>;
}

export const professionalServiceReal: IProfessionalService = {
  async getProfessionalProfile(id: string): Promise<ProfessionalProfile> {
    const response = await apiClient.get<ProfessionalProfile>(`/api/professionals/${id}`);
    return response.data;
  },

  async getMyProfessionalProfile(): Promise<ProfessionalProfile> {
    const response = await apiClient.get<ProfessionalProfile>('/api/v1/professionals/me/profile');
    return response.data;
  },

  async getMyProfile(): Promise<ProfessionalProfileOwnResponse> {
    try {
      const response = await apiClient.get<ProfessionalProfileOwnResponse>(
        '/api/v1/professionals/me/profile',
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async updateMyProfile(
    payload: UpdateProfessionalProfileRequest,
  ): Promise<ProfessionalProfileOwnResponse> {
    try {
      const response = await apiClient.patch<ProfessionalProfileOwnResponse>(
        '/api/v1/professionals/me/profile',
        payload,
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async addMySpecialty(payload: CreateProfessionalSpecialtyRequest): Promise<Specialty> {
    try {
      const response = await apiClient.post<Specialty>(
        '/api/v1/professionals/me/specialties',
        payload,
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async changeMyTrades(
    payload: ChangeProfessionalTradesRequest,
  ): Promise<ProfessionalProfileOwnResponse> {
    try {
      const response = await apiClient.put<ProfessionalProfileOwnResponse>(
        '/api/v1/professionals/me/trades',
        payload,
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async createCredential(
    payload: CreateCredentialRequest,
  ): Promise<CredentialResponseDTO> {    try {
      const response = await apiClient.post<CredentialResponseDTO>(
        '/api/v1/professionals/me/credentials',
        payload,
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async updateCredential(
    credentialId: string,
    payload: CreateCredentialRequest,
  ): Promise<CredentialResponseDTO> {
    try {
      const response = await apiClient.put<CredentialResponseDTO>(
        `/api/v1/professionals/me/credentials/${credentialId}`,
        payload,
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async deleteCredential(credentialId: string): Promise<void> {
    try {
      await apiClient.delete(`/api/v1/professionals/me/credentials/${credentialId}`);
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async uploadCredentialDocument(
    credentialId: string,
    file: File,
  ): Promise<CredentialResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiClient.post<CredentialResponseDTO>(
        `/api/v1/professionals/me/credentials/${credentialId}/document`,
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
      mapProfessionalError(err);
    }
  },

  async getCredentialDocument(
    publicId: string,
    credentialId: string,
  ): Promise<Blob> {
    try {
      const response = await apiClient.get<Blob>(
        `/api/v1/professionals/${publicId}/credentials/${credentialId}/document`,
        {
          responseType: 'blob',
        },
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  /**
   * Sube la foto de perfil del profesional como archivo de imagen.
   * El backend valida el archivo (JPG, JPEG, PNG o WEBP de hasta 5 MB), lo almacena
   * bajo `/media/**` y devuelve el perfil actualizado con la nueva URL.
   */
  async uploadMyProfilePhoto(file: File): Promise<ProfessionalProfileOwnResponse> {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiClient.post<ProfessionalProfileOwnResponse>(
        '/api/v1/professionals/me/profile/photo',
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
      mapProfessionalError(err);
    }
  },

  async getMySchedule(): Promise<ScheduleSlot[]> {
    try {
      const response = await apiClient.get<ScheduleSlot[]>(
        '/api/v1/professionals/me/schedule',
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async updateMySchedule(slots: readonly ScheduleSlot[]): Promise<ScheduleSlot[]> {
    try {
      const response = await apiClient.put<ScheduleSlot[]>(
        '/api/v1/professionals/me/schedule',
        { slots },
      );
      return response.data;
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },

  async updateMyLocation(payload: UpdateProfessionalLocationRequest): Promise<void> {
    try {
      await apiClient.post('/api/v1/professionals/me/location', payload);
    } catch (err: unknown) {
      mapProfessionalError(err);
    }
  },
};

export const professionalService: IProfessionalService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? professionalMockService
    : professionalServiceReal;
