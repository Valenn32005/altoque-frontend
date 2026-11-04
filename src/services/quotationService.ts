import axios from 'axios';
import apiClient from './apiClient';
import { quotationMockService } from './quotationService.mock';
import type { ApiErrorResponse } from '../types/clientProfile';
import type {
  AcceptQuotationResponse,
  CreateQuotationRequest,
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationDetail,
  QuotationErrorCode,
  QuotationResponse,
  QuotationSortBy,
  QuotationStatus,
  QuotationSummary,
  RecentClientQuotation,
  ServiceRequestQuotationsResponse,
} from '../types/quotation';
import {
  isAcceptQuotationResponse,
  isPagedProfessionalQuotationSummary,
  isProfessionalQuotationDetail,
  isQuotationResponse,
  isQuotationSummaryList,
  isServiceRequestQuotationsResponse,
  normalizeRecentClientQuotations,
  QUOTATION_ERROR_MESSAGES,
  QuotationApiError,
} from '../types/quotation';

export const QUOTATION_BASE_PATH = '/api/v1/professionals/me/service-requests';
export const PROFESSIONAL_QUOTATIONS_BASE_PATH =
  '/api/v1/professionals/me/quotations';
export const CLIENT_QUOTATION_BASE_PATH =
  '/api/v1/clients/me/service-requests';
export const CLIENT_RECENT_QUOTATIONS_PATH =
  '/api/v1/clients/me/quotations/recent';

export interface IQuotationService {
  /**
   * Envía una cotización a una solicitud activa.
   * @param requestId entero positivo
   * @throws QuotationApiError
   */
  submit(
    requestId: number,
    payload: CreateQuotationRequest,
  ): Promise<QuotationResponse>;

  /**
   * US 19C / US 08: lista los cotizaciones recibidos para una solicitud propia del
   * Cliente, con la distancia congelada al envío y soporte de orden/filtro.
   * @param requestId entero positivo
   * @param params filtros opcionales de status y sortBy
   * @throws QuotationApiError
   */
  listForRequest(
    requestId: number,
    params?: {
      status?: QuotationStatus;
      sortBy?: QuotationSortBy;
    },
  ): Promise<readonly QuotationSummary[]>;

  /**
   * US 08: consulta unificada de la solicitud y sus cotizaciones recibidas.
   */
  getServiceRequestQuotations(
    requestId: number,
    params?: {
      status?: QuotationStatus;
      sortBy?: QuotationSortBy;
    },
  ): Promise<ServiceRequestQuotationsResponse>;

  /**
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

  /**
   * US 9: acepta una cotización recibida y confirma la contratación.
   * Transacción atómica del backend: la cotización pasa a ACCEPTED, el resto
   * a REJECTED y la solicitud a HIRED; habilita el chat interno.
   * @param requestId entero positivo
   * @param quotationId entero positivo
   * @throws QuotationApiError
   */
  accept(
    requestId: number,
    quotationId: number,
  ): Promise<AcceptQuotationResponse>;

  /**
   * Obtiene las cotizaciones recientes recibidas por el cliente autenticado.
   * @param limit cantidad máxima opcional
   */
  getRecentClientQuotations(
    limit?: number,
  ): Promise<readonly RecentClientQuotation[]>;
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

function isAlreadyProcessedMessage(message: string): boolean {
  return /ya fue procesada|ya aceptada|ya rechazada/i.test(message);
}

function isRequestNotActiveMessage(message: string): boolean {
  return /contratada|completada|cancelada/i.test(message);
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

/**
 * US 9: mapea el conflicto 409 de la aceptación con mayor precisión que el
 * envío: la cotización ya procesada no es lo mismo que la solicitud cerrada.
 */
function mapAcceptError(error: unknown): QuotationApiError {
  const mapped = mapError(error);
  if (
    mapped.code === 'NOT_QUOTABLE' &&
    mapped.statusCode === 409 &&
    !mapped.isNetworkError
  ) {
    const message = mapped.message;
    const code: QuotationErrorCode = isAlreadyProcessedMessage(message)
      ? 'ALREADY_PROCESSED'
      : isRequestNotActiveMessage(message)
        ? 'REQUEST_NOT_ACTIVE'
        : 'NOT_QUOTABLE';
    return new QuotationApiError(message, code, mapped.statusCode, false, mapped.apiError);
  }
  return mapped;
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
  ): Promise<QuotationResponse> {    assertValidRequestId(requestId);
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
    params?: {
      status?: QuotationStatus;
      sortBy?: QuotationSortBy;
    },
  ): Promise<readonly QuotationSummary[]> {
    assertValidRequestId(requestId);

    try {
      const response = await apiClient.get<unknown>(
        `${CLIENT_QUOTATION_BASE_PATH}/${requestId}/quotations`,
        {
          params: {
            status: params?.status,
            sortBy: params?.sortBy,
          },
        },
      );

      if (isServiceRequestQuotationsResponse(response.data)) {
        return response.data.quotations;
      }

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

  async getServiceRequestQuotations(
    requestId: number,
    params?: {
      status?: QuotationStatus;
      sortBy?: QuotationSortBy;
    },
  ): Promise<ServiceRequestQuotationsResponse> {
    assertValidRequestId(requestId);

    try {
      const response = await apiClient.get<unknown>(
        `${CLIENT_QUOTATION_BASE_PATH}/${requestId}/quotations`,
        {
          params: {
            status: params?.status,
            sortBy: params?.sortBy,
          },
        },
      );

      if (isServiceRequestQuotationsResponse(response.data)) {
        return response.data;
      }

      if (isQuotationSummaryList(response.data)) {
        return {
          serviceRequest: {
            id: requestId,
            title: `Solicitud #${requestId}`,
            description: '',
            status: 'OPEN',
            serviceLocation: '',
            createdAt: new Date().toISOString(),
          },
          quotations: response.data,
        };
      }

      throw new QuotationApiError(
        QUOTATION_ERROR_MESSAGES.UNKNOWN,
        'UNKNOWN',
        response.status,
      );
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

  async accept(
    requestId: number,
    quotationId: number,
  ): Promise<AcceptQuotationResponse> {
    assertValidRequestId(requestId);
    assertValidRequestId(quotationId);

    try {
      const response = await apiClient.post<unknown>(
        `${CLIENT_QUOTATION_BASE_PATH}/${requestId}/quotations/${quotationId}/accept`,
      );

      if (!isAcceptQuotationResponse(response.data)) {
        throw new QuotationApiError(
          QUOTATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }

      return response.data;
    } catch (error: unknown) {
      throw mapAcceptError(error);
    }
  },

  async getRecentClientQuotations(
    limit?: number,
  ): Promise<readonly RecentClientQuotation[]> {
    try {
      const params = typeof limit === 'number' && limit > 0 ? { limit } : undefined;
      const response = await apiClient.get<unknown>(
        CLIENT_RECENT_QUOTATIONS_PATH,
        { params },
      );

      if (!Array.isArray(response.data)) {
        throw new QuotationApiError(
          QUOTATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }

      return normalizeRecentClientQuotations(response.data);
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const quotationService: IQuotationService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? quotationMockService
    : quotationRealService;
