import axios from 'axios';
import apiClient from './apiClient';
import { portfolioMockService } from './portfolioService.mock';
import type { PortfolioItem } from '../types/professional';
import type {
  CreatePortfolioItemRequest,
  PortfolioErrorCode,
  UpdatePortfolioItemRequest,
} from '../types/portfolio';
import { PortfolioApiError } from '../types/portfolio';
import { isValidUuid } from '../utils/uuid';

const PORTFOLIO_BASE_PATH = '/api/v1/professionals/me/portfolio';

const DEFAULT_ERROR_MESSAGES: Record<PortfolioErrorCode, string> = {
  VALIDATION_ERROR: 'Error en la solicitud.',
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  FORBIDDEN: 'Esta sección es exclusiva para profesionales.',
  NOT_FOUND: 'El recurso solicitado no existe.',
  LIMIT_REACHED: 'Ya alcanzaste el límite de 5 fotos.',
  FILE_TOO_LARGE: 'El archivo supera los 5 MB.',
  INVALID_FORMAT: 'Formato no válido. Solo JPG, JPEG o PNG.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

export interface IPortfolioService {
  list(): Promise<readonly PortfolioItem[]>;
  create(input: CreatePortfolioItemRequest): Promise<PortfolioItem>;
  update(id: string, payload: UpdatePortfolioItemRequest): Promise<PortfolioItem>;
  remove(id: string): Promise<void>;
  reorder(itemIds: readonly string[]): Promise<readonly PortfolioItem[]>;
}

function mapStatusToCode(statusCode: number): PortfolioErrorCode {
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
      return 'LIMIT_REACHED';
    case 413:
      return 'FILE_TOO_LARGE';
    case 415:
      return 'INVALID_FORMAT';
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

function mapError(error: unknown): PortfolioApiError {
  if (error instanceof PortfolioApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const statusCode = error.response.status;
      const code = mapStatusToCode(statusCode);
      const message = getResponseMessage(error.response.data) ?? DEFAULT_ERROR_MESSAGES[code];

      return new PortfolioApiError(message, code, statusCode, false);
    }

    return new PortfolioApiError(
      DEFAULT_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new PortfolioApiError(error.message, 'UNKNOWN');
  }

  return new PortfolioApiError(DEFAULT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

function assertValidId(id: string): void {
  if (!isValidUuid(id)) {
    throw new PortfolioApiError(
      'El identificador de la foto no es válido.',
      'VALIDATION_ERROR',
    );
  }
}

function assertValidReorder(itemIds: readonly string[]): void {
  if (itemIds.some((id) => !isValidUuid(id)) || new Set(itemIds).size !== itemIds.length) {
    throw new PortfolioApiError(
      'El orden enviado no coincide con las fotos actuales.',
      'VALIDATION_ERROR',
    );
  }
}

export const portfolioServiceReal: IPortfolioService = {
  async list(): Promise<readonly PortfolioItem[]> {
    try {
      const response = await apiClient.get<PortfolioItem[]>(PORTFOLIO_BASE_PATH);
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async create(input: CreatePortfolioItemRequest): Promise<PortfolioItem> {
    const formData = new FormData();
    formData.append('file', input.file);

    if (input.title !== undefined && input.title !== null) {
      formData.append('title', input.title);
    }

    if (input.description !== undefined && input.description !== null) {
      formData.append('description', input.description);
    }

    try {
      const response = await apiClient.post<PortfolioItem>(PORTFOLIO_BASE_PATH, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000,
      });

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async update(id: string, payload: UpdatePortfolioItemRequest): Promise<PortfolioItem> {
    assertValidId(id);

    try {
      const response = await apiClient.patch<PortfolioItem>(
        `${PORTFOLIO_BASE_PATH}/${id}`,
        payload,
      );
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async remove(id: string): Promise<void> {
    assertValidId(id);

    try {
      await apiClient.delete<void>(`${PORTFOLIO_BASE_PATH}/${id}`);
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async reorder(itemIds: readonly string[]): Promise<readonly PortfolioItem[]> {
    assertValidReorder(itemIds);

    try {
      const response = await apiClient.put<PortfolioItem[]>(`${PORTFOLIO_BASE_PATH}/order`, {
        itemIds,
      });
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const portfolioService: IPortfolioService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? portfolioMockService
    : portfolioServiceReal;
