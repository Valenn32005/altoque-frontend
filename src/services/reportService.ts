/**
 * Servicio de Reportes de Usuario (US 35)
 *
 * Contrato de backend: specs/35-reporte-usuarios/contracts/backend-api-contracts.md
 */

import axios from 'axios';
import apiClient from './apiClient';
import type { CreateReportPayload, ReportSummaryResponse } from '../types/reports';

export type ReportErrorCode =
  | 'INVALID_REPORT_TARGET'
  | 'CANNOT_REPORT_SELF'
  | 'CANNOT_REPORT_ADMIN'
  | 'DESCRIPTION_REQUIRED_FOR_OTHER'
  | 'INVALID_IMAGE_FORMAT'
  | 'IMAGE_TOO_LARGE'
  | 'USER_NOT_FOUND'
  | 'REPORT_ALREADY_EXISTS'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export const REPORT_ERROR_MESSAGES: Record<ReportErrorCode, string> = {
  INVALID_REPORT_TARGET: 'No se especificó un destinatario válido para el reporte.',
  CANNOT_REPORT_SELF: 'No podés reportar tu propia cuenta.',
  CANNOT_REPORT_ADMIN: 'No es posible reportar a un administrador.',
  DESCRIPTION_REQUIRED_FOR_OTHER: 'La descripción es obligatoria cuando se selecciona "Otro motivo".',
  INVALID_IMAGE_FORMAT: 'Formato no válido. Solo se admiten archivos JPG, PNG o WEBP.',
  IMAGE_TOO_LARGE: 'Una de las imágenes supera el tamaño máximo permitido de 5 MB.',
  USER_NOT_FOUND: 'El usuario reportado no existe o fue dado de baja.',
  REPORT_ALREADY_EXISTS: 'Ya reportaste a este usuario.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para enviar este reporte.',
  NETWORK_ERROR: 'No fue posible conectar con el servidor. Revisá tu conexión a internet.',
  SERVER_ERROR: 'Ocurrió un error en el servidor. Por favor, intentá nuevamente más tarde.',
  UNKNOWN: 'Ocurrió un error inesperado al enviar el reporte. Por favor, intentá nuevamente.',
};

export class ReportApiError extends Error {
  readonly code: ReportErrorCode;
  readonly status?: number;
  readonly isNetworkError: boolean;

  constructor(message: string, code: ReportErrorCode, status?: number, isNetworkError = false) {
    super(message);
    this.name = 'ReportApiError';
    this.code = code;
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

function extractBackendCode(data: unknown): ReportErrorCode | null {
  if (typeof data !== 'object' || data === null || !('code' in data)) {
    return null;
  }

  const code = (data as { code?: unknown }).code;
  if (typeof code === 'string' && code in REPORT_ERROR_MESSAGES) {
    return code as ReportErrorCode;
  }

  return null;
}

function extractBackendMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return null;
  }

  const message = (data as { message?: unknown }).message;
  if (typeof message === 'string' && message.trim().length > 0) {
    return message;
  }

  return null;
}

function mapReportError(error: unknown): ReportApiError {
  if (error instanceof ReportApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      const backendCode = extractBackendCode(data);
      const backendMessage = extractBackendMessage(data);

      if (backendCode) {
        // En 409 REPORT_ALREADY_EXISTS priorizamos el mensaje exigido en español
        const message =
          backendCode === 'REPORT_ALREADY_EXISTS'
            ? REPORT_ERROR_MESSAGES.REPORT_ALREADY_EXISTS
            : backendMessage ?? REPORT_ERROR_MESSAGES[backendCode];

        return new ReportApiError(message, backendCode, status, false);
      }

      if (status === 401) {
        return new ReportApiError(REPORT_ERROR_MESSAGES.UNAUTHORIZED, 'UNAUTHORIZED', 401, false);
      }

      if (status === 403) {
        return new ReportApiError(REPORT_ERROR_MESSAGES.FORBIDDEN, 'FORBIDDEN', 403, false);
      }

      if (status >= 500) {
        return new ReportApiError(REPORT_ERROR_MESSAGES.SERVER_ERROR, 'SERVER_ERROR', status, false);
      }

      return new ReportApiError(backendMessage ?? REPORT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN', status, false);
    }

    return new ReportApiError(REPORT_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR', undefined, true);
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new ReportApiError(error.message, 'UNKNOWN');
  }

  return new ReportApiError(REPORT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

export function buildReportFormData(payload: CreateReportPayload): FormData {
  const formData = new FormData();

  if (payload.reportedClientId !== undefined && payload.reportedClientId !== null) {
    formData.append('reportedClientId', String(payload.reportedClientId));
  }

  if (payload.reportedProfessionalId !== undefined && payload.reportedProfessionalId !== null) {
    formData.append('reportedProfessionalId', payload.reportedProfessionalId);
  }

  payload.reasons.forEach((reason) => {
    formData.append('reasons', reason);
  });

  if (payload.description && payload.description.trim().length > 0) {
    formData.append('description', payload.description.trim());
  }

  if (payload.files && payload.files.length > 0) {
    payload.files.forEach((file) => {
      formData.append('files', file);
    });
  }

  return formData;
}

export interface ReportServiceContract {
  createReport(payload: CreateReportPayload): Promise<ReportSummaryResponse>;
}

export const reportService: ReportServiceContract = {
  async createReport(payload: CreateReportPayload): Promise<ReportSummaryResponse> {
    const formData = buildReportFormData(payload);

    try {
      const response = await apiClient.post<ReportSummaryResponse>('/api/v1/reports', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000,
      });

      return response.data;
    } catch (error: unknown) {
      throw mapReportError(error);
    }
  },
};
