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

    // El backend lee el reclamo de la parte JSON "data" y las fotos de "photos".
    const sent = vi.mocked(apiClient.post).mock.calls.at(-1)?.[1] as FormData;
    const dataPart = sent.get('data') as Blob;
    expect(dataPart).toBeInstanceOf(Blob);
    expect(dataPart.type).toBe('application/json');
    expect(JSON.parse(await dataPart.text())).toEqual({
      reason: 'JOB_INCOMPLETE',
      description: 'El trabajo no se terminó',
    });
    expect(sent.getAll('photos')).toHaveLength(1);
    expect(sent.has('reason')).toBe(false);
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

  const backendDispute = {
    id: 87,
    serviceRequestId: 2048,
    serviceTitle: 'Reparación de pérdida en cocina',
    clientName: 'Valentina Acosta',
    reason: 'POOR_QUALITY',
    clientDescription: 'El problema continúa.',
    status: 'OPEN',
    createdAt: '2026-11-13T09:41:00Z',
    responseDeadline: '2026-11-16T09:41:00Z',
    remainingSeconds: 3600,
    canRespond: true,
    retainedAmount: 45000,
    clientEvidences: [
      {
        id: 1,
        fileUrl: 'http://localhost:8080/media/a.png',
        fileName: 'a.png',
        contentType: 'image/png',
        fileSizeBytes: 80,
        tag: 'PREVIA',
        createdAt: '2026-11-13T09:41:00Z',
      },
    ],
    professionalResponse: null,
  };

  it('getProfessionalDispute adapta la respuesta del backend al modelo del frontend', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: backendDispute });

    const result = await disputeServiceReal.getProfessionalDispute(87);

    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/professional/disputes/87');
    expect(result).toMatchObject({
      id: 87,
      serviceTitle: 'Reparación de pérdida en cocina',
      clientReasonLabel: 'El problema continúa',
      retainedAmount: 45000,
      deadlineAt: '2026-11-16T09:41:00Z',
      isExpired: false,
      professionalResponse: null,
    });
    expect(result.clientPhotos).toHaveLength(1);
    expect(result.clientPhotos[0].label).toBe('Foto previa');
  });

  it('submitDisputeEvidence envía la parte JSON "data" a /response y adapta la respuesta', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        ...backendDispute,
        status: 'RESPONDED',
        canRespond: false,
        professionalResponse: {
          statement: 'Descargo explicativo',
          chatLog: 'Registro de chat',
          createdAt: '2026-11-13T09:42:00Z',
          evidences: [],
        },
      },
    });

    const dummyFile = new File(['content'], 'foto.jpg', { type: 'image/jpeg' });
    const result = await disputeServiceReal.submitDisputeEvidence({
      disputeId: 87,
      descargo: 'Descargo explicativo',
      photos: [dummyFile],
      chatLog: 'Registro de chat',
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/professional/disputes/87/response',
      expect.any(FormData),
      expect.objectContaining({
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
    const sent = vi.mocked(apiClient.post).mock.calls.at(-1)?.[1] as FormData;
    expect(JSON.parse(await (sent.get('data') as Blob).text())).toEqual({
      statement: 'Descargo explicativo',
      chatLogText: 'Registro de chat',
    });
    expect(sent.getAll('photos')).toHaveLength(1);
    expect(result.professionalResponse).toMatchObject({
      descargo: 'Descargo explicativo',
      chatLog: 'Registro de chat',
      submittedOnTime: true,
    });
    expect(result.isExpired).toBe(false);
  });
});
