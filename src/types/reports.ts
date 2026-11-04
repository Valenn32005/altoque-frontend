/**
 * Tipos y DTOs para el módulo de Reportes de Usuario (US 35)
 *
 * Contrato de backend: specs/35-reporte-usuarios/contracts/backend-api-contracts.md
 */

/** Motivos admitidos para reportar a un usuario en la plataforma. */
export type ReportReason =
  | 'COMPORTAMIENTO_INADECUADO'
  | 'INCUMPLIMIENTO'
  | 'FRAUDE'
  | 'OTRO';

/** Estados del ciclo de vida de un reporte en el sistema. */
export type ReportStatus = 'PENDIENTE' | 'REVISADO' | 'DESESTIMADO';

/** Límites de validación estipulados por el contrato del backend. */
export const MAX_REPORT_FILES = 5;
export const MAX_REPORT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_REPORT_DESCRIPTION_LENGTH = 1000;
export const ALLOWED_REPORT_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const ALLOWED_REPORT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Destinatario del reporte (cliente o profesional). */
export type ReportTarget =
  | { type: 'client'; clientId: number }
  | { type: 'professional'; professionalId: string };

/** Payload del frontend para solicitar la creación de un nuevo reporte. */
export interface CreateReportPayload {
  /** ID numérico de usuario cliente (opcional si es profesional). */
  reportedClientId?: number;
  /** UUID público del profesional (opcional si es cliente). */
  reportedProfessionalId?: string;
  /** Lista de causas elegidas (al menos 1). */
  reasons: ReportReason[];
  /** Detalle explicativo (obligatorio si `reasons` incluye 'OTRO', máx. 1000). */
  description?: string;
  /** Archivos de imagen adjuntos como evidencia (hasta 5 imágenes de 5 MB). */
  files?: File[];
}

/** Respuesta exitosa (HTTP 201 Created) de `POST /api/v1/reports`. */
export interface ReportSummaryResponse {
  id: number;
  reporterId: number;
  reportedUserId: number;
  status: ReportStatus;
  reasons: ReportReason[];
  description: string | null;
  evidenceCount: number;
  createdAt: string;
}

/** Alias para compatibilidad con contratos de diseño. */
export type ReportResponse = ReportSummaryResponse;
