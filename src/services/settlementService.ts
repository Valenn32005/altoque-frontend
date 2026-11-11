import apiClient from './apiClient';
import { settlementMockService } from './settlementService.mock';
import {
  isPagedProfessionalSettlements,
  SETTLEMENT_ERROR_MESSAGES,
  SettlementApiError,
  isDirectChargeResult,
  type DirectChargeResult,
  type PagedProfessionalSettlementsResponse,
  type SettlementErrorCode,
} from '../types/settlement';
import { parseApiError } from '../utils/apiErrorBody';

export const PROFESSIONAL_SETTLEMENTS_BASE_PATH = '/api/v1/professionals/me/settlements';

export interface SettlementListParams {
  /** Página desde 0 (por defecto 0). */
  readonly page?: number;
  /** Tamaño de página (por defecto 10, máximo 50). */
  readonly size?: number;
}

export interface ISettlementService {
  /**
   * Liquidaciones del profesional autenticado, más recientes primero. Muestra
   * los importes y la comisión que informa el backend: nunca los calcula.
   * @throws SettlementApiError
   */
  listSettlements(params?: SettlementListParams): Promise<PagedProfessionalSettlementsResponse>;

  /**
   * Registra (o corrige) el monto que el profesional cobró por fuera de la plataforma por un trabajo
   * finalizado. El backend devuelve el neto de la plataforma y la suma total cobrada: no se calculan acá.
   * @throws SettlementApiError
   */
  registerDirectCharge(serviceRequestId: number, amount: number): Promise<DirectChargeResult>;
}

const KNOWN_CODES: ReadonlySet<string> = new Set<SettlementErrorCode>(
  Object.keys(SETTLEMENT_ERROR_MESSAGES) as SettlementErrorCode[],
);

function codeFromStatus(statusCode: number | undefined): SettlementErrorCode {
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

async function mapError(error: unknown): Promise<SettlementApiError> {
  if (error instanceof SettlementApiError) {
    return error;
  }

  const parsed = await parseApiError(error);
  if (parsed === null) {
    return new SettlementApiError(
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : SETTLEMENT_ERROR_MESSAGES.UNKNOWN,
      'UNKNOWN',
    );
  }

  if (parsed.isNetworkError) {
    return new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR', undefined, true);
  }

  const code: SettlementErrorCode =
    parsed.code !== undefined && KNOWN_CODES.has(parsed.code)
      ? (parsed.code as SettlementErrorCode)
      : codeFromStatus(parsed.statusCode);

  return new SettlementApiError(SETTLEMENT_ERROR_MESSAGES[code], code, parsed.statusCode);
}

export const settlementRealService: ISettlementService = {
  async listSettlements(params) {
    try {
      const response = await apiClient.get<PagedProfessionalSettlementsResponse>(
        PROFESSIONAL_SETTLEMENTS_BASE_PATH,
        { params: { page: params?.page ?? 0, size: params?.size ?? 10 } },
      );
      if (!isPagedProfessionalSettlements(response.data)) {
        throw new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },

  async registerDirectCharge(serviceRequestId, amount) {
    try {
      const response = await apiClient.put<unknown>(
        `/api/v1/professionals/me/service-requests/${serviceRequestId}/direct-charge`,
        { amount },
      );
      if (!isDirectChargeResult(response.data)) {
        throw new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
      }
      return response.data;
    } catch (error: unknown) {
      const mapped = await mapError(error);
      // Un 400 acá es de validación del monto (la paginación no interviene).
      if (mapped.code === 'VALIDATION_ERROR') {
        throw new SettlementApiError(
          SETTLEMENT_ERROR_MESSAGES.INVALID_AMOUNT,
          'INVALID_AMOUNT',
          mapped.statusCode,
        );
      }
      throw mapped;
    }
  },
};

export const settlementService: ISettlementService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true' ? settlementMockService : settlementRealService;
