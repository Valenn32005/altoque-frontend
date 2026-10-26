import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../hooks/useAuth';
import { SolicitudesIndexPage } from './SolicitudesIndexPage';

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('./MisSolicitudesPage', () => ({
  MisSolicitudesPage: () => <h1>Mis solicitudes</h1>,
}));

vi.mock('./ProfessionalSolicitudesPage', () => ({
  ProfessionalSolicitudesPage: () => <h1>Solicitudes en tu zona</h1>,
}));

const mockedUseAuth = vi.mocked(useAuth);

describe('SolicitudesIndexPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el panel profesional para el rol PROFESSIONAL', () => {
    mockedUseAuth.mockReturnValue({
      user: {
        id: 1,
        fullName: 'Ana Profesional',
        email: 'ana@altoque.com',
        role: 'PROFESSIONAL',
      },
    } as ReturnType<typeof useAuth>);

    render(<SolicitudesIndexPage />);

    expect(
      screen.getByRole('heading', { name: 'Solicitudes en tu zona' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Mis solicitudes' }),
    ).not.toBeInTheDocument();
  });

  it('renderiza Mis solicitudes para el rol CLIENT', () => {
    mockedUseAuth.mockReturnValue({
      user: {
        id: 2,
        fullName: 'Carlos Cliente',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
      },
    } as ReturnType<typeof useAuth>);

    render(<SolicitudesIndexPage />);

    expect(
      screen.getByRole('heading', { name: 'Mis solicitudes' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Solicitudes en tu zona' }),
    ).not.toBeInTheDocument();
  });

  it('usa Mis solicitudes como fallback para sesiones sin rol definido', () => {
    mockedUseAuth.mockReturnValue({
      user: {
        id: 3,
        fullName: 'Usuario sin rol',
        email: 'usuario@altoque.com',
      },
    } as ReturnType<typeof useAuth>);

    render(<SolicitudesIndexPage />);

    expect(
      screen.getByRole('heading', { name: 'Mis solicitudes' }),
    ).toBeInTheDocument();
  });
});
