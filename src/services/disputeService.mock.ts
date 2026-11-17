import type { DisputeService } from './disputeService.real';
import type {
  CreateJobDisputePayload,
  DisputeEligibility,
  DisputeProfessionalResponse,
  JobDisputeDetail,
  ProfessionalDisputeDetail,
  SubmitDisputeEvidencePayload,
} from '../types/dispute';

// Fechas relativas para pruebas locales
const now = new Date();
const apertureDate = new Date(now.getTime() - 2 * 60 * 1000); // Apertura hace 2 minutos
const activeDeadline = new Date(apertureDate.getTime() + 72 * 60 * 60 * 1000); // Vence en ~71h 58m
const expiredDeadline = new Date(now.getTime() - 10 * 60 * 1000); // Vencida hace 10 minutos

// El mock conserva lo enviado para que la pantalla de confirmación (US15 · 05)
// muestre el resumen real tras una nueva carga del detalle.
const submittedResponses = new Map<number, DisputeProfessionalResponse>();

export const disputeServiceMock: DisputeService = {
  async checkEligibility(requestId: number): Promise<DisputeEligibility> {
    return {
      serviceRequestId: requestId,
      canDispute: true,
      reasonNotEligible: null,
      serviceStatus: 'COMPLETED',
      hoursRemaining: 24,
    };
  },

  async createDispute(payload: CreateJobDisputePayload): Promise<JobDisputeDetail> {
    return {
      id: 87,
      serviceRequestId: payload.requestId,
      clientUserId: 1,
      clientName: 'Valentina Acosta',
      professionalId: 2,
      professionalName: 'Nicolás Herrera',
      reason: payload.reason,
      description: payload.description,
      status: 'OPEN',
      serviceStatus: 'IN_DISPUTE',
      paymentStatus: 'PENDING_RELEASE',
      photos: payload.photos.map((file, idx) => ({
        id: idx + 1,
        fileUrl: URL.createObjectURL(file),
        fileName: file.name,
        contentType: file.type,
        fileSizeBytes: file.size,
        createdAt: new Date().toISOString(),
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  async getDisputeDetail(disputeId: number): Promise<JobDisputeDetail> {
    return {
      id: disputeId,
      serviceRequestId: 2048,
      clientUserId: 1,
      clientName: 'Valentina Acosta',
      professionalId: 2,
      professionalName: 'Nicolás Herrera',
      reason: 'POOR_QUALITY',
      description: 'El problema continúa en la instalación.',
      status: 'OPEN',
      serviceStatus: 'IN_DISPUTE',
      paymentStatus: 'PENDING_RELEASE',
      photos: [
        {
          id: 1,
          fileUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=600',
          fileName: 'perdida_cocina.jpg',
          contentType: 'image/jpeg',
          fileSizeBytes: 2400000,
          createdAt: new Date().toISOString(),
        },
        {
          id: 2,
          fileUrl: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&q=80&w=600',
          fileName: 'conexion_agua.png',
          contentType: 'image/png',
          fileSizeBytes: 1800000,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  async getProfessionalDispute(disputeId: number): Promise<ProfessionalDisputeDetail> {
    const isExpiredDispute = disputeId === 99 || disputeId === 999;
    const deadline = isExpiredDispute ? expiredDeadline : activeDeadline;
    const isExpired = Date.now() > deadline.getTime();
    const professionalResponse = submittedResponses.get(disputeId) ?? null;

    return {
      id: disputeId,
      serviceRequestId: 2048,
      serviceTitle: 'Reparación de pérdida en cocina',
      clientName: 'Valentina Acosta',
      clientReasonLabel: 'El problema continúa',
      clientDescription: 'El problema continúa. La conexión vuelve a perder agua debajo de la pileta.',
      clientPhotos: [
        {
          id: 1,
          fileUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=600',
          fileName: 'perdida_cocina.jpg',
          contentType: 'image/jpeg',
          fileSizeBytes: 2400000,
          createdAt: apertureDate.toISOString(),
        },
        {
          id: 2,
          fileUrl: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&q=80&w=600',
          fileName: 'conexion_agua.png',
          contentType: 'image/png',
          fileSizeBytes: 1800000,
          createdAt: apertureDate.toISOString(),
        },
      ],
      retainedAmount: 45000,
      status: isExpired ? 'ADMIN_REVIEW' : professionalResponse ? 'UNDER_MEDIATION' : 'OPEN',
      createdAt: apertureDate.toISOString(),
      deadlineAt: deadline.toISOString(),
      isExpired,
      professionalResponse,
    };
  },

  async submitDisputeEvidence(payload: SubmitDisputeEvidencePayload): Promise<ProfessionalDisputeDetail> {
    const response: DisputeProfessionalResponse = {
      descargo: payload.descargo,
      photos: payload.photos.map((file, idx) => ({
        id: idx + 10,
        fileUrl: URL.createObjectURL(file),
        fileName: file.name,
        contentType: file.type,
        fileSizeBytes: file.size,
        label: idx === 0 ? 'Foto previa' : 'Foto posterior',
        createdAt: new Date().toISOString(),
      })),
      chatLog: payload.chatLog || (payload.chatFile ? `[Archivo adjunto: ${payload.chatFile.name}]` : null),
      submittedAt: new Date().toISOString(),
      submittedOnTime: true,
    };
    submittedResponses.set(payload.disputeId, response);

    const base = await this.getProfessionalDispute(payload.disputeId);
    return {
      ...base,
      status: 'UNDER_MEDIATION',
      isExpired: false,
      professionalResponse: response,
    };
  },
};
