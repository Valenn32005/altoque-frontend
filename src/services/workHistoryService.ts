import apiClient from './apiClient';
import { workHistoryMockService } from './workHistoryService.mock';
import {
  isPagedProfessionalWorkHistory,
  isWorkFinancialSummary,
  WORK_HISTORY_ERROR_MESSAGES,
  WorkHistoryApiError,
  type PagedProfessionalWorkHistoryDTO,
  type WorkFinancialSummaryDTO,
  type WorkHistoryErrorCode,
  type WorkHistoryQueryParams,
} from '../types/workHistory';
import { parseApiError } from '../utils/apiErrorBody';

export const WORK_HISTORY_BASE_PATH = '/api/v1/professionals/me/service-requests/history';
export const WORK_FINANCIAL_SUMMARY_BASE_PATH = '/api/v1/professionals/me/service-requests';

export interface IWorkHistoryService {
  /**
   * Obtiene la lista paginada del historial de trabajos con filtros opcionales de estado y fecha.
   * @throws WorkHistoryApiError
   */
  getWorkHistory(params?: WorkHistoryQueryParams): Promise<PagedProfessionalWorkHistoryDTO>;

  /**
   * Obtiene el detalle financiero individual de un trabajo/servicio específico.
   * @throws WorkHistoryApiError
   */
  getFinancialSummary(serviceRequestId: number): Promise<WorkFinancialSummaryDTO>;
}

const KNOWN_CODES: ReadonlySet<string> = new Set<WorkHistoryErrorCode>(
  Object.keys(WORK_HISTORY_ERROR_MESSAGES) as WorkHistoryErrorCode[],
);

function codeFromStatus(statusCode: number | undefined): WorkHistoryErrorCode {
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

async function mapError(error: unknown): Promise<WorkHistoryApiError> {
  if (error instanceof WorkHistoryApiError) {
    return error;
  }

  const parsed = await parseApiError(error);
  if (parsed === null) {
    return new WorkHistoryApiError(
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : WORK_HISTORY_ERROR_MESSAGES.UNKNOWN,
      'UNKNOWN',
    );
  }

  if (parsed.isNetworkError) {
    return new WorkHistoryApiError(
      WORK_HISTORY_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  const code: WorkHistoryErrorCode =
    parsed.code !== undefined && KNOWN_CODES.has(parsed.code)
      ? (parsed.code as WorkHistoryErrorCode)
      : codeFromStatus(parsed.statusCode);

  return new WorkHistoryApiError(WORK_HISTORY_ERROR_MESSAGES[code], code, parsed.statusCode);
}

export const workHistoryRealService: IWorkHistoryService = {
  async getWorkHistory(params) {
    try {
      const response = await apiClient.get<PagedProfessionalWorkHistoryDTO>(
        WORK_HISTORY_BASE_PATH,
        {
          params: {
            page: params?.page ?? 0,
            size: params?.size ?? 20,
            status: params?.status,
            from: params?.from,
            to: params?.to,
          },
        },
      );
      if (!isPagedProfessionalWorkHistory(response.data)) {
        throw new WorkHistoryApiError(WORK_HISTORY_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },

  async getFinancialSummary(serviceRequestId) {
    try {
      const response = await apiClient.get<WorkFinancialSummaryDTO>(
        `${WORK_FINANCIAL_SUMMARY_BASE_PATH}/${serviceRequestId}/financial-summary`,
      );
      if (!isWorkFinancialSummary(response.data)) {
        throw new WorkHistoryApiError(WORK_HISTORY_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },
};

export const workHistoryService: IWorkHistoryService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? workHistoryMockService
    : workHistoryRealService;
