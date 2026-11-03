import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ClientProfilePage } from './ClientProfilePage';
import { useClientProfile } from '../hooks/useClientProfile';
import { useAuth } from '../hooks/useAuth';
import type { ClientProfile } from '../types/clientProfile';

vi.mock('../hooks/useClientProfile', () => ({
  useClientProfile: vi.fn(),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockUseClientProfile = useClientProfile as unknown as ReturnType<typeof vi.fn>;
const mockUseAuth = useAuth as unknown as ReturnType<typeof vi.fn>;

const validClientId = '1001';

const mockProfile: ClientProfile = {
  clientId: 1001,
  fullName: 'Esteban Quito',
  avatarUrl: null,
  approximateZone: 'Belgrano, CABA',
  memberSince: '2026-01-10T00:00:00Z',
  averageRating: 4.5,
  totalReviewsCount: 2,
  totalRequestsCount: 6,
  completedHiringsCount: 5,
  reviews: [
    {
      reviewId: 3001,
      rating: 5,
      comment: 'Trabajo coordinado sin demoras.',
      createdAt: '2026-10-05T00:00:00Z',
      professionalName: 'Ana Pintora',
    },
  ],
};

const renderWithRouter = (initialRoute = `/clients/${validClientId}`) => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <Routes>
        <Route path="/clients/:clientId" element={<ClientProfilePage />} />
        <Route path="/clientes/:clientId" element={<ClientProfilePage />} />
        <Route path="/" element={<div>Página de Inicio</div>} />
      </Routes>
    </MemoryRouter>,
  );
};

describe('ClientProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isInitializing: false,
      isAuthenticating: false,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      establishSession: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('renderiza el esqueleto de carga cuando isLoading es true', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: true,
      data: null,
      errorType: null,
      errorMessage: null,
      statusCode: null,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/Cargando perfil del cliente.../i)).toBeInTheDocument();
  });

  it('renderiza los datos completos del perfil de cliente cuando la consulta es exitosa', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(
      screen.getByRole('heading', { name: 'Esteban Quito' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Belgrano, CABA')).toBeInTheDocument();
    expect(screen.getByText('4,5')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Ana Pintora')).toBeInTheDocument();
    expect(screen.getByText('Trabajo coordinado sin demoras.')).toBeInTheDocument();
  });

  it('renderiza estado para cliente sin reseñas', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: {
        ...mockProfile,
        averageRating: 0,
        totalReviewsCount: 0,
        reviews: [],
      },
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Este cliente todavía no tiene calificaciones.')).toBeInTheDocument();
    expect(screen.getByText('Todavía no hay comentarios')).toBeInTheDocument();
  });

  it('renderiza mensaje para error 400 (identificador numérico inválido)', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: 'INVALID_ID',
      errorMessage: 'El identificador del cliente no tiene un formato válido.',
      statusCode: 400,
      retry: vi.fn(),
    });

    renderWithRouter('/clients/invalido');

    expect(screen.getByText('Identificador no válido')).toBeInTheDocument();
    expect(screen.getByText('El identificador del cliente no tiene un formato válido.')).toBeInTheDocument();
  });

  it('renderiza mensaje para error 401 (no autenticado)', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: 'UNAUTHORIZED',
      errorMessage: 'Debés iniciar sesión para ver el perfil del cliente.',
      statusCode: 401,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Autenticación requerida')).toBeInTheDocument();
    expect(screen.getByText('Debés iniciar sesión para ver el perfil del cliente.')).toBeInTheDocument();
  });

  it('renderiza mensaje para error 403 (usuario no es profesional)', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: 'FORBIDDEN',
      errorMessage: 'Acceso exclusivo para profesionales. Esta información y sus reseñas no están disponibles para tu rol.',
      statusCode: 403,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Acceso restringido a Profesionales')).toBeInTheDocument();
    expect(screen.getByText(/Acceso exclusivo para profesionales/i)).toBeInTheDocument();
  });

  it('renderiza mensaje para error 404 (cliente inexistente)', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: 'NOT_FOUND',
      errorMessage: 'El cliente solicitado no existe o no se encuentra disponible.',
      statusCode: 404,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.getByText('Cliente no encontrado')).toBeInTheDocument();
    expect(screen.getByText('El cliente solicitado no existe o no se encuentra disponible.')).toBeInTheDocument();
  });

  it('renderiza mensaje para error de red y ejecuta retry al hacer clic en Reintentar', () => {
    const handleRetry = vi.fn();
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: 'NETWORK_ERROR',
      errorMessage: 'Error de conexión. Verificá tu conexión a internet o intentá nuevamente más tarde.',
      statusCode: null,
      retry: handleRetry,
    });

    renderWithRouter();

    expect(screen.getByText('Error de conexión')).toBeInTheDocument();
    expect(screen.getByText(/Verificá tu conexión a internet/i)).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
    fireEvent.click(retryBtn);
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('renderiza el perfil propio en /clientes/me con teléfono y sin la nota para profesionales', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1001, role: 'CLIENT' },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      establishSession: vi.fn(),
      logout: vi.fn(),
    });
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: { ...mockProfile, phone: '+541112345678' },
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    renderWithRouter('/clientes/me');

    expect(screen.getByRole('heading', { name: 'Esteban Quito' })).toBeInTheDocument();
    expect(screen.getByText('+541112345678')).toBeInTheDocument();
    expect(screen.getByText('Tu perfil de cliente')).toBeInTheDocument();
    expect(screen.queryByText('Información para Profesionales')).not.toBeInTheDocument();
    expect(mockUseClientProfile).toHaveBeenCalledWith('me', {
      useOwnProfile: true,
      autoFetch: true,
    });
  });

  it('muestra el esqueleto mientras la autenticación se está inicializando', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isInitializing: true,
      isAuthenticating: false,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      establishSession: vi.fn(),
      logout: vi.fn(),
    });
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: null,
      errorMessage: null,
      statusCode: null,
      retry: vi.fn(),
    });

    renderWithRouter('/clientes/me');

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(mockUseClientProfile).toHaveBeenCalledWith('me', {
      useOwnProfile: true,
      autoFetch: false,
    });
  });

  it('muestra el botón de reportar en perfil de cliente ajeno y abre el modal al hacer clic', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 999, role: 'PROFESSIONAL', professionalId: 'prof-999' },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      establishSession: vi.fn(),
      logout: vi.fn(),
    });
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    renderWithRouter();

    const reportBtn = screen.getByRole('button', { name: `Reportar a ${mockProfile.fullName}` });
    expect(reportBtn).toBeInTheDocument();

    fireEvent.click(reportBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reportar usuario' })).toBeInTheDocument();
  });

  it('no muestra el botón de reportar en el perfil de cliente propio', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 1001, role: 'CLIENT' },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      establishSession: vi.fn(),
      logout: vi.fn(),
    });
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.queryByRole('button', { name: /Reportar/i })).not.toBeInTheDocument();
  });

  it('cuando el visitante es un ADMIN, no muestra la nota de Información para Profesionales ni el botón de reportar', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 999, role: 'ADMIN' },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      establishSession: vi.fn(),
      logout: vi.fn(),
    });
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    renderWithRouter();

    expect(screen.queryByText('Información para Profesionales')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reportar/i })).not.toBeInTheDocument();
  });
});
