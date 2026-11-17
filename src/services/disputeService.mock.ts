import type { DisputeService } from './disputeService.real';
import type {
  CreateJobDisputePayload,
  DisputeEligibility,
  JobDisputeDetail,
} from '../types/dispute';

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
};
