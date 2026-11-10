import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProfessionalQuotations } from '../hooks/useProfessionalQuotations';
import { ProfessionalQuotationsPage } from './ProfessionalQuotationsPage';

vi.mock('../hooks/useAuth');
vi.mock('../hooks/useProfessionalQuotations');
vi.mock('../hooks/useProfessionalQuotationDetail', () => ({
  useProfessionalQuotationDetail: () => ({
    quotation: null,
    isLoading: false,
    error: null,
    errorCode: null,
    errorStatusCode: null,
    refetch: vi.fn(),
  }),
}));

const mockUseAuth = vi.mocked(useAuth);
const mockUseProfessionalQuotations = vi.mocked(useProfessionalQuotations);

const sampleQuotations = [
  {
    id: 101,
    amount: 18500,
    estimatedMinutes: 90,
    status: 'SENT' as const,
    createdAt: '2026-10-31T12:00:00Z',
    serviceRequest: {
      id: 201,
      title: 'Reparación de cortocircuito',
      status: 'IN_QUOTATION',
    },
    client: {
      id: 501,
      fullName: 'Mariana Gómez',
    },
  },
  {
    id: 102,
    amount: 32000,
    estimatedMinutes: 180,
    status: 'ACCEPTED' as const,
    createdAt: '2026-10-30T10:00:00Z',
    serviceRequest: {
      id: 202,
      title: 'Cambio de bajada de agua',
      status: 'HIRED',
    },
    client: {
      id: 502,
      fullName: 'Carlos Benítez',
    },
  },
];

describe('ProfessionalQuotationsPage (US 23)', () => {
  const setFilter = vi.fn();
  const setPage = vi.fn();
  const refetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        id: 1,
        email: 'prof@altoque.com',
        fullName: 'Juan Electricista',
        role: 'PROFESSIONAL',
        roles: ['PROFESSIONAL'],
        profileCompleted: true,
        profilePhotoUrl: null,
        token: 'mock-token',
        authenticatedAt: Date.now(),
      },
      isAuthenticated: true,
      isInitializing: false,
      login: vi.fn(),
      logout: vi.fn(),
      switchRole: vi.fn(),
      updateSessionUser: vi.fn(),
      isAuthenticating: false,
      pendingRoleSelection: null,
      loginWithGoogle: vi.fn(),
      selectRole: vi.fn(),
      establishSession: vi.fn(),
    });
  });

  it('muestra el loader skeleton mientras carga las cotizaciones', () => {
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: [],
      pagination: null,
      filter: 'ALL',
      setFilter,
      setPage,
      isLoading: true,
      error: null,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationsPage />
      </BrowserRouter>,
    );

    expect(screen.getByRole('status', { name: /cargando cotizaciones/i })).toBeInTheDocument();
  });

  it('renderiza la lista de cotizaciones con montos y clientes', () => {
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: sampleQuotations,
      pagination: {
        page: 0,
        size: 10,
        totalElements: 2,
        totalPages: 1,
        isLast: true,
        hasNext: false,
      },
      filter: 'ALL',
      setFilter,
      setPage,
      isLoading: false,
      error: null,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationsPage />
      </BrowserRouter>,
    );

    expect(screen.getByText('Mis Cotizaciones')).toBeInTheDocument();
    expect(screen.getByText('Reparación de cortocircuito')).toBeInTheDocument();
    expect(screen.getByText('Cambio de bajada de agua')).toBeInTheDocument();
    expect(screen.getByText('Cliente: Mariana Gómez')).toBeInTheDocument();
    expect(screen.getByText('Cliente: Carlos Benítez')).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay cotizaciones', () => {
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: [],
      pagination: null,
      filter: 'ACCEPTED',
      setFilter,
      setPage,
      isLoading: false,
      error: null,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationsPage />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('quotations-empty-state')).toBeInTheDocument();
    expect(screen.getByText('No tenés cotizaciones con este estado')).toBeInTheDocument();
  });

  it('cambia el filtro al pulsar un tab', () => {
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: sampleQuotations,
      pagination: null,
      filter: 'ALL',
      setFilter,
      setPage,
      isLoading: false,
      error: null,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationsPage />
      </BrowserRouter>,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Aceptadas' }));
    expect(setFilter).toHaveBeenCalledWith('ACCEPTED');
  });

  it('contiene enlaces para navegar hacia la solicitud asociada', () => {
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: sampleQuotations,
      pagination: null,
      filter: 'ALL',
      setFilter,
      setPage,
      isLoading: false,
      error: null,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationsPage />
      </BrowserRouter>,
    );

    const links = screen.getAllByRole('link', { name: /ver solicitud/i });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/solicitudes/201');
    expect(
      screen.getByRole('button', { name: /ver solicitud/i }),
    ).toBeInTheDocument();
  });

  it('abre el modal de trabajo activo al ver el detalle de una cotización aceptada', () => {
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: sampleQuotations,
      pagination: null,
      filter: 'ALL',
      setFilter,
      setPage,
      isLoading: false,
      error: null,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationsPage />
      </BrowserRouter>,
    );

    const detailButtons = screen.getAllByRole('button', {
      name: /ver detalle/i,
    });
    fireEvent.click(detailButtons[1]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Este servicio ya está activo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
