/**
 * Servicio del Panel de Administración y Moderación (US 35)
 *
 * Contrato de backend: specs/35-reporte-usuarios/contracts/backend-api-contracts.md
 */

import axios from 'axios';
import apiClient from './apiClient';
import type {
  AdminDashboardSummary,
  AdminTransactedVolume,
  AdminDisputeDetail,
  AdminIdentityDetail,
  AdminIdentityPageResponse,
  AdminIdentityStatus,
  AdminDisputeResolution,
  AdminDisputeStatus,
  AdminDisputesPageResponse,
  AdminReportDetail,
  AdminReportsPageResponse,
  ApplySanctionRequest,
  RevokeSanctionResponse,
  SanctionResponse,
  UpdateReportStatusRequest,
  UpdateReportStatusResponse,
  AdminReportedUserReport,
  BugReport,
  BugReportStatus,
  BugReportsPageResponse,
} from '../types/admin';
import type { ReportStatus } from '../types/reports';

export type AdminErrorCode =
  | 'CANNOT_SANCTION_SELF'
  | 'INVALID_SANCTION_DURATION'
  | 'CANNOT_SANCTION_ADMIN'
  | 'USER_NOT_FOUND'
  | 'SANCTION_NOT_FOUND'
  | 'INVALID_STATUS_TRANSITION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export const ADMIN_ERROR_MESSAGES: Record<AdminErrorCode, string> = {
  CANNOT_SANCTION_SELF: 'No podés sancionar tu propia cuenta.',
  INVALID_SANCTION_DURATION: 'La duración de la restricción debe ser mayor a 0.',
  CANNOT_SANCTION_ADMIN: 'No se puede sancionar a una cuenta con rol Administrador.',
  USER_NOT_FOUND: 'El usuario no fue encontrado.',
  SANCTION_NOT_FOUND: 'La sanción no existe o ya fue revocada.',
  INVALID_STATUS_TRANSITION: 'El reporte ya fue procesado y no puede modificarse.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso de administrador para realizar esta acción.',
  NOT_FOUND: 'El recurso solicitado no fue encontrado.',
  NETWORK_ERROR: 'No fue posible conectar con el servidor. Revisá tu conexión a internet.',
  SERVER_ERROR: 'Ocurrió un error en el servidor. Por favor, intentá nuevamente más tarde.',
  UNKNOWN: 'Ocurrió un error inesperado al procesar la solicitud administrativa.',
};

export class AdminApiError extends Error {
  readonly code: AdminErrorCode;
  readonly status?: number;
  readonly isNetworkError: boolean;

