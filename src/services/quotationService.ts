import axios from 'axios';
import apiClient from './apiClient';
import { quotationMockService } from './quotationService.mock';
import type { ApiErrorResponse } from '../types/clientProfile';
import type {
  CreateQuotationRequest,
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationDetail,
  QuotationErrorCode,
  QuotationResponse,
  QuotationStatus,
  QuotationSummary,
} from '../types/quotation';
import {
  isPagedProfessionalQuotationSummary,
  isProfessionalQuotationDetail,
  isQuotationResponse,
  isQuotationSummaryList,
  QUOTATION_ERROR_MESSAGES,
  QuotationApiError,
} from '../types/quotation';

export const QUOTATION_BASE_PATH = '/api/v1/professionals/me/service-requests';
export const PROFESSIONAL_QUOTATIONS_BASE_PATH =
  '/api/v1/professionals/me/quotations';
export const CLIENT_QUOTATION_BASE_PATH =
  '/api/v1/clients/me/service-requests';

export interface IQuotationService {
  /**
   * Envía un presupuesto a una solicitud activa.
   * @param requestId entero positivo
   * @throws QuotationApiError
   */
  submit(
    requestId: number,
    payload: CreateQuotationRequest,
  ): Promise<QuotationResponse>;

  /**
   * US 19C: lista los presupuestos recibidos para una solicitud propia del
   * Cliente, con la distancia congelada al envío.
   * @param requestId entero positivo
   * @throws QuotationApiError
   */
  listForRequest(requestId: number): Promise<readonly QuotationSummary[]>;

  /**
   * US 23: lista paginada de las cotizaciones enviadas por el profesional autenticado.
   */
  listMyQuotations(params?: {
    status?: QuotationStatus;
    page?: number;
    size?: number;
  }): Promise<PagedProfessionalQuotationSummary>;

  /**
   * US 23: detalle completo de una cotización del profesional autenticado.
   */
  getMyQuotationDetail(id: number): Promise<ProfessionalQuotationDetail>;
}

function mapStatusToCode(statusCode: number): QuotationErrorCode {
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
      return 'NOT_QUOTABLE';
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

function isDuplicateMessage(message: string): boolean {
  return /ya existe|ya enviaste|duplicad/i.test(message);
}

function mapConflict(
  message: string | null,
  statusCode: number,
  apiError: ApiErrorResponse | undefined,
): QuotationApiError {
  const code: QuotationErrorCode =
    message !== null && isDuplicateMessage(message) ? 'DUPLICATE' : 'NOT_QUOTABLE';

  return new QuotationApiError(
    message ?? QUOTATION_ERROR_MESSAGES[code],
    code,
    statusCode,
    false,
    apiError,
  );
}

function mapError(error: unknown): QuotationApiError {
  if (error instanceof QuotationApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const statusCode = error.response.status;
      const apiError = isApiErrorResponse(error.response.data)
        ? error.response.data
        : undefined;
      const message = getResponseMessage(error.response.data);

      if (statusCode === 409) {
        return mapConflict(message, statusCode, apiError);
      }

      const code = mapStatusToCode(statusCode);
      return new QuotationApiError(
        message ?? QUOTATION_ERROR_MESSAGES[code],
        code,
        statusCode,
        false,
        apiError,
      );
    }

    return new QuotationApiError(
      QUOTATION_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new QuotationApiError(error.message, 'UNKNOWN');
  }

  return new QuotationApiError(
    QUOTATION_ERROR_MESSAGES.UNKNOWN,
    'UNKNOWN',
  );
}

function assertValidRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new QuotationApiError(
      'El identificador de la solicitud debe ser un entero positivo.',
      'VALIDATION_ERROR',
      400,
    );
  }
}

function assertValidPayload(payload: CreateQuotationRequest): void {
  if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
    throw new QuotationApiError(
      'El costo debe ser mayor a cero',
      'VALIDATION_ERROR',
      400,
    );
  }

  if (
    !Number.isInteger(payload.estimatedMinutes) ||
    payload.estimatedMinutes <= 0
  ) {
    throw new QuotationApiError(
      'El tiempo estimado debe ser mayor a cero',
      'VALIDATION_ERROR',
      400,
    );
  }
}

export const quotationRealService: IQuotationService = {
  async submit(
    requestId: number,
    payload: CreateQuotationRequest,
  ): Promise<QuotationResponse> {
    assertValidRequestId(requestId);
    assertValidPayload(payload);

    try {
      const response = await apiClient.post<QuotationResponse>(
        `${QUOTATION_BASE_PATH}/${requestId}/quotations`,
        payload,
      );

      if (!isQuotationResponse(response.data)) {
        throw new QuotationApiError(
          QUOTATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async listForRequest(
    requestId: number,
  ): Promise<readonly QuotationSummary[]> {
    assertValidRequestId(requestId);

    try {
      const response = await apiClient.get<unknown>(
        `${CLIENT_QUOTATION_BASE_PATH}/${requestId}/quotations`,
      );

      if (!isQuotationSummaryList(response.data)) {
        throw new QuotationApiError(
          QUOTATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async listMyQuotations(params?: {
    status?: QuotationStatus;
    page?: number;
    size?: number;
  }): Promise<PagedProfessionalQuotationSummary> {
    try {
      const response = await apiClient.get<unknown>(
        PROFESSIONAL_QUOTATIONS_BASE_PATH,
        {
          params: {
            status: params?.status,
            page: params?.page,
            size: params?.size,
          },
        },
      );

      if (!isPagedProfessionalQuotationSummary(response.data)) {
        throw new QuotationApiError(
          QUOTATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async getMyQuotationDetail(
    id: number,
  ): Promise<ProfessionalQuotationDetail> {
    assertValidRequestId(id);

    try {
      const response = await apiClient.get<unknown>(
        `${PROFESSIONAL_QUOTATIONS_BASE_PATH}/${id}`,
      );

      if (!isProfessionalQuotationDetail(response.data)) {
        throw new QuotationApiError(
          QUOTATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const quotationService: IQuotationService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? quotationMockService
    : quotationRealService;
