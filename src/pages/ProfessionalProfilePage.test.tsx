import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfessionalProfilePage } from './ProfessionalProfilePage';
import { AuthProvider } from '../context/AuthContext';
import { professionalService } from '../services/professionalService';
import type { ProfessionalProfile } from '../types/professional';

let mockAuthUser: {
  id: number;
  fullName: string;
  email: string;
  role?: 'CLIENT' | 'PROFESSIONAL';
  professionalId?: string | null;
  token: string;
} | null = null;

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    isAuthenticated: mockAuthUser !== null,
    logout: vi.fn(),
    updateSessionUser: vi.fn(),
  }),
}));

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn(),
    getMyProfessionalProfile: vi.fn(),
    getCredentialDocument: vi.fn(),
  },
}));

const mockedGetProfile = vi.mocked(professionalService.getProfessionalProfile);
const mockedGetMyProfile = vi.mocked(professionalService.getMyProfessionalProfile);
const mockedGetCredentialDocument = vi.mocked(professionalService.getCredentialDocument);

const profile: ProfessionalProfile = {
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  fullName: 'Mariano Rodríguez',
  profileImageUrl: null,
  trades: [{ id: 'e0a7f14b-7cb8-479e-a89e-436449191d8e', name: 'Gasista Matriculado' }],
  specialties: [
    {
      id: 'c1a1f0a2-58bb-4b68-b807-6c2e3998dae4',
      tradeName: 'Gasista Matriculado',
      name: 'Instalación y calibración de calderas',
    },
  ],
  credentials: [
    {
      id: 'b7c2a10b-58cc-4372-a567-0e02b2c3d480',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula Nacional Gasista de 1ra Categoría',
      issuer: 'ENARGAS',
      licenseNumber: 'MN-48291',
      isVerified: true,
    },
  ],
  ratingSummary: { averageRating: 4.8, totalReviews: 34, hasReviews: true },
  recentReviews: [
    {
      id: '11111111-2222-3333-4444-555555555555',
      clientName: 'Gonzalo P.',
      rating: 5,
      comment: 'Excelente trabajo.',
      serviceCategory: 'Gasista Matriculado',
      createdAt: '2026-10-14T15:30:00Z',
    },
  ],
  portfolio: [
    {
      id: '77777777-8888-9999-aaaa-bbbbbbbbbbbb',
      title: 'Instalación de caldera dual',
      description: 'Renovación integral de sala de máquinas.',
      imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
      displayOrder: 1,
    },
  ],
};

function axiosError(status?: number): Error {
  return Object.assign(new Error('Request failed'), {
    isAxiosError: true,
    response: status === undefined ? undefined : { status },
  });
}

