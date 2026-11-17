import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProfessionalProfileCard } from './ProfessionalProfileCard';
import type { ProfessionalProfileOwnResponse } from '../../types/professional';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const baseProfile: ProfessionalProfileOwnResponse = {
  id: 'pro-1',
  fullName: 'Carlos Gómez',
  profileImageUrl: 'https://cdn.altoque.com/avatars/carlos.jpg',
  phone: '+54 11 1234-5678',
  active: true,
  trades: [
    { id: 'trade-1', name: 'Plomería' },
    { id: 'trade-2', name: 'Gas' },
  ],
  specialties: [
    { id: 'sp-1', name: 'Instalación de cañerías', tradeName: 'Plomería' },
    { id: 'sp-2', name: 'Reparación de filtraciones', tradeName: 'Plomería' },
  ],
  credentials: [
    {
      id: 'cred-1',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula de Gasista Matriculado',
      issuer: 'Metrogas',
      licenseNumber: 'MG-9876',
      isVerified: true,
    },
  ],
  ratingSummary: {
    averageRating: 4.9,
    totalReviews: 12,
    hasReviews: true,
  },
  recentReviews: [
    {
      id: 'rev-1',
      clientName: 'Ana Clara',
      rating: 5,
      comment: 'Excelente atención y muy puntual.',
      serviceCategory: 'Plomería',
      createdAt: '2026-03-01T10:00:00Z',
    },
  ],
  portfolio: [
    {
      id: 'port-1',
      title: 'Reparación termo',
      description: 'Cambio de termocupla',
      displayOrder: 1,
      photos: [
        {
          id: 'photo-1',
          imageUrl: 'https://cdn.altoque.com/portfolio/termo.jpg',
          displayOrder: 1,
        },
      ],
    },
  ],
};

describe('ProfessionalProfileCard', () => {
  it('renderiza datos del profesional autenticado, badges de oficios y especialidades', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Carlos Gómez' })).toBeInTheDocument();
    expect(screen.getByText('Rol Profesional')).toBeInTheDocument();
    expect(screen.getAllByText('Plomería').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Gas')).toBeInTheDocument();

    // Especialidades
    expect(screen.getByText('Instalación de cañerías')).toBeInTheDocument();
    expect(screen.getByText('Reparación de filtraciones')).toBeInTheDocument();

    // Credenciales
    expect(screen.getByText('Matrícula de Gasista Matriculado')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Información y documentos provistos directamente por el profesional. AlToque no verifica ni valida la autenticidad de estas acreditaciones.',
      ),
    ).toBeInTheDocument();

    // Reseñas y Portfolio
    expect(screen.getByText('Ana Clara')).toBeInTheDocument();
    expect(screen.getByText('Reparación termo')).toBeInTheDocument();
  });

  it('muestra indicador de disponibilidad "Disponible para recibir solicitudes" cuando active es true', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={{ ...baseProfile, active: true }} />
      </MemoryRouter>,
    );

    const availableElements = screen.getAllByText('Disponible para recibir solicitudes');
    expect(availableElements.length).toBeGreaterThanOrEqual(1);
  });

  it('muestra indicador de disponibilidad "No disponible" cuando active es false', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={{ ...baseProfile, active: false }} />
      </MemoryRouter>,
    );

    const unavailableElements = screen.getAllByText('No disponible');
    expect(unavailableElements.length).toBeGreaterThanOrEqual(1);
  });

  it('muestra el teléfono cuando está presente', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} />
      </MemoryRouter>,
    );

    expect(screen.getByText('+54 11 1234-5678')).toBeInTheDocument();
  });

  it('tolera teléfono ausente, nulo o vacío mostrando "Sin completar"', () => {
    const profileWithoutPhone: ProfessionalProfileOwnResponse = {
      ...baseProfile,
      phone: null,
    };

    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={profileWithoutPhone} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Sin completar')).toBeInTheDocument();
  });

  it('renderiza avatar con imagen y hace fallback a iniciales si la imagen falla o no tiene URL', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} />
      </MemoryRouter>,
    );

    const img = screen.getByRole('img', { name: /Foto de perfil de Carlos Gómez/i });
    expect(img).toHaveAttribute('src', 'https://cdn.altoque.com/avatars/carlos.jpg');

    // Error al cargar imagen
    fireEvent.error(img);
    expect(screen.getByTestId('default-avatar')).toBeInTheDocument();
    expect(screen.getByText('CG')).toBeInTheDocument();

    // Perfil sin URL
    rerender(
      <MemoryRouter>
        <ProfessionalProfileCard profile={{ ...baseProfile, profileImageUrl: null }} />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('default-avatar')).toBeInTheDocument();
  });

  it('el botón "Editar perfil" navega a /mi-perfil/editar por defecto en contexto de router', () => {
    mockNavigate.mockClear();

    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} />
      </MemoryRouter>,
    );

    const editBtn = screen.getByRole('button', { name: 'Editar perfil' });
    fireEvent.click(editBtn);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/mi-perfil/editar');
  });

  it('el botón "Editar perfil" llama a onEdit si se provee la prop', () => {
    const handleEdit = vi.fn();

    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} onEdit={handleEdit} />
      </MemoryRouter>,
    );

    const editBtn = screen.getByRole('button', { name: 'Editar perfil' });
    fireEvent.click(editBtn);

    expect(handleEdit).toHaveBeenCalledTimes(1);
  });

  it('renderiza botón de volver si se suministra onBack', () => {
    const handleBack = vi.fn();

    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} onBack={handleBack} />
      </MemoryRouter>,
    );

    const backBtn = screen.getByRole('button', { name: /Volver a la vista anterior/i });
    fireEvent.click(backBtn);

    expect(handleBack).toHaveBeenCalledTimes(1);
  });

  it('muestra el badge de identidad verificada solo cuando el backend la confirma (US 34)', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={{ ...baseProfile, identityVerified: true }} />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText('Cuenta con identidad verificada')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ProfessionalProfileCard profile={{ ...baseProfile, identityVerified: false }} />
      </MemoryRouter>,
    );
    expect(screen.queryByLabelText('Cuenta con identidad verificada')).not.toBeInTheDocument();
  });

  it('renderiza el banner de identidad entre los oficios y los datos de contacto (US 34)', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard
          profile={baseProfile}
          identityBanner={<p data-testid="identity-banner">banner</p>}
        />
      </MemoryRouter>,
    );
    const banner = screen.getByTestId('identity-banner');
    const phoneLabel = screen.getByText('Teléfono');
    expect(
      banner.compareDocumentPosition(phoneLabel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('muestra la insignia del plan en el perfil propio', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={{ ...baseProfile, badge: 'PRO' }} />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('pro-badge')).toHaveAttribute('aria-label', 'Profesional PRO');
  });

  it('no muestra insignia en el Plan Estándar', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileCard profile={baseProfile} />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId('pro-badge')).not.toBeInTheDocument();
  });
});
