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
