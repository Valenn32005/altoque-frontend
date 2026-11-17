import { describe, it, expect, vi, beforeEach } from 'vitest';
import { disputeServiceReal } from './disputeService.real';
import apiClient from './apiClient';
import type { DisputeEligibility, JobDisputeDetail } from '../types/dispute';

vi.mock('./apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('disputeServiceReal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checkEligibility returns dispute eligibility data', async () => {
    const mockResponse: DisputeEligibility = {
      serviceRequestId: 123,
      canDispute: true,
      reasonNotEligible: null,
      serviceStatus: 'COMPLETED',
      hoursRemaining: 24,
    };

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockResponse });

    const result = await disputeServiceReal.checkEligibility(123);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/api/v1/client/service-requests/123/dispute-eligibility'
    );
    expect(result).toEqual(mockResponse);
  });

  it('createDispute sends multipart form data', async () => {
    const mockDetail: JobDisputeDetail = {
      id: 87,
      serviceRequestId: 123,
      clientUserId: 1,
      clientName: 'Cliente Test',
      professionalId: 2,
      professionalName: 'Pro Test',
      reason: 'JOB_INCOMPLETE',
      description: 'El trabajo no se terminó',
      status: 'OPEN',
      serviceStatus: 'IN_DISPUTE',
      paymentStatus: 'PENDING_RELEASE',
      photos: [],
      createdAt: '2026-11-16T12:00:00Z',
      updatedAt: '2026-11-16T12:00:00Z',
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockDetail });

    const dummyFile = new File(['dummy content'], 'foto1.jpg', { type: 'image/jpeg' });
    const result = await disputeServiceReal.createDispute({
      requestId: 123,
      reason: 'JOB_INCOMPLETE',
      description: 'El trabajo no se terminó',
      photos: [dummyFile],
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/client/service-requests/123/disputes',
      expect.any(FormData),
      expect.objectContaining({
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
    expect(result).toEqual(mockDetail);
  });

  it('getDisputeDetail retrieves a dispute by id', async () => {
    const mockDetail: JobDisputeDetail = {
      id: 87,
      serviceRequestId: 123,
      clientUserId: 1,
      clientName: 'Cliente Test',
      professionalId: 2,
      professionalName: 'Pro Test',
      reason: 'JOB_INCOMPLETE',
      description: 'El trabajo no se terminó',
      status: 'OPEN',
      serviceStatus: 'IN_DISPUTE',
      paymentStatus: 'PENDING_RELEASE',
      photos: [],
      createdAt: '2026-11-16T12:00:00Z',
      updatedAt: '2026-11-16T12:00:00Z',
    };

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockDetail });

    const result = await disputeServiceReal.getDisputeDetail(87);
    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/disputes/87');
    expect(result).toEqual(mockDetail);
  });
});
