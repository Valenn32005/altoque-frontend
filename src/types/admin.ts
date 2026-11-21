/**
 * Tipos y DTOs para el Panel de Administración y Moderación (US 35)
 *
 * Contrato de backend: specs/35-reporte-usuarios/contracts/backend-api-contracts.md
 */

import type { ReportReason, ReportStatus } from './reports';

/** Resumen de métricas operativas del panel (`GET /api/v1/admin/dashboard/summary`). */
export interface AdminDashboardSummary {
  totalClients: number;
  totalProfessionals: number;
  pendingReports: number;
  publishedRequests: number;
  completedJobs: number;
  /** Volumen bruto transaccionado (ARS), excluye pagos reembolsados. */
  transactedVolume: number;
  /** Problemas reportados en estado PENDIENTE; ausente en backends anteriores. */
  pendingBugReports?: number;
  /** Reclamos que esperan decisión del admin; ausente en backends anteriores. */
  pendingDisputes?: number;
  /** Verificaciones de identidad que esperan revisión; ausente en backends anteriores. */
  pendingIdentityVerifications?: number;
}

/** Punto del gráfico de volumen: `period` es `yyyy-MM-dd` (por día) o `yyyy-MM` (por mes). */
export interface AdminVolumePoint {
  period: string;
  amount: number;
}

/** Volumen transaccionado por período (`GET /api/v1/admin/dashboard/volume`). */
export interface AdminTransactedVolume {
  from: string;
  to: string;
  granularity: 'DAY' | 'MONTH';
  total: number;
  points: AdminVolumePoint[];
}

/** Estados de resolución de un bug reportado. */
export type BugReportStatus = 'PENDIENTE' | 'EN_REVISION' | 'RESUELTO';

/** Bug reportado por un usuario (`GET /api/v1/admin/bug-reports`). */
export interface BugReport {
  id: number;
  description: string;
  status: BugReportStatus;
  createdAt: string;
  hasScreenshot: boolean;
  reporterId: number;
  reporterName: string;
  reporterEmail: string;
}

