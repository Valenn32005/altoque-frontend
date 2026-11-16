import apiClient from './apiClient';
import type {
  CreateJobDisputePayload,
  DisputeEligibility,
  JobDisputeDetail,
} from '../types/dispute';

export interface DisputeService {
  checkEligibility(requestId: number): Promise<DisputeEligibility>;
  createDispute(payload: CreateJobDisputePayload): Promise<JobDisputeDetail>;
  getDisputeDetail(disputeId: number): Promise<JobDisputeDetail>;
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
    formData.append('reason', payload.reason);
    formData.append('description', payload.description || 'Reclamo iniciado por el cliente');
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
};
