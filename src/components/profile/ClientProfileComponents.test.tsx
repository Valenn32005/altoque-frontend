import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ClientProfileHeader } from './ClientProfileHeader';
import { ClientRatingSummary } from './ClientRatingSummary';
import { ClientActivityMetrics } from './ClientActivityMetrics';
import { ClientReviewsList } from './ClientReviewsList';
import { ClientProfileErrorState } from './ClientProfileErrorState';
import { ClientProfileLoadingSkeleton } from './ClientProfileLoadingSkeleton';
import { ClientProfileCard } from './ClientProfileCard';
import type { ClientProfile, ClientReview } from '../../types/clientProfile';

describe('ClientProfile Components', () => {
  describe('ClientProfileHeader', () => {
    it('renderiza nombre completo, zona y fecha de registro', () => {
      render(
        <ClientProfileHeader
          fullName="Valentina Rossi"
          avatarUrl={null}
          approximateZone="Villa Urquiza, CABA"
          memberSince="2026-03-15T00:00:00Z"
        />,
      );

      expect(screen.getByText('Valentina Rossi')).toBeInTheDocument();
      expect(screen.getByText('Villa Urquiza, CABA')).toBeInTheDocument();
      expect(screen.getByText(/Miembro desde marzo de 2026/i)).toBeInTheDocument();
      expect(screen.getByText('Rol Cliente')).toBeInTheDocument();
    });

    it('muestra el teléfono cuando está disponible', () => {
      render(
        <ClientProfileHeader
          fullName="Valentina Rossi"
          phone="+541112345678"
          avatarUrl={null}
          approximateZone="Villa Urquiza, CABA"
        />,
      );

      expect(screen.getByText('+541112345678')).toBeInTheDocument();
    });

    it('muestra el avatar por defecto con las iniciales cuando avatarUrl es null', () => {
      render(
        <ClientProfileHeader
          fullName="Valentina Rossi"
          avatarUrl={null}
          approximateZone="Villa Urquiza, CABA"
        />,
      );

      const avatar = screen.getByTestId('default-avatar');
      expect(avatar).toBeInTheDocument();
      expect(avatar).toHaveTextContent('VR');
    });

    it('muestra la imagen cuando avatarUrl es provista', () => {
      render(
        <ClientProfileHeader
          fullName="Valentina Rossi"
          avatarUrl="https://example.com/avatar.jpg"
          approximateZone="Villa Urquiza, CABA"
        />,
      );

      const img = screen.getByAltText('Foto de perfil de Valentina Rossi');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', 'https://example.com/avatar.jpg');
    });

    it('hace fallback al avatar por defecto con iniciales si la imagen falla al cargar', () => {
      render(
        <ClientProfileHeader
          fullName="Valentina Rossi"
          avatarUrl="https://example.com/broken.jpg"
          approximateZone="Villa Urquiza, CABA"
        />,
      );

      const img = screen.getByAltText('Foto de perfil de Valentina Rossi');
      fireEvent.error(img);

      const avatar = screen.getByTestId('default-avatar');
      expect(avatar).toBeInTheDocument();
      expect(avatar).toHaveTextContent('VR');
    });
  });

  describe('ClientRatingSummary', () => {
    it('renderiza estrellas, puntaje formateado y cantidad de calificaciones', () => {
      render(<ClientRatingSummary averageRating={4.75} totalReviewsCount={4} />);

      expect(screen.getByText('4,8')).toBeInTheDocument();
      expect(
        screen.getByText(/4 calificaciones otorgadas por profesionales/i),
      ).toBeInTheDocument();
    });

    it('muestra estado vacío claro cuando el cliente no tiene calificaciones', () => {
      render(<ClientRatingSummary averageRating={0} totalReviewsCount={0} />);

      expect(screen.getByText('Sin calificaciones')).toBeInTheDocument();
      expect(
        screen.getByText('Este cliente todavía no tiene calificaciones.'),
      ).toBeInTheDocument();
    });
  });

  describe('ClientActivityMetrics', () => {
    it('renderiza solicitudes publicadas y contrataciones completadas', () => {
      render(
        <ClientActivityMetrics totalRequestsCount={7} completedHiringsCount={5} />,
      );

      expect(screen.getByText('7')).toBeInTheDocument();
      expect(screen.getByText('Solicitudes publicadas')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
      expect(screen.getByText('Contrataciones completadas')).toBeInTheDocument();
    });
  });

  describe('ClientReviewsList', () => {
    const mockReviews: ClientReview[] = [
      {
        reviewId: 3001,
        rating: 5,
        comment: 'Excelente comunicación y trato profesional.',
        createdAt: '2026-10-12T10:00:00Z',
        professionalName: 'Mariano Electricista',
      },
    ];

    function buildReviews(count: number): ClientReview[] {
      return Array.from({ length: count }, (_, index) => ({
        ...mockReviews[0],
        reviewId: index + 1,
        professionalName: `Profesional ${index + 1}`,
      }));
    }

    it('muestra el aviso de que los comentarios son visibles únicamente para profesionales', () => {
      render(<ClientReviewsList reviews={mockReviews} />);

      expect(
        screen.getByText(/Visible únicamente para la comunidad de profesionales/i),
      ).toBeInTheDocument();
    });

    it('adapta el aviso cuando el cliente ve su propio perfil', () => {
      render(<ClientReviewsList reviews={mockReviews} isOwnProfile />);

      expect(
        screen.getByText('Visible para la comunidad de profesionales'),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/Visible únicamente para la comunidad de profesionales/i),
      ).not.toBeInTheDocument();
    });

    it('renderiza las reseñas con nombre del profesional, estrellas, comentario y fecha', () => {
      render(<ClientReviewsList reviews={mockReviews} />);

      expect(screen.getByText('Mariano Electricista')).toBeInTheDocument();
      expect(
        screen.getByText('Excelente comunicación y trato profesional.'),
      ).toBeInTheDocument();
      expect(screen.getByText(/12 de octubre de 2026/i)).toBeInTheDocument();
    });

    it('muestra estado vacío con mensaje claro cuando reviews está vacío', () => {
      render(<ClientReviewsList reviews={[]} />);

      expect(screen.getByTestId('empty-reviews-state')).toBeInTheDocument();
      expect(screen.getByText('Todavía no hay comentarios')).toBeInTheDocument();
      expect(
        screen.getByText(/Este cliente aún no ha recibido reseñas/i),
      ).toBeInTheDocument();
    });

    it('muestra solo las últimas 5 reseñas y despliega el resto con "Ver más comentarios"', () => {
      render(<ClientReviewsList reviews={buildReviews(8)} />);

      expect(screen.getAllByText(/Profesional \d/)).toHaveLength(5);
      expect(screen.queryByText('Profesional 8')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Ver más comentarios' }));

      expect(screen.getAllByText(/Profesional \d/)).toHaveLength(8);
      expect(screen.getByText('Profesional 8')).toBeInTheDocument();
    });

    it('permite plegar nuevamente con "Ver menos comentarios"', () => {
      render(<ClientReviewsList reviews={buildReviews(6)} />);

      fireEvent.click(screen.getByRole('button', { name: 'Ver más comentarios' }));
      expect(screen.getAllByText(/Profesional \d/)).toHaveLength(6);

      fireEvent.click(screen.getByRole('button', { name: 'Ver menos comentarios' }));
      expect(screen.getAllByText(/Profesional \d/)).toHaveLength(5);
    });

    it('no muestra el botón desplegable con 5 reseñas o menos', () => {
      render(<ClientReviewsList reviews={buildReviews(5)} />);

      expect(
        screen.queryByRole('button', { name: 'Ver más comentarios' }),
      ).not.toBeInTheDocument();
    });

    it('avisa cuando el backend recortó el histórico a las últimas 50', () => {
      render(<ClientReviewsList reviews={buildReviews(50)} totalReviewsCount={77} />);

      expect(
        screen.getByText('Mostrando las últimas 50 de 77'),
      ).toBeInTheDocument();
    });
  });

  describe('ClientProfileErrorState', () => {
    it('renderiza mensaje para error 400 (INVALID_ID)', () => {
      render(
        <ClientProfileErrorState
          errorType="INVALID_ID"
          errorMessage="El identificador del cliente no tiene un formato válido."
          statusCode={400}
        />,
      );

      expect(screen.getByText('Identificador no válido')).toBeInTheDocument();
      expect(
        screen.getByText('El identificador del cliente no tiene un formato válido.'),
      ).toBeInTheDocument();
      expect(screen.getByText('HTTP 400')).toBeInTheDocument();
    });

    it('renderiza mensaje para error 401 (UNAUTHORIZED)', () => {
      render(
        <ClientProfileErrorState
          errorType="UNAUTHORIZED"
          errorMessage="Debés iniciar sesión para ver el perfil del cliente."
          statusCode={401}
        />,
      );

      expect(screen.getByText('Autenticación requerida')).toBeInTheDocument();
      expect(
        screen.getByText('Debés iniciar sesión para ver el perfil del cliente.'),
      ).toBeInTheDocument();
      expect(screen.getByText('HTTP 401')).toBeInTheDocument();
    });

    it('renderiza mensaje para error 403 (FORBIDDEN)', () => {
      render(
        <ClientProfileErrorState
          errorType="FORBIDDEN"
          errorMessage="Acceso exclusivo para profesionales. Esta información y sus reseñas no están disponibles para tu rol."
          statusCode={403}
        />,
      );

      expect(screen.getByText('Acceso restringido a Profesionales')).toBeInTheDocument();
      expect(
        screen.getByText(/Acceso exclusivo para profesionales/i),
      ).toBeInTheDocument();
      expect(screen.getByText('HTTP 403')).toBeInTheDocument();
    });

    it('adapta los textos de 401 y 403 cuando es el perfil propio', () => {
      const { rerender } = render(
        <ClientProfileErrorState
          errorType="UNAUTHORIZED"
          errorMessage="Debés iniciar sesión para ver tu perfil."
          statusCode={401}
          isOwnProfile
        />,
      );

      expect(screen.getByText('Sesión requerida')).toBeInTheDocument();
      expect(
        screen.getByText('Debés iniciar sesión para ver tu perfil.'),
      ).toBeInTheDocument();

      rerender(
        <ClientProfileErrorState
          errorType="FORBIDDEN"
          errorMessage="No tenés permisos para ver tu perfil de cliente."
          statusCode={403}
          isOwnProfile
        />,
      );

      expect(screen.getByText('Sin permisos para ver tu perfil')).toBeInTheDocument();
      expect(
        screen.getByText('No tenés permisos para ver tu perfil de cliente.'),
      ).toBeInTheDocument();
    });

    it('renderiza mensaje para error 404 (NOT_FOUND)', () => {
      render(
        <ClientProfileErrorState
          errorType="NOT_FOUND"
          errorMessage="El cliente solicitado no existe o no se encuentra disponible."
          statusCode={404}
        />,
      );

      expect(screen.getByText('Cliente no encontrado')).toBeInTheDocument();
      expect(
        screen.getByText('El cliente solicitado no existe o no se encuentra disponible.'),
      ).toBeInTheDocument();
      expect(screen.getByText('HTTP 404')).toBeInTheDocument();
    });

    it('renderiza mensaje para fallo de red (NETWORK_ERROR) y permite reintentar', () => {
      const handleRetry = vi.fn();
      render(
        <ClientProfileErrorState
          errorType="NETWORK_ERROR"
          errorMessage="Error de conexión. Verificá tu conexión a internet o intentá nuevamente más tarde."
          onRetry={handleRetry}
        />,
      );

      expect(screen.getByText('Error de conexión')).toBeInTheDocument();
      expect(
        screen.getByText(/Verificá tu conexión a internet/i),
      ).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
      fireEvent.click(retryBtn);
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe('ClientProfileLoadingSkeleton', () => {
    it('renderiza el esqueleto de carga con rol de estado accesible', () => {
      render(<ClientProfileLoadingSkeleton />);

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(
        screen.getByText(/Cargando perfil del cliente.../i),
      ).toBeInTheDocument();
    });
  });

  describe('ClientProfileCard', () => {
    it('ensambla y renderiza todas las secciones del perfil completo', () => {
      const mockProfile: ClientProfile = {
        clientId: 1001,
        fullName: 'Martín Alonso',
        avatarUrl: null,
        approximateZone: 'Recoleta, CABA',
        memberSince: '2026-01-20T00:00:00Z',
        averageRating: 4.9,
        totalReviewsCount: 8,
        totalRequestsCount: 10,
        completedHiringsCount: 8,
        reviews: [
          {
            reviewId: 3002,
            rating: 5,
            comment: 'Excelente cliente, todo diez puntos.',
            createdAt: '2026-10-15T00:00:00Z',
            professionalName: 'Pedro Plomero',
          },
        ],
      };

      const handleBack = vi.fn();
      render(<ClientProfileCard profile={mockProfile} onBack={handleBack} />);

      expect(screen.getByText('Martín Alonso')).toBeInTheDocument();
      expect(screen.getByText('Recoleta, CABA')).toBeInTheDocument();
      expect(screen.getByText('4,9')).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('8')).toBeInTheDocument();
      expect(screen.getByText('Pedro Plomero')).toBeInTheDocument();
      expect(screen.getByText('Excelente cliente, todo diez puntos.')).toBeInTheDocument();

      const backBtn = screen.getByRole('button', { name: /Volver a la vista anterior/i });
      fireEvent.click(backBtn);
      expect(handleBack).toHaveBeenCalledTimes(1);
    });

    it('muestra la variante de perfil propio con teléfono y sin la nota para profesionales', () => {
      const mockProfile: ClientProfile = {
        clientId: 1001,
        fullName: 'Martín Alonso',
        phone: '+541112345678',
        avatarUrl: null,
        approximateZone: 'Recoleta, CABA',
        memberSince: '2026-01-20T00:00:00Z',
        averageRating: 0,
        totalReviewsCount: 0,
        totalRequestsCount: 0,
        completedHiringsCount: 0,
        reviews: [],
      };

      render(<ClientProfileCard profile={mockProfile} isOwnProfile />);

      expect(screen.getByText('+541112345678')).toBeInTheDocument();
      expect(screen.getByText('Tu perfil de cliente')).toBeInTheDocument();
      expect(
        screen.queryByText('Información para Profesionales'),
      ).not.toBeInTheDocument();
    });
  });
});