function renderPage(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/profesionales/${id}`]}>
      <AuthProvider>
        <Routes>
          <Route path="/profesionales/:id" element={<ProfessionalProfilePage />} />
          <Route path="/" element={<p>Inicio de AlToque</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ProfessionalProfilePage', () => {
  beforeEach(() => {
    mockAuthUser = null;
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renderiza el perfil completo del profesional', async () => {
    mockedGetProfile.mockResolvedValueOnce(profile);

    renderPage(profile.id);

    expect(
      screen.getByRole('status', { name: 'Cargando perfil del profesional' }),
    ).toBeInTheDocument();

    expect(
      await screen.findByRole('heading', { name: 'Mariano Rodríguez' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Gasista Matriculado').length).toBeGreaterThan(0);
    expect(screen.getByText('Instalación y calibración de calderas')).toBeInTheDocument();
    expect(screen.getByText('Matrícula Nacional Gasista de 1ra Categoría')).toBeInTheDocument();
    expect(screen.getAllByText('4.8').length).toBeGreaterThan(0);
    expect(screen.getByText('Gonzalo P.')).toBeInTheDocument();
    expect(screen.getByAltText('Instalación de caldera dual')).toBeInTheDocument();
  });

  it('renderiza la pantalla de profesional no encontrado ante un 404', async () => {
    mockedGetProfile.mockRejectedValueOnce(axiosError(404));

    renderPage(profile.id);

    expect(
      await screen.findByRole('heading', { name: 'Profesional no encontrado' }),
    ).toBeInTheDocument();
  });

  it('no consulta el backend cuando el UUID es inválido', async () => {
    renderPage('id-invalido');

    expect(
      await screen.findByRole('heading', { name: 'Profesional no encontrado' }),
    ).toBeInTheDocument();
    expect(mockedGetProfile).not.toHaveBeenCalled();
  });

  it('transiciona de error a contenido al reintentar', async () => {
    mockedGetProfile.mockRejectedValueOnce(axiosError(500)).mockResolvedValueOnce(profile);

    renderPage(profile.id);

    expect(
      await screen.findByRole('heading', { name: 'Error de conexión' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Mariano Rodríguez' })).toBeInTheDocument();
    });
    expect(mockedGetProfile).toHaveBeenCalledTimes(2);
  });

  it('usa el perfil propio cuando la ruta es /profesionales/me', async () => {
    mockAuthUser = {
      id: 1,
      fullName: 'Mariano Rodríguez',
      email: 'mariano@ejemplo.com',
      role: 'PROFESSIONAL',
      token: 'jwt-token',
    };
    mockedGetMyProfile.mockResolvedValueOnce(profile);

    renderPage('me');

    expect(
      await screen.findByRole('heading', { name: 'Mariano Rodríguez' }),
    ).toBeInTheDocument();
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
    expect(mockedGetProfile).not.toHaveBeenCalled();
  });

  it('usa el perfil propio y avisa si está inactivo cuando el id coincide con el profesional logueado', async () => {
    mockAuthUser = {
      id: 1,
      fullName: 'Mariano Rodríguez',
      email: 'mariano@ejemplo.com',
      role: 'PROFESSIONAL',
      token: 'jwt-token',
      professionalId: profile.id,
    };
    mockedGetMyProfile.mockResolvedValueOnce({ ...profile, active: false });

    renderPage(profile.id);

    expect(
      await screen.findByText(/Tu perfil está inactivo/),
    ).toBeInTheDocument();
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
    expect(mockedGetProfile).not.toHaveBeenCalled();
  });

  it('no muestra el botón "Ver documento" si el usuario visitante es anónimo', async () => {
    mockAuthUser = null;
    mockedGetProfile.mockResolvedValueOnce(profile);

    renderPage(profile.id);

    await screen.findByRole('heading', { name: 'Mariano Rodríguez' });

    expect(screen.queryByRole('button', { name: /Ver documento/i })).not.toBeInTheDocument();
  });

  it('no muestra el botón "Ver documento" si el usuario visitante es otro profesional', async () => {
    mockAuthUser = {
      id: 99,
      fullName: 'Otro Profesional',
      email: 'otro@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-pro',
    };
    mockedGetProfile.mockResolvedValueOnce(profile);

    renderPage(profile.id);

    await screen.findByRole('heading', { name: 'Mariano Rodríguez' });

    expect(screen.queryByRole('button', { name: /Ver documento/i })).not.toBeInTheDocument();
  });

  it('muestra el botón "Ver documento" cuando el usuario autenticado tiene rol CLIENT y abre el visor', async () => {
    mockAuthUser = {
      id: 101,
      fullName: 'Cliente Autenticado',
      email: 'cliente@altoque.com',
      role: 'CLIENT',
      token: 'jwt-cli',
    };
    mockedGetProfile.mockResolvedValueOnce(profile);
    const mockBlob = new Blob(['pdf-data'], { type: 'application/pdf' });
    mockedGetCredentialDocument.mockResolvedValueOnce(mockBlob);

    renderPage(profile.id);

    await screen.findByRole('heading', { name: 'Mariano Rodríguez' });

    const viewDocBtn = screen.getByRole('button', {
      name: /Ver documento de Matrícula Nacional Gasista de 1ra Categoría/i,
    });
    expect(viewDocBtn).toBeInTheDocument();

    fireEvent.click(viewDocBtn);

    expect(
      await screen.findByRole('dialog', { name: 'Comprobante respaldatorio' }),
    ).toBeInTheDocument();
    expect(mockedGetCredentialDocument).toHaveBeenCalledWith(
      profile.id,
      profile.credentials[0].id,
    );
  });
});
