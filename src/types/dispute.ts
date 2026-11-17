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
  createdAt: string;
}

export interface LocalDisputeEvidenceFile {
  file: File;
  id: string;
  name: string;
  size: number;
  isValid: boolean;
  error?: string;
}

export type DisputeStatus = 'OPEN' | 'UNDER_MEDIATION' | 'RESOLVED' | 'CANCELLED';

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
