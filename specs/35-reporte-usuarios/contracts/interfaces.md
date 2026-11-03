# Interface Contracts: US 35 - Reporte de Usuarios y Moderación Administrativa

**Feature Directory**: `specs/35-reporte-usuarios`  
**Date**: 2026-11-03  
**Status**: Complete  

---

## 1. Servicios Frontend (`src/services/`)

### 1.1 `reportService.ts`

```typescript
import apiClient from './apiClient';
import type { CreateReportParams, ReportResponse } from '../types/reports';

export interface ReportServiceContract {
  /**
   * Envía un nuevo reporte contra un cliente o profesional con causas y evidencias.
   * `POST /api/v1/reports`
   */
  createReport(params: CreateReportParams): Promise<ReportResponse>;
}

export const reportService: ReportServiceContract = {
  async createReport(params: CreateReportParams): Promise<ReportResponse> {
    const formData = new FormData();

    if (params.target.type === 'client') {
      formData.append('reportedClientId', String(params.target.clientId));
    } else {
      formData.append('reportedProfessionalId', params.target.professionalId);
    }

    params.reasons.forEach((reason) => {
      formData.append('reasons', reason);
    });

    if (params.description && params.description.trim()) {
      formData.append('description', params.description.trim());
    }

    if (params.files && params.files.length > 0) {
      params.files.forEach((file) => {
        formData.append('files', file);
      });
    }

    const response = await apiClient.post<ReportResponse>('/api/v1/reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },
};
```

---

### 1.2 `adminService.ts`

```typescript
import apiClient from './apiClient';
import type {
  AdminDashboardSummary,
  AdminReportsPageResponse,
  AdminReportDetail,
  ApplySanctionRequest,
  SanctionResponse,
  RevokeSanctionResponse,
} from '../types/admin';
import type { ReportStatus } from '../types/reports';

export interface AdminServiceContract {
  getSummary(): Promise<AdminDashboardSummary>;
  getReports(status?: ReportStatus, page?: number, size?: number): Promise<AdminReportsPageResponse>;
  getReport(id: number): Promise<AdminReportDetail>;
  getEvidenceBlob(reportId: number, evidenceId: number): Promise<Blob>;
  updateReportStatus(id: number, status: 'REVISADO' | 'DESESTIMADO'): Promise<{ id: number; status: ReportStatus; updatedAt: string }>;
  applySanction(userId: number, request: ApplySanctionRequest): Promise<SanctionResponse>;
  revokeSanction(sanctionId: number): Promise<RevokeSanctionResponse>;
}

export const adminService: AdminServiceContract = {
  async getSummary(): Promise<AdminDashboardSummary> {
    const response = await apiClient.get<AdminDashboardSummary>('/api/v1/admin/dashboard/summary');
    return response.data;
  },

  async getReports(status?: ReportStatus, page = 0, size = 20): Promise<AdminReportsPageResponse> {
    const params = new URLSearchParams();
    if (status) {
      params.append('status', status);
    }
    params.append('page', String(page));
    params.append('size', String(size));

    const response = await apiClient.get<AdminReportsPageResponse>(`/api/v1/admin/reports?${params.toString()}`);
    return response.data;
  },

  async getReport(id: number): Promise<AdminReportDetail> {
    const response = await apiClient.get<AdminReportDetail>(`/api/v1/admin/reports/${id}`);
    return response.data;
  },

  async getEvidenceBlob(reportId: number, evidenceId: number): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/api/v1/admin/reports/${reportId}/evidences/${evidenceId}`,
      { responseType: 'blob' },
    );
    return response.data;
  },

  async updateReportStatus(id: number, status: 'REVISADO' | 'DESESTIMADO'): Promise<{ id: number; status: ReportStatus; updatedAt: string }> {
    const response = await apiClient.patch<{ id: number; status: ReportStatus; updatedAt: string }>(
      `/api/v1/admin/reports/${id}/status`,
      { status },
    );
    return response.data;
  },

  async applySanction(userId: number, request: ApplySanctionRequest): Promise<SanctionResponse> {
    const response = await apiClient.post<SanctionResponse>(
      `/api/v1/admin/users/${userId}/sanctions`,
      request,
    );
    return response.data;
  },

  async revokeSanction(sanctionId: number): Promise<RevokeSanctionResponse> {
    const response = await apiClient.post<RevokeSanctionResponse>(
      `/api/v1/admin/sanctions/${sanctionId}/revoke`,
    );
    return response.data;
  },
};
```

---

## 2. Interceptor de Sanciones en `src/services/apiClient.ts`

```typescript
/**
 * Evento global emitido cuando el servidor intercepta una petición de una cuenta sancionada.
 */
export const ACCOUNT_SANCTIONED_EVENT = 'al_toque:account_sanctioned';
export const SANCTION_NOTICE_STORAGE_KEY = 'al_toque_sanction_notice';

export interface AccountSanctionedEventDetail {
  code: 'ACCOUNT_BANNED' | 'ACCOUNT_RESTRICTED';
  message: string;
  endsAt?: string;
}

let isHandlingSanction = false;

export function notifyAccountSanctioned(detail: AccountSanctionedEventDetail): void {
  if (isHandlingSanction) {
    return;
  }
  isHandlingSanction = true;

  try {
    sessionStorage.setItem(SANCTION_NOTICE_STORAGE_KEY, JSON.stringify(detail));
  } catch {
    // SessionStorage no disponible
  }

  window.dispatchEvent(
    new CustomEvent<AccountSanctionedEventDetail>(ACCOUNT_SANCTIONED_EVENT, { detail }),
  );

  setTimeout(() => {
    isHandlingSanction = false;
  }, 2000);
}
```

---

## 3. Hooks Personalizados (`src/hooks/`)

### 3.1 `useReportUser` (`src/hooks/useReportUser.ts`)
```typescript
export interface UseReportUserResult {
  isOpen: boolean;
  isSubmitting: boolean;
  isSuccess: boolean;
  errorMessage: string | null;
  openModal: () => void;
  closeModal: () => void;
  submitReport: (params: Omit<CreateReportParams, 'target'>) => Promise<boolean>;
}
```

### 3.2 `useAdminEvidence` (`src/hooks/useAdminEvidence.ts`)
```typescript
export interface EvidenceItemState {
  blobUrl: string | null;
  isLoading: boolean;
  hasError: boolean;
}

export interface UseAdminEvidenceResult {
  evidenceStateMap: Record<number, EvidenceItemState>;
  activeFullscreenEvidence: { id: number; url: string; filename: string } | null;
  openFullscreen: (id: number, url: string, filename: string) => void;
  closeFullscreen: () => void;
  retryFetchEvidence: (evidenceId: number) => void;
}
```

---

## 4. Component Props

### 4.1 `ReportUserButton` (`src/components/reports/ReportUserButton.tsx`)
```typescript
export interface ReportUserButtonProps {
  target: ReportTarget;
  targetFullName: string;
  className?: string;
}
```

### 4.2 `ReportUserModal` (`src/components/reports/ReportUserModal.tsx`)
```typescript
export interface ReportUserModalProps {
  isOpen: boolean;
  target: ReportTarget;
  targetFullName: string;
  onClose: () => void;
}
```

### 4.3 `ApplySanctionModal` (`src/components/admin/ApplySanctionModal.tsx`)
```typescript
export interface ApplySanctionModalProps {
  isOpen: boolean;
  userId: number;
  userFullName: string;
  originReportId?: number;
  onClose: () => void;
  onSuccess: (sanction: SanctionResponse) => void;
}
```