  constructor(message: string, code: AdminErrorCode, status?: number, isNetworkError = false) {
    super(message);
    this.name = 'AdminApiError';
    this.code = code;
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

function extractBackendCode(data: unknown): AdminErrorCode | null {
  if (typeof data !== 'object' || data === null || !('code' in data)) {
    return null;
  }

  const code = (data as { code?: unknown }).code;
  if (typeof code === 'string' && code in ADMIN_ERROR_MESSAGES) {
    return code as AdminErrorCode;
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

function mapAdminError(error: unknown): AdminApiError {
  if (error instanceof AdminApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      const backendCode = extractBackendCode(data);
      const backendMessage = extractBackendMessage(data);

      if (backendCode) {
        return new AdminApiError(
          backendMessage ?? ADMIN_ERROR_MESSAGES[backendCode],
          backendCode,
          status,
          false,
        );
      }

      if (status === 401) {
        return new AdminApiError(ADMIN_ERROR_MESSAGES.UNAUTHORIZED, 'UNAUTHORIZED', 401, false);
      }

      if (status === 403) {
        return new AdminApiError(ADMIN_ERROR_MESSAGES.FORBIDDEN, 'FORBIDDEN', 403, false);
      }

      if (status === 404) {
        return new AdminApiError(ADMIN_ERROR_MESSAGES.NOT_FOUND, 'NOT_FOUND', 404, false);
      }

      if (status >= 500) {
        return new AdminApiError(ADMIN_ERROR_MESSAGES.SERVER_ERROR, 'SERVER_ERROR', status, false);
      }

      return new AdminApiError(
        backendMessage ?? ADMIN_ERROR_MESSAGES.UNKNOWN,
        'UNKNOWN',
        status,
        false,
      );
    }

    return new AdminApiError(ADMIN_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR', undefined, true);
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new AdminApiError(error.message, 'UNKNOWN');
  }

  return new AdminApiError(ADMIN_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

export interface GetReportsParams {
  status?: ReportStatus;
  page?: number;
  size?: number;
}

export interface GetBugReportsParams {
  status?: BugReportStatus;
  page?: number;
  size?: number;
}

export interface GetDisputesParams {
  status?: AdminDisputeStatus;
  /** Solo los reclamos que esperan decisión del admin. */
  pending?: boolean;
  page?: number;
  size?: number;
}

export interface AdminServiceContract {
  getIdentityVerifications(params?: {
    status?: AdminIdentityStatus;
    page?: number;
    size?: number;
  }): Promise<AdminIdentityPageResponse>;
  getIdentityVerification(id: number): Promise<AdminIdentityDetail>;
  getIdentityImageBlob(id: number, kind: string): Promise<Blob>;
  resolveIdentityVerification(
    id: number,
    decision: 'APPROVED' | 'REJECTED',
    notes?: string,
  ): Promise<void>;
  getDisputes(params?: GetDisputesParams): Promise<AdminDisputesPageResponse>;
  getDispute(id: number): Promise<AdminDisputeDetail>;
  resolveDispute(
    id: number,
    resolution: AdminDisputeResolution,
    note?: string,
  ): Promise<AdminDisputeDetail>;
  getBugReports(params?: GetBugReportsParams): Promise<BugReportsPageResponse>;
  updateBugReportStatus(id: number, status: BugReportStatus): Promise<BugReport>;
  getBugScreenshotBlob(id: number): Promise<Blob>;
  getSummary(): Promise<AdminDashboardSummary>;
  getTransactedVolume(params: {
    from: string;
    to: string;
    granularity?: 'DAY' | 'MONTH';
  }): Promise<AdminTransactedVolume>;
  getReports(params?: GetReportsParams): Promise<AdminReportsPageResponse>;
  getActiveUserReports(userId: number): Promise<AdminReportedUserReport[]>;
  getReport(id: number): Promise<AdminReportDetail>;
  getEvidenceBlob(reportId: number, evidenceId: number): Promise<Blob>;
  updateReportStatus(id: number, status: UpdateReportStatusRequest['status']): Promise<UpdateReportStatusResponse>;
  applySanction(userId: number, request: ApplySanctionRequest): Promise<SanctionResponse>;
  revokeSanction(sanctionId: number): Promise<RevokeSanctionResponse>;
}

export const adminService: AdminServiceContract = {
  async getIdentityVerifications(params) {
    try {
      const response = await apiClient.get<AdminIdentityPageResponse>(
        '/api/v1/admin/identity-verifications',
        { params: { status: params?.status, page: params?.page, size: params?.size } },
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getIdentityVerification(id) {
    try {
      const response = await apiClient.get<AdminIdentityDetail>(
        `/api/v1/admin/identity-verifications/${id}`,
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getIdentityImageBlob(id, kind) {
    try {
      const response = await apiClient.get<Blob>(
        `/api/v1/admin/identity-verifications/${id}/images/${kind}`,
        { responseType: 'blob', timeout: 60000 },
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async resolveIdentityVerification(id, decision, notes) {
    try {
      await apiClient.patch(`/api/v1/admin/identity-verifications/${id}/resolution`, {
        decision,
        notes: notes?.trim() ? notes.trim() : null,
      });
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getDisputes(params?: GetDisputesParams): Promise<AdminDisputesPageResponse> {
    try {
      const response = await apiClient.get<AdminDisputesPageResponse>('/api/v1/admin/disputes', {
        params: {
          status: params?.status,
          pending: params?.pending ? true : undefined,
          page: params?.page,
          size: params?.size,
        },
      });
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getDispute(id: number): Promise<AdminDisputeDetail> {
    try {
      const response = await apiClient.get<AdminDisputeDetail>(`/api/v1/admin/disputes/${id}`);
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async resolveDispute(
    id: number,
    resolution: AdminDisputeResolution,
    note?: string,
  ): Promise<AdminDisputeDetail> {
    try {
      const response = await apiClient.post<AdminDisputeDetail>(
        `/api/v1/admin/disputes/${id}/resolve`,
        { resolution, note: note?.trim() ? note.trim() : null },
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getBugReports(params?: GetBugReportsParams): Promise<BugReportsPageResponse> {
    try {
      const response = await apiClient.get<BugReportsPageResponse>('/api/v1/admin/bug-reports', {
        params: { status: params?.status, page: params?.page, size: params?.size },
      });
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async updateBugReportStatus(id: number, status: BugReportStatus): Promise<BugReport> {
    try {
      const response = await apiClient.patch<BugReport>(`/api/v1/admin/bug-reports/${id}/status`, {
        status,
      });
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getBugScreenshotBlob(id: number): Promise<Blob> {
    try {
      const response = await apiClient.get<Blob>(`/api/v1/admin/bug-reports/${id}/screenshot`, {
        responseType: 'blob',
        timeout: 60000,
      });
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getActiveUserReports(userId: number): Promise<AdminReportedUserReport[]> {
    try {
      const response = await apiClient.get<AdminReportedUserReport[]>(`/api/v1/admin/reports/users/${userId}`);
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },
  async getSummary(): Promise<AdminDashboardSummary> {
    try {
      const response = await apiClient.get<AdminDashboardSummary>('/api/v1/admin/dashboard/summary');
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getTransactedVolume(params) {
    try {
      const response = await apiClient.get<AdminTransactedVolume>('/api/v1/admin/dashboard/volume', {
        params: { from: params.from, to: params.to, granularity: params.granularity },
      });
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getReports(params?: GetReportsParams): Promise<AdminReportsPageResponse> {
    try {
      const query = new URLSearchParams();
      if (params?.status) {
        query.append('status', params.status);
      }
      if (typeof params?.page === 'number') {
        query.append('page', String(params.page));
      }
      if (typeof params?.size === 'number') {
        query.append('size', String(params.size));
      }

      const queryString = query.toString();
      const endpoint = queryString ? `/api/v1/admin/reports?${queryString}` : '/api/v1/admin/reports';
      const response = await apiClient.get<AdminReportsPageResponse>(endpoint);

      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getReport(id: number): Promise<AdminReportDetail> {
    try {
      const response = await apiClient.get<AdminReportDetail>(`/api/v1/admin/reports/${id}`);
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async getEvidenceBlob(reportId: number, evidenceId: number): Promise<Blob> {
    try {
      const response = await apiClient.get<Blob>(
        `/api/v1/admin/reports/${reportId}/evidences/${evidenceId}`,
        {
          responseType: 'blob',
          timeout: 60000,
        },
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async updateReportStatus(
    id: number,
    status: UpdateReportStatusRequest['status'],
  ): Promise<UpdateReportStatusResponse> {
    try {
      const response = await apiClient.patch<UpdateReportStatusResponse>(
        `/api/v1/admin/reports/${id}/status`,
        { status },
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async applySanction(userId: number, request: ApplySanctionRequest): Promise<SanctionResponse> {
    try {
      const response = await apiClient.post<SanctionResponse>(
        `/api/v1/admin/users/${userId}/sanctions`,
        request,
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },

  async revokeSanction(sanctionId: number): Promise<RevokeSanctionResponse> {
    try {
      const response = await apiClient.post<RevokeSanctionResponse>(
        `/api/v1/admin/sanctions/${sanctionId}/revoke`,
      );
      return response.data;
    } catch (error: unknown) {
      throw mapAdminError(error);
    }
  },
};
