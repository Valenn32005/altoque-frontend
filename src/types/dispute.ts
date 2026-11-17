export type DisputeReasonCode =
  | 'JOB_INCOMPLETE'
  | 'POOR_QUALITY'
  | 'PROPERTY_DAMAGE'
  | 'OTHER';

export interface DisputeReasonOption {
  code: DisputeReasonCode;
  label: string;
}

export const DISPUTE_REASONS: DisputeReasonOption[] = [
  { code: 'POOR_QUALITY', label: 'El problema continúa' },
  { code: 'JOB_INCOMPLETE', label: 'El trabajo quedó incompleto' },
  { code: 'PROPERTY_DAMAGE', label: 'Daños durante el servicio' },
  { code: 'OTHER', label: 'Otro motivo' },
];

export interface DisputeEligibility {
  serviceRequestId: number;
  canDispute: boolean;
  reasonNotEligible: string | null;
  serviceStatus: string;
  hoursRemaining: number | null;
}

export interface DisputeEvidencePhoto {
  id: number;
  fileUrl: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  label?: 'Foto previa' | 'Foto posterior' | string;
  createdAt: string;
}

export interface LocalDisputeEvidenceFile {
  file: File;
  id: string;
  name: string;
  size: number;
  isValid: boolean;
  error?: string;
  label?: 'Foto previa' | 'Foto posterior' | string;
}

export type DisputeStatus =
  | 'OPEN'
  | 'RESPONDED'
  | 'IN_MEDIATION'
  | 'UNDER_MEDIATION'
  | 'ADMIN_REVIEW'
  | 'RESOLVED'
  | 'CANCELLED';

export interface JobDisputeDetail {
  id: number;
  serviceRequestId: number;
  clientUserId: number;
  clientName: string;
  professionalId: number;
  professionalName: string;
  reason: DisputeReasonCode | string;
  description: string;
  status: DisputeStatus;
  serviceStatus: string;
  paymentStatus: string;
  photos: DisputeEvidencePhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobDisputePayload {
  requestId: number;
  reason: DisputeReasonCode;
  description: string;
  photos: File[];
}

export interface DisputeProfessionalResponse {
  descargo: string;
  photos: DisputeEvidencePhoto[];
  chatLog?: string | null;
  submittedAt: string;
  submittedOnTime: boolean;
}

export interface ProfessionalDisputeDetail {
  id: number;
  serviceRequestId: number;
  serviceTitle: string;
  clientName: string;
  clientReasonLabel: string;
  clientDescription: string;
  clientPhotos: DisputeEvidencePhoto[];
  retainedAmount: number;
  status: DisputeStatus;
  createdAt: string;
  deadlineAt: string;
  isExpired: boolean;
  professionalResponse?: DisputeProfessionalResponse | null;
}

export interface SubmitDisputeEvidencePayload {
  disputeId: number;
  descargo: string;
  photos: File[];
  chatLog?: string;
  /** Archivo .txt con el chat exportado; se adjunta entero, sin límite de caracteres. */
  chatFile?: File;
}
