import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quotationService } from '../services/quotationService';
import { useProfessionalQuotationDetail } from './useProfessionalQuotationDetail';

vi.mock('../services/quotationService', () => ({
  quotationService: {
    getMyQuotationDetail: vi.fn(),
  },
}));

const mockGetMyQuotationDetail = vi.mocked(
  quotationService.getMyQuotationDetail,
);

const sampleDetail = {
  id: 101,
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Nota de cotización',
  distanceKm: 3.5,
  status: 'SENT' as const,
  createdAt: '2026-10-31T12:00:00Z',
  updatedAt: '2026-10-31T12:30:00Z',
  serviceRequest: {
    id: 45,
    title: 'Reparación cocina',
    description: 'Pérdida de agua',
    status: 'IN_QUOTATION',
    serviceLocation: 'Palermo, CABA',
    serviceAddressNormalized: 'Av. Corrientes 1234, CABA',
    createdAt: '2026-10-31T10:00:00Z',
  },
  client: {
    id: 12,
    fullName: 'Juan Pérez',
    email: 'juan@example.com',
    phone: '+5491112345678',
    profilePhotoUrl: null,
    locationZone: 'Palermo, CABA',
  },
};

describe('useProfessionalQuotationDetail (US 23)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no ejecuta búsqueda si el quotationId es nulo', () => {
    const { result } = renderHook(() => useProfessionalQuotationDetail(null));
    expect(result.current.quotation).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(mockGetMyQuotationDetail).not.toHaveBeenCalled();
  });

  it('obtiene el detalle correctamente cuando se suministra un id', async () => {
    mockGetMyQuotationDetail.mockResolvedValueOnce(sampleDetail);

    const { result } = renderHook(() => useProfessionalQuotationDetail(101));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.quotation).toEqual(sampleDetail);
    expect(result.current.error).toBeNull();
  });

  it('maneja errores al fallar la consulta de detalle', async () => {
    mockGetMyQuotationDetail.mockRejectedValueOnce(
      new Error('Cotización no encontrada'),
    );

    const { result } = renderHook(() => useProfessionalQuotationDetail(999));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Cotización no encontrada');
    expect(result.current.quotation).toBeNull();
  });
});
