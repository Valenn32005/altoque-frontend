import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProfessionalQuotations } from '../hooks/useProfessionalQuotations';
import { ProfessionalQuotationsPage } from './ProfessionalQuotationsPage';
import { quotationService } from '../services/quotationService';
import { QuotationApiError } from '../types/quotation';

vi.mock('../services/quotationService', () => ({
  quotationService: { cancelMyQuotation: vi.fn() },
}));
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

const mockCancelQuotation = vi.mocked(quotationService.cancelMyQuotation);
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

  it('muestra la foto del cliente en una cotización cancelada', () => {
    const cancelledQuotation = {
      id: 199,
      amount: 9000,
      estimatedMinutes: 60,
      status: 'CANCELLED' as const,
      createdAt: '2026-10-29T09:00:00Z',
      serviceRequest: {
        id: 299,
        title: 'Pintura de rejas',
        status: 'IN_QUOTATION',
      },
      client: {
        id: 599,
        fullName: 'Lucía Ramírez',
        profilePhotoUrl: 'https://cdn.altoque.com/lucia.jpg',
      },
    };
    mockUseProfessionalQuotations.mockReturnValue({
      quotations: [cancelledQuotation],
      pagination: {
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
        hasNext: false,
      },
      filter: 'CANCELLED',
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

    expect(screen.getByText('Cliente: Lucía Ramírez')).toBeInTheDocument();
    expect(screen.getByTestId('user-avatar')).toHaveAttribute(
      'src',
      'https://cdn.altoque.com/lucia.jpg',
    );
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
    // Con el trabajo activo no hay enlace a la solicitud: el detalle se ve con "Ver detalle".
    expect(
      screen.queryByRole('button', { name: /ver solicitud/i }),
    ).not.toBeInTheDocument();
  });

  it('abre directo el detalle de la cotización aceptada, sin cartel intermedio', () => {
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
    expect(screen.getByText(/Detalle de Cotización #/)).toBeInTheDocument();
    expect(screen.queryByText('Este servicio ya está activo')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar detalle' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('cancelar cotización', () => {
    function renderList() {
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
    }

    it('solo las cotizaciones Enviadas ofrecen "Cancelar cotización"', () => {
      renderList();

      const buttons = screen.getAllByRole('button', { name: /^Cancelar cotización de /i });
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toHaveAccessibleName('Cancelar cotización de Reparación de cortocircuito');
    });

    it('pide confirmación, cancela la cotización y recarga la lista', async () => {
      mockCancelQuotation.mockResolvedValue({} as never);
      renderList();

      fireEvent.click(screen.getByRole('button', { name: /^Cancelar cotización de /i }));
      const dialog = screen.getByRole('dialog', { name: 'Cancelar cotización' });
      expect(dialog).toHaveTextContent('Reparación de cortocircuito');
      // Hasta confirmar no se toca el servidor.
      expect(mockCancelQuotation).not.toHaveBeenCalled();

      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar cotización' }));

      await waitFor(() => expect(mockCancelQuotation).toHaveBeenCalledWith(101));
      await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Cancelaste la cotización.');
    });

    it('"Volver" cierra la confirmación sin cancelar', () => {
      renderList();

      fireEvent.click(screen.getByRole('button', { name: /^Cancelar cotización de /i }));
      fireEvent.click(
        within(screen.getByRole('dialog', { name: 'Cancelar cotización' })).getByRole('button', {
          name: 'Volver',
        }),
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(mockCancelQuotation).not.toHaveBeenCalled();
    });

    it('si el servidor rechaza la cancelación muestra el error y no recarga', async () => {
      mockCancelQuotation.mockRejectedValue(
        new QuotationApiError('La cotización ya no está en estado Enviada.', 'NOT_QUOTABLE', 409),
      );
      renderList();

      fireEvent.click(screen.getByRole('button', { name: /^Cancelar cotización de /i }));
      const dialog = screen.getByRole('dialog', { name: 'Cancelar cotización' });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar cotización' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('ya no está en estado Enviada');
      expect(refetch).not.toHaveBeenCalled();
    });
  });

  describe('cotizaciones con el trabajo finalizado', () => {
    const completedQuotation = {
      id: 103,
      amount: 45000,
      estimatedMinutes: 120,
      status: 'COMPLETED' as const,
      createdAt: '2026-10-20T10:00:00Z',
      serviceRequest: {
        id: 203,
        title: 'Instalación de termotanque',
        status: 'COMPLETED',
      },
      client: { id: 503, fullName: 'Lucía Fernández' },
    };

    function renderWithCompleted() {
      mockUseProfessionalQuotations.mockReturnValue({
        quotations: [...sampleQuotations, completedQuotation],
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
    }

    it('muestra el badge "Finalizada" y distingue en ejecución, enviadas y finalizadas', () => {
      renderWithCompleted();

      const completedCard = screen.getByTestId('quotation-card-103');
      expect(completedCard).toHaveTextContent('Finalizada');
      expect(completedCard).not.toHaveTextContent('Aceptada');
      expect(screen.getByTestId('quotation-card-102')).toHaveTextContent('Aceptada');
      expect(screen.getByTestId('quotation-card-101')).toHaveTextContent('Enviada');
    });

    it('no ofrece el tab "Finalizadas": una cotización aceptada pasa a ser un trabajo', () => {
      renderWithCompleted();

      expect(screen.queryByRole('tab', { name: 'Finalizadas' })).not.toBeInTheDocument();
      expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
        'Todas',
        'Enviadas',
        'Aceptadas',
        'Rechazadas',
        'Canceladas',
      ]);
    });

    it('una cotización finalizada ya no se trata como trabajo activo al ver su detalle', () => {
      renderWithCompleted();

      fireEvent.click(screen.getAllByRole('button', { name: /ver detalle/i })[2]);

      expect(screen.queryByText('Este servicio ya está activo')).not.toBeInTheDocument();
    });
  });
});
