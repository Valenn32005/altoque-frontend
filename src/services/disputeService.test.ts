import { describe, it, expect, vi, beforeEach } from 'vitest';
import { disputeServiceReal } from './disputeService.real';
import apiClient from './apiClient';
import type { DisputeEligibility, JobDisputeDetail } from '../types/dispute';

vi.mock('./apiClient', () => ({
  default: {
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

  it('getProfessionalDispute calls professional disputes endpoint', async () => {
    const mockDetail = {
      id: 87,
      serviceRequestId: 2048,
      serviceTitle: 'Reparación de pérdida en cocina',
      clientName: 'Valentina Acosta',
      clientReasonLabel: 'El problema continúa',
      clientDescription: 'El problema continúa.',
      clientPhotos: [],
      retainedAmount: 45000,
      status: 'OPEN' as const,
      createdAt: '2026-11-13T09:41:00Z',
      deadlineAt: '2026-11-16T09:41:00Z',
      isExpired: false,
      professionalResponse: null,
    };

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockDetail });

    const result = await disputeServiceReal.getProfessionalDispute(87);
    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/professional/disputes/87');
    expect(result).toEqual(mockDetail);
  });

  it('submitDisputeEvidence sends formData with photos, descargo and chatLog', async () => {
    const mockDetail = {
      id: 87,
      serviceRequestId: 2048,
      serviceTitle: 'Reparación de pérdida en cocina',
      clientName: 'Valentina Acosta',
      clientReasonLabel: 'El problema continúa',
      clientDescription: 'El problema continúa.',
      clientPhotos: [],
      retainedAmount: 45000,
      status: 'UNDER_MEDIATION' as const,
      createdAt: '2026-11-13T09:41:00Z',
      deadlineAt: '2026-11-16T09:41:00Z',
      isExpired: false,
      professionalResponse: {
        descargo: 'Descargo explicativo',
        photos: [],
        chatLog: 'Registro de chat',
        submittedAt: '2026-11-13T09:42:00Z',
        submittedOnTime: true,
      },
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockDetail });

    const dummyFile = new File(['content'], 'foto.jpg', { type: 'image/jpeg' });
    const result = await disputeServiceReal.submitDisputeEvidence({
      disputeId: 87,
      descargo: 'Descargo explicativo',
      photos: [dummyFile],
      chatLog: 'Registro de chat',
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/professional/disputes/87/evidence',
      expect.any(FormData),
      expect.objectContaining({
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
    expect(result).toEqual(mockDetail);
  });
});
