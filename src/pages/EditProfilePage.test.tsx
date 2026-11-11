import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditProfilePage } from './EditProfilePage';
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

vi.mock('../components/profile/edit/BankAccountPanel', () => ({
  BankAccountPanel: () => <div data-testid="bank-panel">Panel cuenta bancaria</div>,
}));
vi.mock('../components/profile/edit/AvailabilityPanel', () => ({
  AvailabilityPanel: () => <div data-testid="availability-panel">Panel disponibilidad</div>,
}));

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
    { id: 'sp-2', name: 'Tableros eléctricos', tradeName: 'Electricidad' },
  ],
  credentials: [
    {
      id: 'cred-1',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula Oficial de Electricista',
      issuer: 'COPIME',
      licenseNumber: 'COP-1234',
      year: 2020,
      isVerified: true,
    },
  ],
  ratingSummary: {
    averageRating: 4.7,
    totalReviews: 5,
    hasReviews: true,
  },
  recentReviews: [],
  portfolio: [
    {
      id: 'port-1',
      title: 'Tablero eléctrico',
      displayOrder: 1,
      photos: [
        { id: 'photo-1', imageUrl: 'https://cdn.altoque.com/port/1.jpg', displayOrder: 1 },
      ],
    },
  ],
};

const mockClientHookState = {
  profile: mockClientProfile,
  isFetching: false,
  isSubmitting: false,
  errorMessage: null,
  successMessage: null,
  updateProfile: vi.fn().mockResolvedValue(true),
  refetch: vi.fn(),
  clearMessages: vi.fn(),
};

const mockProfessionalHookState = {
  profile: mockProfessionalProfile,
  isFetching: false,
  isSubmitting: false,
  errorMessage: null,
  successMessage: null,
  updateProfile: vi.fn().mockResolvedValue(true),
  addCredential: vi.fn().mockResolvedValue({ id: 'cred-new' }),
  updateCredential: vi.fn().mockResolvedValue({ id: 'cred-1' }),
  deleteCredential: vi.fn().mockResolvedValue(true),
  uploadDocument: vi.fn().mockResolvedValue(true),
  removeSpecialty: vi.fn().mockResolvedValue(true),
  refetch: vi.fn(),
  clearMessages: vi.fn(),
};

const mockDocHookState = {
  isLoading: false,
  blobUrl: null as string | null,
  errorMessage: null as string | null,
  fetchDocument: vi.fn().mockResolvedValue(undefined),
  closeDocument: vi.fn(),
};

vi.mock('../hooks/useMyClientProfile', () => ({
  useMyClientProfile: () => mockClientHookState,
}));

vi.mock('../hooks/useMyProfessionalProfile', () => ({
  useMyProfessionalProfile: () => mockProfessionalHookState,
}));

vi.mock('../hooks/useCredentialDocument', () => ({
  useCredentialDocument: () => mockDocHookState,
}));

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getMySchedule: vi.fn().mockResolvedValue([]),
    updateMySchedule: vi.fn().mockResolvedValue([]),
  },
}));

