import axios from 'axios';
import apiClient from './apiClient';
import { professionalSolicitudMockService } from './professionalSolicitudService.mock';
import type { ApiErrorResponse } from '../types/clientProfile';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalServiceRequestPage,
  ProfessionalSolicitudErrorCode,
  ServiceCompletionResponse,
} from '../types/professionalSolicitud';
import {
  isServiceCompletionResponse,
  PROFESSIONAL_SOLICITUD_ERROR_MESSAGES,
  ProfessionalSolicitudApiError,
} from '../types/professionalSolicitud';

export const PROFESSIONAL_REQUESTS_PAGE_SIZE = 20;

export interface ProfessionalRequestFilters {
  readonly tradeCodes?: readonly string[];
  readonly maxDistanceKm?: number;
  readonly minClientRating?: number;
  /** US 37: devuelve solo las solicitudes urgentes. */
  readonly urgentOnly?: boolean;
}

const PROFESSIONAL_REQUESTS_BASE_PATH = '/api/v1/professionals/me/service-requests';

export interface IProfessionalSolicitudService {
  /**
   * @param page base 0
   * @param size 1..50
   * @throws ProfessionalSolicitudApiError
   */
  list(page: number, size: number, filters?: ProfessionalRequestFilters): Promise<ProfessionalServiceRequestPage>;

  /**
   * Ofertas directas que clientes enviaron al profesional. No forman parte de `list`.
   * @throws ProfessionalSolicitudApiError
   */
  listDirectOffers(page: number, size: number): Promise<ProfessionalServiceRequestPage>;

  /**
   * @param id entero positivo
   * @throws ProfessionalSolicitudApiError
   */
  getById(id: number): Promise<ProfessionalServiceRequestDetail>;

  /**
   * US 11: marca un trabajo asignado como finalizado validando el código de
   * confirmación que entregó el cliente.
   * @param id entero positivo
   * @param confirmationCode exactamente 6 dígitos
   * @throws ProfessionalSolicitudApiError
   */
  complete(
    id: number,
    confirmationCode: string,
  ): Promise<ServiceCompletionResponse>;
}

function mapStatusToCode(statusCode: number): ProfessionalSolicitudErrorCode {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'COVERAGE_NOT_CONFIGURED';
    default:
      return statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

function getResponseMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return null;
  }

  const message = (data as { message?: unknown }).message;
  if (typeof message !== 'string' || message.trim().length === 0) {
    return null;
  }

  return message;
}

function isApiErrorResponse(data: unknown): data is ApiErrorResponse {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.timestamp === 'string' &&
    typeof candidate.status === 'number' &&
    typeof candidate.error === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.path === 'string'
  );
}

function mapError(error: unknown): ProfessionalSolicitudApiError {
  if (error instanceof ProfessionalSolicitudApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const statusCode = error.response.status;
      const code = mapStatusToCode(statusCode);
      const apiError = isApiErrorResponse(error.response.data)
        ? error.response.data
        : undefined;
      const message =
        getResponseMessage(error.response.data) ??
        PROFESSIONAL_SOLICITUD_ERROR_MESSAGES[code];

      return new ProfessionalSolicitudApiError(
        message,
        code,
        statusCode,
        false,
        apiError,
      );
    }

    return new ProfessionalSolicitudApiError(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new ProfessionalSolicitudApiError(error.message, 'UNKNOWN');
  }

  return new ProfessionalSolicitudApiError(
    PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
    'UNKNOWN',
  );
}

/**
 * US 11: en la finalización, un 400 siempre es un código inválido y un 409
 * siempre indica que el trabajo ya no es finalizable. No se reutiliza el
 * mapeo del listado, donde 409 significa cobertura sin configurar.
 */