export interface BugReportsPageResponse {
  content: BugReport[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Información de usuario en el listado de reportes. */
export interface AdminReportUserSummary {
  id: number;
  fullName: string;
  email: string;
  role?: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
  professionalPublicId?: string;
  /** Plan premium vigente si es profesional ("PRO"/"MAX"). */
  planBadge?: 'PRO' | 'MAX' | null;
}

/** Ítem individual devuelto en el listado paginado (`GET /api/v1/admin/reports`). */
export interface AdminReportListItem {
  id: number;
  reporter: {
    id: number;
    fullName: string;
    email: string;
    planBadge?: 'PRO' | 'MAX' | null;
  };
  reportedUser: AdminReportUserSummary;
  status: ReportStatus;
  reasons: ReportReason[];
  createdAt: string;
}

export type AdminReportedUserReport = AdminReportListItem;

/** Estructura de paginación devuelta por el backend para administración. */
export interface AdminReportsPageResponse<T = AdminReportListItem> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Tipos de sanciones aplicables a una cuenta de usuario. */
export type SanctionType = 'BAN' | 'RESTRICCION';

/** Sanción activa vigente sobre una cuenta devuelta en el detalle del reporte. */
export interface ActiveSanction {
  id: number;
  sanctionType: SanctionType;
  endsAt: string | null;
}

/** Evidencia fotográfica asociada a un reporte. */
export interface AdminEvidence {
  id: number;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  downloadUrl: string;
}

/** Detalle completo de un reporte (`GET /api/v1/admin/reports/{id}`). */
export interface AdminReportDetail {
  id: number;
  reporter: {
    id: number;
    fullName: string;
    email: string;
  };
  reportedUser: AdminReportUserSummary;
  activeSanction: ActiveSanction | null;
  status: ReportStatus;
  reasons: ReportReason[];
  description: string | null;
  evidences: AdminEvidence[];
  createdAt: string;
}

/** Payload para actualización de estado (`PATCH /api/v1/admin/reports/{id}/status`). */
export interface UpdateReportStatusRequest {
  status: 'REVISADO' | 'DESESTIMADO';
}

/** Respuesta de actualización de estado de reporte. */
export interface UpdateReportStatusResponse {
  id: number;
  status: ReportStatus;
  updatedAt: string;
}

/** Payload para aplicar sanción a una cuenta (`POST /api/v1/admin/users/{userId}/sanctions`). */
export interface ApplySanctionRequest {
  sanctionType: SanctionType;
  reason: string;
  originReportId?: number;
  durationYears?: number;
  durationMonths?: number;
  durationDays?: number;
}

/** Respuesta exitosa de creación de sanción (HTTP 201 Created). */
export interface SanctionResponse {
  id: number;
  userId: number;
  adminId: number;
  originReportId: number | null;
  sanctionType: SanctionType;
  reason: string;
  endsAt: string | null;
  createdAt: string;
  revokedAt: string | null;
}

/** Respuesta exitosa al revocar una sanción activa (`POST /api/v1/admin/sanctions/{id}/revoke`). */
export interface RevokeSanctionResponse {
  id: number;
  userId: number;
  sanctionType: SanctionType;
  revokedAt: string;
  revokedBy: number;
}

/** Estados de un reclamo entre cliente y profesional. */
export type AdminDisputeStatus = 'OPEN' | 'RESPONDED' | 'IN_MEDIATION' | 'RESOLVED' | 'CANCELLED';

/** Decisión del administrador: a quién se le entrega el pago retenido. */
export type AdminDisputeResolution = 'PAY_PROFESSIONAL' | 'REFUND_CLIENT';

export interface AdminDisputeSummary {
  id: number;
  serviceRequestId: number;
  serviceTitle: string;
  clientName: string;
  professionalName: string | null;
  professionalPlanBadge?: 'PRO' | 'MAX' | null;
  reason: string;
  status: AdminDisputeStatus;
  professionalResponded: boolean;
  retainedAmount: number | null;
  resolution: AdminDisputeResolution | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminDisputeEvidence {
  id: number;
  fileUrl: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  tag: string | null;
  uploaderRole: 'CLIENT' | 'PROFESSIONAL';
  createdAt: string;
}

export interface AdminDisputeDetail {
  id: number;
  serviceRequestId: number;
  serviceTitle: string;
  clientUserId: number;
  clientName: string;
  professionalId: number;
  professionalName: string | null;
  professionalPlanBadge?: 'PRO' | 'MAX' | null;
  reason: string;
  clientDescription: string;
  status: AdminDisputeStatus;
  createdAt: string;
  responseDeadline: string;
  clientEvidences: AdminDisputeEvidence[];
  professionalResponse: {
    id: number;
    statement: string;
    chatLog: string | null;
    chatLogSource: string | null;
    createdAt: string;
    evidences: AdminDisputeEvidence[];
  } | null;
  paymentId: number | null;
  paymentStatus: string | null;
  retainedAmount: number | null;
  resolution: AdminDisputeResolution | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  canResolve: boolean;
}

export interface AdminDisputesPageResponse {
  content: AdminDisputeSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export type AdminIdentityStatus = 'NO_VERIFICADA' | 'PENDIENTE_DE_REVISION' | 'VERIFICADA';

export interface AdminIdentitySummary {
  id: number;
  professionalId: string;
  fullName: string;
  dniMasked: string | null;
  planBadge?: 'PRO' | 'MAX' | null;
  status: AdminIdentityStatus;
  attemptsUsed: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminIdentityImageInfo {
  kind: 'DNI_FRONT' | 'DNI_BACK' | 'SELFIE';
  mimeType: string;
  sizeBytes: number;
  sharp: boolean;
}

export interface AdminIdentityAttempt {
  id: number;
  gestureExpected: string | null;
  gestureDetected: string | null;
  dniMatch: boolean | null;
  faceSimilarity: number | null;
  faceMatch: boolean | null;
  gestureMatch: boolean | null;
  sharpnessValid: boolean | null;
  outcome: string;
  failureReason: string | null;
  createdAt: string;
  images: AdminIdentityImageInfo[];
}

export interface AdminIdentityDetail extends AdminIdentitySummary {
  resolutionOrigin: string | null;
  resolutionNotes: string | null;
  attempts: AdminIdentityAttempt[];
}

export interface AdminIdentityPageResponse {
  content: AdminIdentitySummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
