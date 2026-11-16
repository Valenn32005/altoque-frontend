import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyProfilePage } from './MyProfilePage';
import type { ClientProfile } from '../types/clientProfile';
import type { ProfessionalProfileOwnResponse } from '../types/professional';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

let mockAuthUser: {
  id: number;
  fullName: string;
  email: string;
  role?: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
  token: string;
} | null = null;

const mockLogout = vi.fn();

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    isAuthenticated: mockAuthUser !== null,
    logout: mockLogout,
    updateSessionUser: vi.fn(),
  }),
}));

const mockClientProfile: ClientProfile = {
  clientId: 101,
  fullName: 'Valentina Rossi',
  avatarUrl: null,
  phone: '+54 11 4455-6677',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-01-10T12:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 3,
  totalRequestsCount: 8,
  completedHiringsCount: 6,
  reviews: [],
};

const mockProfessionalProfile: ProfessionalProfileOwnResponse = {
  id: 'pro-201',
  fullName: 'Esteban Quito',
  profileImageUrl: null,
  phone: '+54 11 5566-7788',
  active: true,
  trades: [{ id: 'trade-1', name: 'Electricidad' }],
  specialties: [
    { id: 'sp-1', name: 'Instalaciones monofásicas', tradeName: 'Electricidad' },
  ],
  credentials: [],
  ratingSummary: {
    averageRating: 4.7,
    totalReviews: 5,
    hasReviews: true,
  },
  recentReviews: [],
  portfolio: [],
};

let mockClientHookState = {
  profile: mockClientProfile as ClientProfile | null,
  isFetching: false,
  isSubmitting: false,
  errorMessage: null as string | null,
  refetch: vi.fn(),
};

let mockProfessionalHookState = {
  profile: mockProfessionalProfile as ProfessionalProfileOwnResponse | null,
  isFetching: false,
  isSubmitting: false,
  errorMessage: null as string | null,
  refetch: vi.fn(),
};

vi.mock('../hooks/useMyClientProfile', () => ({
  useMyClientProfile: () => mockClientHookState,
}));

let mockIdentityStatus: { status: string; attemptsRemaining: number } | null = {
  status: 'NO_VERIFICADA',
  attemptsRemaining: 3,
};

vi.mock('../hooks/useIdentityVerification', () => ({
  useIdentityVerification: () => ({ status: mockIdentityStatus, isLoading: false }),
}));

vi.mock('../hooks/useMyProfessionalProfile', () => ({
  useMyProfessionalProfile: () => mockProfessionalHookState,
}));