describe('EditProfilePage', () => {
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
  });

  it('despacha y renderiza el formulario de cliente cuando user.role es CLIENT', () => {
    mockAuthUser = {
      id: 101,
      fullName: 'Valentina Rossi',
      email: 'valen@altoque.com',
      role: 'CLIENT',
      token: 'jwt-123',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Ubicación/i)).toBeInTheDocument();
    expect(screen.queryByText('Disponibilidad operativa')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Eliminar cuenta/i }),
    ).toBeInTheDocument();
  });

  it('despacha y renderiza el formulario técnico y la lista de credenciales cuando user.role es PROFESSIONAL', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: 'Editar perfil profesional' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Disponibilidad operativa')).toBeInTheDocument();
    expect(screen.getByText('Certificaciones y matrículas')).toBeInTheDocument();
    expect(screen.getByText('Matrícula Oficial de Electricista')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Eliminar cuenta/i }),
    ).toBeInTheDocument();
  });

  it('permite abrir el modal de agregar credencial y el modal de subir comprobante', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    // Abrir modal de agregar credencial
    const addCredBtn = screen.getByRole('button', { name: /^Agregar$/i });
    fireEvent.click(addCredBtn);
    const credModal = screen.getByRole('dialog', { name: 'Agregar certificación o matrícula' });
    expect(credModal).toBeInTheDocument();

    // Cancelar modal de credencial
    const cancelAddBtn = within(credModal).getByRole('button', { name: 'Cancelar' });
    fireEvent.click(cancelAddBtn);

    // Abrir modal de comprobante
    const uploadBtn = screen.getByRole('button', {
      name: /Subir o reemplazar documento para Matrícula Oficial de Electricista/i,
    });
    fireEvent.click(uploadBtn);
    expect(
      screen.getByRole('dialog', { name: 'Subir comprobante respaldatorio' }),
    ).toBeInTheDocument();
  });

  it('permite editar una certificación o matrícula existente', async () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Editar Matrícula Oficial de Electricista/i }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Editar certificación o matrícula' });
    const titleInput = within(dialog).getByLabelText(/Título de la certificación/i);
    fireEvent.change(titleInput, { target: { value: 'Matrícula actualizada' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockProfessionalHookState.updateCredential).toHaveBeenCalledWith('cred-1', {
        type: 'OFFICIAL_LICENSE',
        title: 'Matrícula actualizada',
        issuer: 'COPIME',
        licenseNumber: 'COP-1234',
        year: 2020,
      });
    });
  });

  it('permite eliminar una certificación o matrícula con confirmación', async () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Eliminar Matrícula Oficial de Electricista/i }),
    );
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => {
      expect(mockProfessionalHookState.deleteCredential).toHaveBeenCalledWith('cred-1');
    });
  });

  it('permite abrir el visor de documento al pulsar "Ver documento"', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    const viewDocBtn = screen.getByRole('button', {
      name: /Ver documento de Matrícula Oficial de Electricista/i,
    });
    fireEvent.click(viewDocBtn);

    expect(mockDocHookState.fetchDocument).toHaveBeenCalledWith(
      'pro-201',
      'cred-1',
    );
    expect(
      screen.getByRole('dialog', { name: 'Comprobante respaldatorio' }),
    ).toBeInTheDocument();
  });

  it('conecta el enlace "Mi Portfolio (X de 4 trabajos)" hacia /mi-portfolio', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    const portfolioLink = screen.getByRole('link', {
      name: 'Mi Portfolio (1 de 4 trabajos)',
    });
    expect(portfolioLink).toBeInTheDocument();
    expect(portfolioLink).toHaveAttribute('href', '/mi-portfolio');
  });

  it('el profesional ve las pestañas de edición y el cliente no', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    const professional = render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    const tabs = screen.getAllByRole('tab').map((tab) => tab.textContent);
    expect(tabs).toEqual(['Datos del perfil', 'Cuenta bancaria', 'Disponibilidad']);
    expect(screen.getByRole('tab', { name: 'Datos del perfil' })).toHaveAttribute('aria-selected', 'true');
    professional.unmount();

    mockAuthUser = {
      id: 101,
      fullName: 'Valentina Rossi',
      email: 'valen@altoque.com',
      role: 'CLIENT',
      token: 'jwt-123',
    };
    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('abre la pestaña indicada por ?tab= y permite cambiar entre pestañas', () => {
    mockAuthUser = {
      id: 201,
      fullName: 'Esteban Quito',
      email: 'esteban@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };

    render(
      <MemoryRouter initialEntries={['/mi-perfil/editar?tab=cuenta-bancaria']}>
        <EditProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('tab', { name: 'Cuenta bancaria' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('bank-panel')).toBeVisible();
    expect(screen.queryByTestId('availability-panel')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Disponibilidad' }));
    expect(screen.getByRole('tab', { name: 'Disponibilidad' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('availability-panel')).toBeVisible();
    expect(screen.getByTestId('bank-panel')).not.toBeVisible();
  });

  it('muestra aviso de re-login cuando user.role es undefined', () => {
    mockAuthUser = {
      id: 401,
      fullName: 'Usuario Sin Rol',
      email: 'sinrol@altoque.com',
      role: undefined,
      token: 'jwt-sinrol',
    };

    render(
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText('Para ver tu perfil necesitamos que vuelvas a iniciar sesión'),
    ).toBeInTheDocument();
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
      <MemoryRouter initialEntries={['/mi-perfil/editar']}>
        <Routes>
          <Route path="/mi-perfil/editar" element={<EditProfilePage />} />
          <Route path="/admin" element={<div>Panel de administración</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Panel de administración')).toBeInTheDocument();
  });
});
