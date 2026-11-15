import apiClient from './apiClient';
import { clientWorkHistoryMockService } from './clientWorkHistoryService.mock';
import {
  isPagedClientWorkHistory,
  CLIENT_WORK_HISTORY_ERROR_MESSAGES,
  ClientWorkHistoryApiError,
  type PagedClientWorkHistoryDTO,
  type ClientWorkHistoryErrorCode,
  type ClientWorkHistoryQueryParams,
} from '../types/clientWorkHistory';
import { parseApiError } from '../utils/apiErrorBody';

export const CLIENT_WORK_HISTORY_BASE_PATH = '/api/v1/clients/me/service-requests/history';

export interface IClientWorkHistoryService {
  /**
   * Obtiene la lista paginada de trabajos terminados del cliente autenticado
   * con filtros opcionales de fecha (sin parámetro status: siempre COMPLETED).
   * @throws ClientWorkHistoryApiError
   */
  getWorkHistory(params?: ClientWorkHistoryQueryParams): Promise<PagedClientWorkHistoryDTO>;
}

const KNOWN_CODES: ReadonlySet<string> = new Set<ClientWorkHistoryErrorCode>(
  Object.keys(CLIENT_WORK_HISTORY_ERROR_MESSAGES) as ClientWorkHistoryErrorCode[],
);

function codeFromStatus(statusCode: number | undefined): ClientWorkHistoryErrorCode {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 404:
      return 'RESOURCE_NOT_FOUND';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    default:
      return statusCode !== undefined && statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

async function mapError(error: unknown): Promise<ClientWorkHistoryApiError> {
  if (error instanceof ClientWorkHistoryApiError) {
    return error;
  }

  const parsed = await parseApiError(error);
  if (parsed === null) {
    return new ClientWorkHistoryApiError(
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : CLIENT_WORK_HISTORY_ERROR_MESSAGES.UNKNOWN,
      'UNKNOWN',
    );
  }

  if (parsed.isNetworkError) {
    return new ClientWorkHistoryApiError(
      CLIENT_WORK_HISTORY_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  const code: ClientWorkHistoryErrorCode =
    parsed.code !== undefined && KNOWN_CODES.has(parsed.code)
      ? (parsed.code as ClientWorkHistoryErrorCode)
      : codeFromStatus(parsed.statusCode);

  return new ClientWorkHistoryApiError(
    CLIENT_WORK_HISTORY_ERROR_MESSAGES[code],
    code,
    parsed.statusCode,
  );
}

export const clientWorkHistoryRealService: IClientWorkHistoryService = {
  async getWorkHistory(params) {
    try {
      const response = await apiClient.get<PagedClientWorkHistoryDTO>(
        CLIENT_WORK_HISTORY_BASE_PATH,
        {
          params: {
            page: params?.page ?? 0,
            size: params?.size ?? 20,
            from: params?.from,
            to: params?.to,
          },
        },
      );
      if (!isPagedClientWorkHistory(response.data)) {
        throw new ClientWorkHistoryApiError(
          CLIENT_WORK_HISTORY_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },
};

export const clientWorkHistoryService: IClientWorkHistoryService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? clientWorkHistoryMockService
    : clientWorkHistoryRealService;
