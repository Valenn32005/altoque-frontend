import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useRecentClientQuotations } from './useRecentClientQuotations';
import { quotationService } from '../services/quotationService';
import { useAuth } from './useAuth';
import type { RecentClientQuotation } from '../types/quotation';

vi.mock('./useAuth');
vi.mock('../services/quotationService');

const mockUseAuth = vi.mocked(useAuth);
const mockGetRecentClientQuotations = vi.mocked(
  quotationService.getRecentClientQuotations,
);

const sampleQuotation: RecentClientQuotation = {
  id: 1,
  serviceRequestId: 101,
  serviceRequestTitle: 'Reparación de pérdida de agua',
  serviceRequestTradeName: 'Plomería',
  professionalId: 'prof-uuid-1',
  professionalName: 'Carlos Font',
  professionalImageUrl: null,
  amount: 15000,
  status: 'SENT',
  createdAt: '2026-11-04T12:00:00Z',
  averageRating: 4.8,
  totalReviews: 10,
  conversationId: null,
};

describe('useRecentClientQuotations', () => {
  const logoutMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        id: 1,
        fullName: 'Cliente Prueba',
        email: 'cliente@prueba.com',
        role: 'CLIENT',
        profileCompleted: true,
        profilePhotoUrl: null,
        token: 'token-123',
        authenticatedAt: Date.now(),
      },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      pendingRoleSelection: null,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      selectRole: vi.fn(),
      switchRole: vi.fn(),
      establishSession: vi.fn(),
      logout: logoutMock,
      updateSessionUser: vi.fn(),
    });
  });

  it('obtiene cotizaciones recientes para el cliente', async () => {
    mockGetRecentClientQuotations.mockResolvedValueOnce([sampleQuotation]);

    const { result } = renderHook(() => useRecentClientQuotations({ limit: 3 }));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.quotations).toEqual([sampleQuotation]);
    expect(result.current.error).toBeNull();
    expect(mockGetRecentClientQuotations).toHaveBeenCalledWith(3);
  });

  it('no ejecuta la carga si el usuario es profesional', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 2,
        fullName: 'Profesional Prueba',
        email: 'prof@prueba.com',
        role: 'PROFESSIONAL',
        profileCompleted: true,
        profilePhotoUrl: null,
        token: 'token-456',
        authenticatedAt: Date.now(),
      },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      pendingRoleSelection: null,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      selectRole: vi.fn(),
      switchRole: vi.fn(),
      establishSession: vi.fn(),
      logout: logoutMock,
      updateSessionUser: vi.fn(),
    });

    const { result } = renderHook(() => useRecentClientQuotations({ limit: 3 }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.quotations).toEqual([]);
    expect(mockGetRecentClientQuotations).not.toHaveBeenCalled();
  });

  it('captura errores generales del servicio', async () => {
    mockGetRecentClientQuotations.mockRejectedValueOnce(
      new Error('Error al cargar cotizaciones'),
    );

    const { result } = renderHook(() => useRecentClientQuotations());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Error al cargar cotizaciones');
    expect(result.current.quotations).toEqual([]);
  });

  it('desconecta al usuario si la sesión expiró (401)', async () => {
    mockGetRecentClientQuotations.mockRejectedValueOnce({
      statusCode: 401,
      message: 'Sesión vencida',
    });

    const { result } = renderHook(() => useRecentClientQuotations());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe(
      'Tu sesión expiró. Por favor, volvé a iniciar sesión.',
    );
  });

  it('permite reintentar mediante refetch', async () => {
    mockGetRecentClientQuotations
      .mockRejectedValueOnce(new Error('Fallo temporal'))
      .mockResolvedValueOnce([sampleQuotation]);

    const { result } = renderHook(() => useRecentClientQuotations({ limit: 3 }));

    await waitFor(() => {
      expect(result.current.error).toBe('Fallo temporal');
    });

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.error).toBeNull();
    });

    expect(result.current.quotations).toEqual([sampleQuotation]);
  });
});