function mapCompleteError(error: unknown): ProfessionalSolicitudApiError {
  if (error instanceof ProfessionalSolicitudApiError) {
    return error;
  }

  if (axios.isAxiosError(error) && error.response) {
    const statusCode = error.response.status;
    const apiError = isApiErrorResponse(error.response.data)
      ? error.response.data
      : undefined;
    const message = getResponseMessage(error.response.data);

    if (statusCode === 400) {
      return new ProfessionalSolicitudApiError(
        message ??
          PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.INVALID_CONFIRMATION_CODE,
        'INVALID_CONFIRMATION_CODE',
        statusCode,
        false,
        apiError,
      );
    }

    // Demasiados intentos fallidos: el backend bloquea la finalización unos minutos.
    if (statusCode === 429) {
      return new ProfessionalSolicitudApiError(
        message ??
          'Superaste el máximo de intentos del código. Probá de nuevo en unos minutos.',
        'INVALID_CONFIRMATION_CODE',
        statusCode,
        false,
        apiError,
      );
    }

    if (statusCode === 409) {
      return new ProfessionalSolicitudApiError(
        message ?? PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.SERVICE_NOT_COMPLETABLE,
        'SERVICE_NOT_COMPLETABLE',
        statusCode,
        false,
        apiError,
      );
    }
  }

  return mapError(error);
}

function assertValidRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new ProfessionalSolicitudApiError(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.VALIDATION_ERROR,
      'VALIDATION_ERROR',
    );
  }
}

export const professionalSolicitudRealService: IProfessionalSolicitudService =
  {
    async list(
      page: number,
      size: number,
      filters?: ProfessionalRequestFilters,
    ): Promise<ProfessionalServiceRequestPage> {
      try {
        const response = await apiClient.get<ProfessionalServiceRequestPage>(
          PROFESSIONAL_REQUESTS_BASE_PATH,
          {
            params: {
              page,
              size,
              ...filters,
              ...(filters?.tradeCodes !== undefined
                ? { tradeCodes: filters.tradeCodes.length === 0 ? '' : filters.tradeCodes }
                : {}),
            },
            paramsSerializer: { indexes: null },
          },
        );
        return response.data;
      } catch (error: unknown) {
        throw mapError(error);
      }
    },

    async listDirectOffers(
      page: number,
      size: number,
    ): Promise<ProfessionalServiceRequestPage> {
      try {
        const response = await apiClient.get<ProfessionalServiceRequestPage>(
          `${PROFESSIONAL_REQUESTS_BASE_PATH}/direct-offers`,
          { params: { page, size } },
        );
        return response.data;
      } catch (error: unknown) {
        throw mapError(error);
      }
    },

    async getById(id: number): Promise<ProfessionalServiceRequestDetail> {
      assertValidRequestId(id);

      try {
        const response =
          await apiClient.get<ProfessionalServiceRequestDetail>(
            `${PROFESSIONAL_REQUESTS_BASE_PATH}/${id}`,
          );
        return response.data;
      } catch (error: unknown) {
        throw mapError(error);
      }
    },

    async complete(
      id: number,
      confirmationCode: string,
    ): Promise<ServiceCompletionResponse> {
      assertValidRequestId(id);

      const normalizedCode = confirmationCode.trim();
      if (!/^\d{6}$/.test(normalizedCode)) {
        throw new ProfessionalSolicitudApiError(
          'El código de confirmación debe tener exactamente 6 dígitos.',
          'VALIDATION_ERROR',
          400,
        );
      }

      try {
        const response = await apiClient.post<unknown>(
          `${PROFESSIONAL_REQUESTS_BASE_PATH}/${id}/complete`,
          { confirmationCode: normalizedCode },
        );

        if (!isServiceCompletionResponse(response.data)) {
          throw new ProfessionalSolicitudApiError(
            PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
            'UNKNOWN',
            response.status,
          );
        }

        return response.data;
      } catch (error: unknown) {
        throw mapCompleteError(error);
      }
    },
  };

export const professionalSolicitudService: IProfessionalSolicitudService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? professionalSolicitudMockService
    : professionalSolicitudRealService;
