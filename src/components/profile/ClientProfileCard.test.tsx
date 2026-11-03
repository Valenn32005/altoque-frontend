import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ClientProfileCard } from './ClientProfileCard';
import type { ClientProfile } from '../../types/clientProfile';

vi.mock('../reports/ReportUserButton', () => ({
  ReportUserButton: vi.fn(({ target, targetFullName }) => (
    <button type="button" data-testid="report-user-btn">
      Reportar {targetFullName} ({target.clientId})
    </button>
  )),
}));

const mockCompleteProfile: ClientProfile = {
  clientId: 101,
  fullName: 'Valentina Rossi',
  avatarUrl: 'https://example.com/valentina.jpg',
  phone: '+54 11 4455-6677',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-02-10T12:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 5,
  totalRequestsCount: 12,
  completedHiringsCount: 9,
  reviews: [
    {
      reviewId: 1,
      rating: 5,
      comment: 'Excelente trato y puntualidad en el pago.',
      createdAt: '2026-03-01T10:00:00Z',
      professionalName: 'Carlos Gómez',
    },
  ],
};

describe('ClientProfileCard', () => {
  it('renderiza todos los datos disponibles del perfil del cliente en su vista propia', () => {
    render(
      <MemoryRouter>
        <ClientProfileCard profile={mockCompleteProfile} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Valentina Rossi')).toBeInTheDocument();
    expect(screen.getByText('Rol Cliente')).toBeInTheDocument();
    expect(screen.getByText('+54 11 4455-6677')).toBeInTheDocument();
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
    expect(screen.getByText(/febrero de 2026/i)).toBeInTheDocument();
    expect(screen.getByText('4,8')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('Carlos Gómez')).toBeInTheDocument();
    expect(screen.getByText('Excelente trato y puntualidad en el pago.')).toBeInTheDocument();

    const img = screen.getByAltText('Foto de perfil de Valentina Rossi');
    expect(img).toHaveAttribute('src', 'https://example.com/valentina.jpg');

    const editBtn = screen.getByRole('button', { name: /Editar perfil/i });
    expect(editBtn).toBeInTheDocument();

    // No debe mostrar la nota exclusiva para profesionales cuando es perfil propio
    expect(screen.queryByText(/Información para Profesionales/i)).not.toBeInTheDocument();
    // Ni el botón de reporte
    expect(screen.queryByTestId('report-user-btn')).not.toBeInTheDocument();
  });

  it('muestra "Sin completar" cuando el teléfono está ausente, es null o está compuesto por espacios', () => {
    const profileWithoutPhone: ClientProfile = {
      ...mockCompleteProfile,
      phone: null,
    };

    render(
      <MemoryRouter>
        <ClientProfileCard profile={profileWithoutPhone} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Sin completar')).toBeInTheDocument();
  });

  it('muestra "Sin completar" cuando la ubicación está ausente, es null o contiene solo espacios', () => {
    const profileWithoutZone: ClientProfile = {
      ...mockCompleteProfile,
      approximateZone: '   ',
    };

    render(
      <MemoryRouter>
        <ClientProfileCard profile={profileWithoutZone} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Sin completar')).toBeInTheDocument();
  });

  it('renderiza estado sin reseñas cuando el arreglo de reviews está vacío', () => {
    const profileNoReviews: ClientProfile = {
      ...mockCompleteProfile,
      reviews: [],
      totalReviewsCount: 0,
    };

    render(
      <MemoryRouter>
        <ClientProfileCard profile={profileNoReviews} />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/Todavía no hay comentarios/i),
    ).toBeInTheDocument();
  });

  it('el botón "Editar perfil" navega a /mi-perfil/editar', () => {
    render(
      <MemoryRouter initialEntries={['/mi-perfil']}>
        <Routes>
          <Route
            path="/mi-perfil"
            element={<ClientProfileCard profile={mockCompleteProfile} />}
          />
          <Route
            path="/mi-perfil/editar"
            element={<div>Página de edición de perfil</div>}
          />
        </Routes>
      </MemoryRouter>,
    );

    const editButton = screen.getByRole('button', { name: /Editar perfil/i });
    fireEvent.click(editButton);

    expect(screen.getByText('Página de edición de perfil')).toBeInTheDocument();
  });

  it('invoca el callback onEdit si es provisto al hacer clic en "Editar perfil"', () => {
    const handleEdit = vi.fn();

    render(
      <MemoryRouter>
        <ClientProfileCard profile={mockCompleteProfile} onEdit={handleEdit} />
      </MemoryRouter>,
    );

    const editButton = screen.getByRole('button', { name: /Editar perfil/i });
    fireEvent.click(editButton);

    expect(handleEdit).toHaveBeenCalledTimes(1);
  });

  it('muestra el avatar con iniciales cuando avatarUrl es null o cuando la imagen falla al cargar', () => {
    const profileNoAvatar: ClientProfile = {
      ...mockCompleteProfile,
      avatarUrl: null,
    };

    const { rerender } = render(
      <MemoryRouter>
        <ClientProfileCard profile={profileNoAvatar} />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('default-avatar')).toHaveTextContent('VR');

    // Con avatar pero con error de carga
    rerender(
      <MemoryRouter>
        <ClientProfileCard profile={mockCompleteProfile} />
      </MemoryRouter>,
    );

    const img = screen.getByAltText('Foto de perfil de Valentina Rossi');
    fireEvent.error(img);

    expect(screen.getByTestId('default-avatar')).toHaveTextContent('VR');
  });

  it('muestra el botón ReportUserButton en vista ajena (isOwnProfile=false)', () => {
    render(
      <MemoryRouter>
        <ClientProfileCard
          profile={mockCompleteProfile}
          isOwnProfile={false}
          onBack={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('report-user-btn')).toBeInTheDocument();
    expect(screen.getByText('Reportar Valentina Rossi (101)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar perfil/i })).not.toBeInTheDocument();
  });
});
