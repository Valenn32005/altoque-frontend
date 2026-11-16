import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useClientSolicitudDetail } from './useClientSolicitudDetail';
import { solicitudService } from '../services/solicitudService';
import { quotationService } from '../services/quotationService';
import type { ServiceRequest } from '../types/solicitud';
import type { QuotationSummary } from '../types/quotation';

vi.mock('../services/solicitudService');
vi.mock('../services/quotationService');

const mockRequest: ServiceRequest = {
  id: 12,
  title: 'Instalación de aire acondicionado split',
  description: 'Instalación de un equipo split',
  tradeCode: 'REF',
  tradeName: 'Refrigeración',
  serviceLocation: 'Palermo, CABA',
  availability: null,
  status: 'HIRED',
  photos: [],
  createdAt: '2026-11-09T10:00:00Z',
  cancelReason: null,
  cancelledAt: null,
  confirmationCode: '739124',
  confirmedAt: null,
  claimInitiated: false,
  claimInitiatedAt: null,
};

const mockQuotation: QuotationSummary = {
  id: 101,
  professionalId: 'prof-1',
  professionalName: 'Martín Sosa',
  professionalImageUrl: null,
  amount: 185000,
  estimatedMinutes: 2880,
  note: null,
  distanceKm: null,
  status: 'ACCEPTED',
  createdAt: '2026-11-09T10:00:00Z',
  conversationId: 42,
};

describe('useClientSolicitudDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga la solicitud y la cotización aceptada en estado HIRED', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockQuotation]);

    const { result } = renderHook(() => useClientSolicitudDetail(12));

    expect(result.current.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.solicitud).toEqual(mockRequest);
    expect(result.current.acceptedQuotation).toEqual(mockQuotation);
    expect(solicitudService.getMy).toHaveBeenCalledWith(12);
    expect(quotationService.listForRequest).toHaveBeenCalledWith(12);
  });

  it('marca quotationsLoadFailed cuando falla la carga de cotizaciones', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockRequest);
    vi.mocked(quotationService.listForRequest).mockRejectedValueOnce(
      new Error('network down'),
    );

    const { result } = renderHook(() => useClientSolicitudDetail(12));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.quotationsLoadFailed).toBe(true);
    expect(result.current.activeQuotationsCount).toBe(0);
  });

  it('permite enviar un reclamo exitosamente y actualiza claimInitiated', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockQuotation]);
    vi.mocked(solicitudService.initiateClaim).mockResolvedValueOnce({
      requestId: 12,
      claimInitiated: true,
      message: 'Tu reclamo fue enviado.',
    });

    const { result } = renderHook(() => useClientSolicitudDetail(12));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    let success = false;
    await act(async () => {
      success = await result.current.submitClaim('El equipo pierde agua');
    });

    expect(success).toBe(true);
    expect(result.current.claimStatus).toBe('success');
    expect(result.current.solicitud?.claimInitiated).toBe(true);
    expect(result.current.claimSuccessMessage).toBe('Tu reclamo fue enviado.');
  });
});
