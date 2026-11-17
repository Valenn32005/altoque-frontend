import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfessionalSummaryItem } from '../../types/search';
import { ProfessionalSearchCard, formatCurrency, getInitials } from './ProfessionalSearchCard';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

describe('ProfessionalSearchCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseProfessional: ProfessionalSummaryItem = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    fullName: 'Mariano Rodríguez',
    profileImageUrl: 'https://example.com/avatar.jpg',
    trades: [
      { code: 'PLOMERIA', name: 'Plomería' },
      { code: 'GASISTA', name: 'Gasista' },
    ],
    specialties: ['Instalación de caños'],
    averageRating: 4.8,
    reviewsCount: 12,
    visitCost: 15000,
    hasDocument: true,
    isVerified: true,
  };

  it('calcula iniciales correctamente con getInitials', () => {
    expect(getInitials('Mariano Rodríguez')).toBe('MR');
    expect(getInitials('Carlos Gómez López')).toBe('CL');
    expect(getInitials('Sofía')).toBe('SO');
    expect(getInitials('')).toBe('P');
  });

  it('formatea montos correctamente en pesos argentinos', () => {
    const formatted = formatCurrency(15000);
    expect(formatted).toContain('15.000');
    expect(formatted).toContain('$');
  });

  it('renderiza nombre completo, oficios, calificación y costo', () => {
    render(<ProfessionalSearchCard professional={baseProfessional} />);

    expect(screen.getByRole('heading', { name: 'Mariano Rodríguez' })).toBeInTheDocument();
    expect(screen.getByText('Plomería, Gasista')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('(12 reseñas)')).toBeInTheDocument();
    expect(screen.getByText(/15\.000/)).toBeInTheDocument();
    expect(screen.getByAltText('Foto de perfil de Mariano Rodríguez')).toHaveAttribute(
      'src',
      'https://example.com/avatar.jpg',
    );
    expect(screen.getByTestId('badge-document')).toHaveTextContent('Matrícula presentada');
    expect(screen.getByTestId('badge-verified')).toHaveTextContent('Verificado');
  });

  it('muestra avatar con iniciales cuando profileImageUrl es null', () => {
    const noPhotoProfessional: ProfessionalSummaryItem = {
      ...baseProfessional,
      fullName: 'Carlos Gómez',
      profileImageUrl: null,
    };

    render(<ProfessionalSearchCard professional={noPhotoProfessional} />);

    expect(screen.queryByAltText(/Foto de perfil/i)).not.toBeInTheDocument();
    const initialsElem = screen.getByTestId('professional-initials');
    expect(initialsElem).toHaveTextContent('CG');
  });

  it('muestra "A convenir" cuando visitCost es null y "Sin reseñas" cuando reviewsCount es 0', () => {
    const nullCostProfessional: ProfessionalSummaryItem = {
      ...baseProfessional,
      visitCost: null,
      reviewsCount: 0,
      averageRating: 0,
    };

    render(<ProfessionalSearchCard professional={nullCostProfessional} />);

    expect(screen.getByText('A convenir')).toBeInTheDocument();
    expect(screen.getByText('Sin reseñas')).toBeInTheDocument();
  });

  it('representa 4.0 con 2 reseñas y cuatro estrellas llenas', () => {
    render(
      <ProfessionalSearchCard
        professional={{ ...baseProfessional, averageRating: 4.0, reviewsCount: 2 }}
      />,
    );

    expect(screen.getByText('4.0')).toBeInTheDocument();
    expect(screen.getByText('(2 reseñas)')).toBeInTheDocument();

    const ratingGroup = screen.getByLabelText('Calificación 4 de 5');
    const stars = Array.from(ratingGroup.querySelectorAll('svg'));
    expect(stars).toHaveLength(5);
    expect(stars.filter((star) => star.getAttribute('fill') === 'currentColor')).toHaveLength(4);
  });

  it('sin reseñas muestra 0.0, "Sin reseñas" y las cinco estrellas vacías', () => {
    render(
      <ProfessionalSearchCard
        professional={{ ...baseProfessional, averageRating: 0, reviewsCount: 0 }}
      />,
    );

    expect(screen.getByText('0.0')).toBeInTheDocument();
    expect(screen.getByText('Sin reseñas')).toBeInTheDocument();

    const ratingGroup = screen.getByLabelText('Calificación 0 de 5');
    const stars = Array.from(ratingGroup.querySelectorAll('svg'));
    expect(stars).toHaveLength(5);
    expect(stars.every((star) => star.getAttribute('fill') === 'none')).toBe(true);
  });

  it('muestra la distancia formateada a un decimal cuando distanceKm está presente', () => {
    render(
      <ProfessionalSearchCard
        professional={{ ...baseProfessional, distanceKm: 3.14159 }}
      />,
    );

    const badge = screen.getByTestId('badge-distance');
    expect(badge).toHaveTextContent('A 3.1 km');
    expect(badge).not.toHaveTextContent(/latitude|longitude/i);
  });

  it('no muestra el badge de distancia cuando distanceKm es null o indefinido', () => {
    const { rerender } = render(
      <ProfessionalSearchCard professional={{ ...baseProfessional, distanceKm: null }} />,
    );
    expect(screen.queryByTestId('badge-distance')).not.toBeInTheDocument();

    rerender(<ProfessionalSearchCard professional={baseProfessional} />);
    expect(screen.queryByTestId('badge-distance')).not.toBeInTheDocument();
  });

  it('no muestra los badges de documento o verificado cuando son false', () => {
    const unverifiedProfessional: ProfessionalSummaryItem = {
      ...baseProfessional,
      hasDocument: false,
      isVerified: false,
    };

    render(<ProfessionalSearchCard professional={unverifiedProfessional} />);

    expect(screen.queryByTestId('badge-document')).not.toBeInTheDocument();
    expect(screen.queryByTestId('badge-verified')).not.toBeInTheDocument();
  });

  it('navega a /profesionales/:id al hacer clic en la tarjeta', async () => {
    const user = userEvent.setup();
    render(<ProfessionalSearchCard professional={baseProfessional} />);

    const card = screen.getByRole('button', { name: /Ver perfil de Mariano Rodríguez/i });
    await user.click(card);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479');
  });

  it('navega al presionar Enter en la tarjeta', async () => {
    const user = userEvent.setup();
    render(<ProfessionalSearchCard professional={baseProfessional} />);

    const card = screen.getByRole('button', { name: /Ver perfil de Mariano Rodríguez/i });
    card.focus();
    await user.keyboard('{Enter}');

    expect(mockNavigate).toHaveBeenCalledWith('/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479');
  });

  it('muestra la insignia del plan premium cuando el backend la expone', () => {
    render(<ProfessionalSearchCard professional={{ ...baseProfessional, badge: 'PRO' }} />);
    expect(screen.getByTestId('pro-badge')).toHaveAttribute('aria-label', 'Profesional PRO');
  });

  it('no muestra insignia para el Plan Estándar', () => {
    render(<ProfessionalSearchCard professional={baseProfessional} />);
    expect(screen.queryByTestId('pro-badge')).not.toBeInTheDocument();
  });
});
