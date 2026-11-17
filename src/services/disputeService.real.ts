import apiClient from './apiClient';
import type {
  CreateJobDisputePayload,
  DisputeEvidencePhoto,
  DisputeStatus,
  DisputeEligibility,
  JobDisputeDetail,
  ProfessionalDisputeDetail,
  SubmitDisputeEvidencePayload,
} from '../types/dispute';

/** Evidencia tal como la devuelve el backend (DisputeEvidenceItemDTO). */
interface BackendEvidenceItem {
  id: number;
  fileUrl: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  tag?: string | null;
  createdAt: string;
}

/** Detalle del reclamo para el profesional tal como lo devuelve el backend. */
interface BackendProfessionalDispute {
  id: number;
  serviceRequestId: number;
  serviceTitle?: string | null;
  clientName: string;
  reason: string;
  clientDescription: string;
  status: DisputeStatus;
  createdAt: string;
  responseDeadline: string;
  remainingSeconds: number;
  canRespond: boolean;
  retainedAmount?: number | null;
  clientEvidences: BackendEvidenceItem[];
  professionalResponse?: {
    statement: string;
    chatLog?: string | null;
    createdAt: string;
    evidences: BackendEvidenceItem[];
  } | null;
}

const REASON_LABELS: Record<string, string> = {
  JOB_INCOMPLETE: 'El trabajo quedó incompleto',
  POOR_QUALITY: 'El problema continúa',
  PROPERTY_DAMAGE: 'Daños durante el servicio',
  UNJUSTIFIED_ABSENCE: 'Ausencia injustificada',
  INCORRECT_PRICING: 'Cobro incorrecto',
  OTHER: 'Otro motivo',
};

const TAG_LABELS: Record<string, string> = {
  PREVIA: 'Foto previa',
  POSTERIOR: 'Foto posterior',
};

function toPhoto(item: BackendEvidenceItem): DisputeEvidencePhoto {
  return {
    id: item.id,
    fileUrl: item.fileUrl,
    fileName: item.fileName,
    contentType: item.contentType,
    fileSizeBytes: item.fileSizeBytes,
    label: item.tag ? TAG_LABELS[item.tag] : undefined,
    createdAt: item.createdAt,
  };
}

/** Adapta la respuesta del backend al modelo que usan las pantallas del profesional. */
function toProfessionalDispute(dto: BackendProfessionalDispute): ProfessionalDisputeDetail {
  const response = dto.professionalResponse ?? null;
  return {
    id: dto.id,
    serviceRequestId: dto.serviceRequestId,
    serviceTitle: dto.serviceTitle ?? `Servicio #${dto.serviceRequestId}`,
    clientName: dto.clientName,
    clientReasonLabel: REASON_LABELS[dto.reason] ?? dto.reason,
    clientDescription: dto.clientDescription,
    clientPhotos: (dto.clientEvidences ?? []).map(toPhoto),
    retainedAmount: dto.retainedAmount ?? 0,
    status: dto.status,
    createdAt: dto.createdAt,
    deadlineAt: dto.responseDeadline,
    isExpired: response === null && !dto.canRespond,
    professionalResponse: response
      ? {
          descargo: response.statement,
          photos: (response.evidences ?? []).map(toPhoto),
          chatLog: response.chatLog ?? null,
          submittedAt: response.createdAt,
          submittedOnTime:
            new Date(response.createdAt).getTime() <= new Date(dto.responseDeadline).getTime(),
        }
      : null,
  };
}

export interface DisputeService {
  checkEligibility(requestId: number): Promise<DisputeEligibility>;
  createDispute(payload: CreateJobDisputePayload): Promise<JobDisputeDetail>;
  getDisputeDetail(disputeId: number): Promise<JobDisputeDetail>;
  getProfessionalDispute(disputeId: number): Promise<ProfessionalDisputeDetail>;
  submitDisputeEvidence(payload: SubmitDisputeEvidencePayload): Promise<ProfessionalDisputeDetail>;
}

export const disputeServiceReal: DisputeService = {
  async checkEligibility(requestId: number): Promise<DisputeEligibility> {
    const response = await apiClient.get<DisputeEligibility>(
      `/api/v1/client/service-requests/${requestId}/dispute-eligibility`
    );
    return response.data;
  },

  async createDispute(payload: CreateJobDisputePayload): Promise<JobDisputeDetail> {
    const formData = new FormData();
    // El backend lee el reclamo de una parte JSON llamada "data" (@RequestPart).
    formData.append(
      'data',
      new Blob(
        [
          JSON.stringify({
            reason: payload.reason,
            description: payload.description || 'Reclamo iniciado por el cliente',
          }),
        ],
        { type: 'application/json' },
      ),
    );
    payload.photos.forEach((photo) => {
      formData.append('photos', photo);
    });

    const response = await apiClient.post<JobDisputeDetail>(
      `/api/v1/client/service-requests/${payload.requestId}/disputes`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  async getDisputeDetail(disputeId: number): Promise<JobDisputeDetail> {
    const response = await apiClient.get<JobDisputeDetail>(`/api/v1/disputes/${disputeId}`);
    return response.data;
  },

  async getProfessionalDispute(disputeId: number): Promise<ProfessionalDisputeDetail> {
    const response = await apiClient.get<BackendProfessionalDispute>(
      `/api/v1/professional/disputes/${disputeId}`
    );
    return toProfessionalDispute(response.data);
  },

  async submitDisputeEvidence(payload: SubmitDisputeEvidencePayload): Promise<ProfessionalDisputeDetail> {
    const formData = new FormData();
    // El backend lee el descargo de la parte JSON "data" y las fotos de "photos".
    formData.append(
      'data',
      new Blob(
        [
          JSON.stringify({
            statement: payload.descargo,
            chatLogText: payload.chatLog ? payload.chatLog : null,
          }),
        ],
        { type: 'application/json' },
      ),
    );
    payload.photos.forEach((photo) => {
      formData.append('photos', photo);
    });
    if (payload.chatFile) {
      formData.append('chatFile', payload.chatFile);
    }

    const response = await apiClient.post<BackendProfessionalDispute>(
      `/api/v1/professional/disputes/${payload.disputeId}/response`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return toProfessionalDispute(response.data);
  },
};