describe('MyProfilePage', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockLogout.mockClear();
    mockAuthUser = {
      id: 101,
      fullName: 'Valentina Rossi',
      email: 'valen@altoque.com',
      role: 'CLIENT',
      token: 'jwt-123',
    };
    mockClientHookState = {
      profile: mockClientProfile,
      isFetching: false,
      isSubmitting: false,
      errorMessage: null,
      refetch: vi.fn(),
    };
    mockProfessionalHookState = {
      profile: mockProfessionalProfile,
      isFetching: false,
      isSubmitting: false,
      errorMessage: null,
      refetch: vi.fn(),
    };
  });

  it('renderiza el perfil del cliente cuando user.role es CLIENT', () => {
    mockAuthUser = {
      id: 101,
      fullName: 'Valentina Rossi',
      email: 'valen@altoque.com',
      role: 'CLIENT',
      token: 'jwt-123',
    };

    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Valentina Rossi' })).toBeInTheDocument();
    expect(screen.getByText('Rol Cliente')).toBeInTheDocument();
    expect(screen.getByText('+54 11 4455-6677')).toBeInTheDocument();
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
  });

  it('renderiza el perfil del profesional cuando user.role es PROFESSIONAL', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Esteban Quito' })).toBeInTheDocument();
    expect(screen.getByText('Rol Profesional')).toBeInTheDocument();
    expect(screen.getAllByText('Electricidad').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Instalaciones monofásicas')).toBeInTheDocument();
    expect(screen.getAllByText('Disponible para recibir solicitudes').length).toBeGreaterThanOrEqual(1);
  });

  it('muestra la tarjeta de verificación de identidad solo al Profesional (US 34)', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };
    const { unmount } = render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: '¿Todavía no verificaste tu identidad?' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Verificar identidad' })).toHaveAttribute(
      'href',
      '/verificar-identidad',
    );
    unmount();

    mockAuthUser = { ...mockAuthUser, role: 'CLIENT' };
    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );
    expect(screen.queryByText('¿Todavía no verificaste tu identidad?')).not.toBeInTheDocument();
  });

  it('refleja el estado pendiente de revisión en la tarjeta (US 34)', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };
    mockIdentityStatus = { status: 'PENDIENTE_DE_REVISION', attemptsRemaining: 0 };
    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/pendiente de revisión por un administrador/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Verificar identidad' })).not.toBeInTheDocument();
    mockIdentityStatus = { status: 'NO_VERIFICADA', attemptsRemaining: 3 };
  });

  it('con identidad verificada oculta el banner y deja solo el badge (US 34)', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };
    mockIdentityStatus = { status: 'VERIFICADA', attemptsRemaining: 2 };
    mockProfessionalHookState.profile = { ...mockProfessionalProfile, identityVerified: true };
    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );
    expect(screen.queryByText('¿Todavía no verificaste tu identidad?')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Cuenta con identidad verificada')).toBeInTheDocument();
    mockIdentityStatus = { status: 'NO_VERIFICADA', attemptsRemaining: 3 };
  });

  it('muestra skeleton de carga mientras se obtienen los datos del cliente', () => {
    mockAuthUser = {
      id: 101,
      fullName: 'Valentina Rossi',
      email: 'valen@altoque.com',
      role: 'CLIENT',
      token: 'jwt-123',
    };
    mockClientHookState.isFetching = true;
    mockClientHookState.profile = null;

    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('status', { name: 'Cargando perfil del cliente...' }),
    ).toBeInTheDocument();
  });

  it('muestra skeleton de carga mientras se obtienen los datos del profesional', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };
    mockProfessionalHookState.isFetching = true;
    mockProfessionalHookState.profile = null;

    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('status', { name: 'Cargando perfil del profesional' }),
    ).toBeInTheDocument();
  });

  it('muestra banner de error y permite reintentar ante fallo de carga', () => {
    mockAuthUser = {
      id: 101,
      fullName: 'Valentina Rossi',
      email: 'valen@altoque.com',
      role: 'CLIENT',
      token: 'jwt-123',
    };
    mockClientHookState.isFetching = false;
    mockClientHookState.profile = null;
    mockClientHookState.errorMessage = 'Fallo de conexión';

    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Fallo de conexión')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: 'Reintentar' });
    fireEvent.click(retryBtn);

    expect(mockClientHookState.refetch).toHaveBeenCalledTimes(1);
  });

  it('muestra aviso de re-login cuando user.role es undefined', () => {
    mockAuthUser = {
      id: 301,
      fullName: 'Usuario Sin Rol',
      email: 'sinrol@altoque.com',
      role: undefined,
      token: 'jwt-legacy',
    };

    render(
      <MemoryRouter>
        <MyProfilePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText('Para ver tu perfil necesitamos que vuelvas a iniciar sesión'),
    ).toBeInTheDocument();

    const loginBtn = screen.getByRole('button', { name: 'Iniciar sesión' });
    fireEvent.click(loginBtn);

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('redirige a /admin cuando user.role es ADMIN', () => {
    mockAuthUser = {
      id: 999,
      fullName: 'Administrador AlToque',
      email: 'admin@altoque.com',
      role: 'ADMIN',
      token: 'jwt-admin',
    };

    render(
      <MemoryRouter initialEntries={['/mi-perfil']}>
        <Routes>
          <Route path="/mi-perfil" element={<MyProfilePage />} />
          <Route path="/admin" element={<div>Panel de administración</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Panel de administración')).toBeInTheDocument();
  });
});
