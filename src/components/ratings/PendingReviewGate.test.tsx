/**
 * Tests del gate global de calificaciones pendientes (US 6 / US 7).
 *
 * Cubre: apertura automática en cualquier pantalla para ambos roles, cola de a
 * uno, deduplicación por ID, descarte por sesión, supresión del modal inmediato,
 * sincronización por SSE/bus local y errores de red sin bloquear la app.
 */
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PendingReviewGate } from './PendingReviewGate';
import {
  activateLocalRatingPrompt,
  deactivateLocalRatingPrompt,
  resetRatingPromptSession,
  suppressRatingPrompt,
} from './ratingPromptSuppression';
import { useAuth } from '../../hooks/useAuth';
import { ratingService } from '../../services/ratingService';
import {
  subscribeChatStream,
  type ChatStreamEvent,
} from '../../services/chatStream';
import { emitRatingSubmitted } from '../../services/realtimeEvents';
import type { AuthContextType } from '../../context/AuthContext';
import { RatingApiError } from '../../types/rating';
import type { PendingReviewDto } from '../../types/rating';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../services/ratingService', () => ({
  ratingService: {
    getPendingReviews: vi.fn(),
    submitServiceReview: vi.fn(),
    submitClientReview: vi.fn(),
  },
}));

vi.mock('../../services/chatStream', () => ({
  connectChatStream: vi.fn(),
  subscribeChatStream: vi.fn(() => () => {}),
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedGetPendingReviews = vi.mocked(ratingService.getPendingReviews);
const mockedSubmitServiceReview = vi.mocked(ratingService.submitServiceReview);
const mockedSubmitClientReview = vi.mocked(ratingService.submitClientReview);
const mockedSubscribeChatStream = vi.mocked(subscribeChatStream);

function authOf(role: 'CLIENT' | 'PROFESSIONAL'): AuthContextType {
  return {
    user: {
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role,
      profilePhotoUrl: null,
      token: 'jwt-token-123',
      authenticatedAt: 1_700_000_000_000,
    },
    isAuthenticated: true,
    isInitializing: false,
    isAuthenticating: false,
    pendingRoleSelection: null,
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    selectRole: vi.fn(),
    switchRole: vi.fn(),
    establishSession: vi.fn(),
    updateSessionUser: vi.fn(),
    logout: vi.fn(),
  };
}

function pendingOf(
  overrides: Partial<PendingReviewDto> & Pick<PendingReviewDto, 'serviceRequestId'>,
): PendingReviewDto {
  return {
    serviceTitle: `Servicio ${overrides.serviceRequestId}`,
    role: 'CLIENT',
    targetName: `Profesional ${overrides.serviceRequestId}`,
    closedAt: '2026-01-10T10:00:00Z',
    ...overrides,
  };
}

const reviewCreated = {
  reviewId: 'review-1',
  rating: 5,
  comment: null,
  createdAt: '2026-01-11T10:00:00Z',
  resumen: {
    averageRating: 5,
    totalReviews: 1,
    hasReviews: true,
    ratingDistribution: [
      { rating: 5, count: 1 },
      { rating: 4, count: 0 },
      { rating: 3, count: 0 },
      { rating: 2, count: 0 },
      { rating: 1, count: 0 },
    ],
  },
};

let streamListener: ((event: ChatStreamEvent) => void) | null;

describe('PendingReviewGate (US 6)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRatingPromptSession();
    streamListener = null;
    mockedUseAuth.mockReturnValue(authOf('CLIENT'));
    mockedGetPendingReviews.mockResolvedValue([]);
    mockedSubmitServiceReview.mockResolvedValue(reviewCreated);
    mockedSubmitClientReview.mockResolvedValue(reviewCreated);
    mockedSubscribeChatStream.mockImplementation(
      (listener: (event: ChatStreamEvent) => void) => {
        streamListener = listener;
        return () => {
          streamListener = null;
        };
      },
    );
  });

  it('abre el modal automáticamente al iniciar sesión con una pendiente', async () => {
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 1,
        targetName: 'Juan Pérez',
        serviceTitle: 'Cerradura',
        tradeName: 'Cerrajería',
      }),
    ]);

    render(<PendingReviewGate />);

    const dialog = await screen.findByRole('dialog', {
      name: /calificar profesional/i,
    });
    expect(within(dialog).getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();
    const jobCard = within(dialog).getByTestId('rating-job-card');
    expect(jobCard).toHaveTextContent('Cerradura');
    expect(jobCard).toHaveTextContent('Cerrajería');
    expect(jobCard).toHaveTextContent('#1');
    expect(jobCard).toHaveTextContent('10/01/2026');
    // Modal obligatorio: no hay opción de cerrar sin calificar.
    expect(
      within(dialog).queryByRole('button', { name: /ahora no|cancelar|cerrar/i }),
    ).not.toBeInTheDocument();
    expect(mockedGetPendingReviews).toHaveBeenCalledTimes(1);
  });

  it('no se cierra con ESC ni con click afuera', async () => {
    const user = userEvent.setup();
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({ serviceRequestId: 1 }),
    ]);

    render(<PendingReviewGate />);
    const dialog = await screen.findByRole('dialog');

    await user.keyboard('{Escape}');
    await user.click(screen.getByTestId('rating-overlay'));

    expect(screen.getByRole('dialog')).toBe(dialog);
  });

  it('abre el modal automáticamente para el Profesional con la referencia del cliente', async () => {
    mockedUseAuth.mockReturnValue(authOf('PROFESSIONAL'));
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 11,
        role: 'PROFESSIONAL',
        targetName: 'Ana Martínez',
        serviceTitle: 'Pintura de living',
        tradeName: 'Pintura',
        closedAt: '2026-01-10T15:00:00Z',
      }),
    ]);

    render(<PendingReviewGate />);

    const dialog = await screen.findByRole('dialog', {
      name: /calificar cliente/i,
    });
    expect(within(dialog).getByText(/Vas a calificar a Ana Martínez/)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('group', { name: /calificación.*obligatorio/i }),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Reseña \(opcional\)/)).toBeInTheDocument();

    const jobCard = within(dialog).getByTestId('rating-job-card');
    expect(jobCard).toHaveTextContent('Pintura de living');
    expect(jobCard).toHaveTextContent('Pintura');
    expect(jobCard).toHaveTextContent('#11');
    expect(jobCard).toHaveTextContent('10/01/2026');

    // El Profesional puede omitir; se le recordará en la próxima apertura.
    expect(
      within(dialog).getByRole('button', { name: /omitir por ahora/i }),
    ).toBeInTheDocument();
  });

  it('el Profesional puede omitir y avanza a la siguiente pendiente', async () => {
    const user = userEvent.setup();
    mockedUseAuth.mockReturnValue(authOf('PROFESSIONAL'));
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 12,
        role: 'PROFESSIONAL',
        targetName: 'Ana Martínez',
        serviceTitle: 'Pintura',
        closedAt: '2026-01-11T10:00:00Z',
      }),
      pendingOf({
        serviceRequestId: 11,
        role: 'PROFESSIONAL',
        targetName: 'Juan Pérez',
        serviceTitle: 'Cerradura',
        closedAt: '2026-01-10T10:00:00Z',
      }),
    ]);

    render(<PendingReviewGate />);

    const firstDialog = await screen.findByRole('dialog');
    expect(within(firstDialog).getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();

    await user.click(
      within(firstDialog).getByRole('button', { name: /omitir por ahora/i }),
    );

    await screen.findByText(/Vas a calificar a Ana Martínez/, undefined, {
      timeout: 3000,
    });
    const secondDialog = screen.getByRole('dialog');
    expect(within(secondDialog).getByTestId('rating-job-card')).toHaveTextContent(
      'Pintura',
    );

    await user.click(
      within(secondDialog).getByRole('button', { name: /omitir por ahora/i }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('la pendiente omitida reaparece al volver a ingresar', async () => {
    const user = userEvent.setup();
    mockedUseAuth.mockReturnValue(authOf('PROFESSIONAL'));
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 11,
        role: 'PROFESSIONAL',
        targetName: 'Ana Martínez',
        serviceTitle: 'Pintura',
      }),
    ]);

    const { unmount } = render(<PendingReviewGate />);
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /omitir por ahora/i }),
    );
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Simula recargar/volver a abrir la app: se limpia el estado de sesión.
    unmount();
    resetRatingPromptSession();
    render(<PendingReviewGate />);

    expect(
      await screen.findByRole('dialog', { name: /calificar cliente/i }),
    ).toBeInTheDocument();
  });

  it('publica la reseña del cliente cuando califica el Profesional', async () => {
    const user = userEvent.setup();
    mockedUseAuth.mockReturnValue(authOf('PROFESSIONAL'));
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 11,
        role: 'PROFESSIONAL',
        targetName: 'Ana Martínez',
        serviceTitle: 'Pintura',
      }),
    ]);

    render(<PendingReviewGate />);
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('radio', { name: /5 estrellas/i }));
    await user.click(
      within(dialog).getByRole('button', { name: /publicar reseña/i }),
    );

    await waitFor(() => {
      expect(mockedSubmitClientReview).toHaveBeenCalledWith(11, { rating: 5 });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('pausa la cola mientras hay un modal local abierto', async () => {
    mockedUseAuth.mockReturnValue(authOf('PROFESSIONAL'));
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 11,
        role: 'PROFESSIONAL',
        targetName: 'Ana Martínez',
        serviceTitle: 'Pintura',
      }),
    ]);

    render(<PendingReviewGate />);
    await screen.findByRole('dialog');

    act(() => {
      activateLocalRatingPrompt();
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    act(() => {
      deactivateLocalRatingPrompt();
    });
    expect(
      await screen.findByRole('dialog', { name: /calificar cliente/i }),
    ).toBeInTheDocument();
  });

  it('no abre un modal para un trabajo suprimido por el prompt inmediato', async () => {
    mockedUseAuth.mockReturnValue(authOf('PROFESSIONAL'));
    suppressRatingPrompt(11, 'PROFESSIONAL');
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 11,
        role: 'PROFESSIONAL',
        targetName: 'Ana Martínez',
        serviceTitle: 'Pintura',
      }),
    ]);

    render(<PendingReviewGate />);

    await waitFor(() => expect(mockedGetPendingReviews).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra una pendiente por vez en orden y avanza al publicar', async () => {
    const user = userEvent.setup();
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({
        serviceRequestId: 2,
        targetName: 'Ana Gómez',
        serviceTitle: 'Pintura',
        closedAt: '2026-01-11T10:00:00Z',
      }),
      pendingOf({
        serviceRequestId: 1,
        targetName: 'Juan Pérez',
        serviceTitle: 'Cerradura',
        closedAt: '2026-01-10T10:00:00Z',
      }),
    ]);

    render(<PendingReviewGate />);

    const firstDialog = await screen.findByRole('dialog');
    expect(within(firstDialog).getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();
    expect(within(firstDialog).getByTestId('rating-job-card')).toHaveTextContent('Cerradura');
    expect(within(firstDialog).getByTestId('rating-job-card')).toHaveTextContent('#1');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    await user.click(
      within(firstDialog).getByRole('radio', { name: /5 estrellas/i }),
    );
    await user.click(
      within(firstDialog).getByRole('button', { name: /publicar calificación/i }),
    );

    await screen.findByText(/Vas a calificar a Ana Gómez/, undefined, {
      timeout: 3000,
    });
    const secondDialog = screen.getByRole('dialog');
    // Cada modal muestra la referencia de su propio trabajo.
    expect(within(secondDialog).getByTestId('rating-job-card')).toHaveTextContent('Pintura');
    expect(within(secondDialog).getByTestId('rating-job-card')).toHaveTextContent('#2');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(mockedSubmitServiceReview).toHaveBeenNthCalledWith(1, 1, { rating: 5 });
  });

  it('no abre dos modales para el mismo trabajo aunque llegue varias veces el evento', async () => {
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({ serviceRequestId: 7, targetName: 'Juan Pérez' }),
    ]);

    render(<PendingReviewGate />);
    await screen.findByRole('dialog');

    act(() => {
      streamListener?.({
        type: 'pending-review',
        payload: {
          serviceRequestId: 7,
          serviceTitle: 'Cerradura',
          role: 'CLIENT',
          targetName: 'Juan Pérez',
        },
      });
      streamListener?.({
        type: 'pending-review',
        payload: { serviceRequestId: 7, role: 'CLIENT' },
      });
    });

    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();
  });

  it('cierra el modal al recibir rating-submitted del backend', async () => {
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({ serviceRequestId: 7 }),
    ]);

    render(<PendingReviewGate />);
    await screen.findByRole('dialog');

    act(() => {
      streamListener?.({
        type: 'rating-submitted',
        payload: { serviceRequestId: 7, role: 'CLIENT' },
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('se sincroniza por el bus local aunque el SSE esté caído', async () => {
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({ serviceRequestId: 8, role: 'CLIENT' }),
    ]);

    render(<PendingReviewGate />);
    await screen.findByRole('dialog');

    act(() => {
      emitRatingSubmitted({ serviceRequestId: 8, role: 'CLIENT' });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('si el backend responde duplicado avanza con la siguiente pendiente', async () => {
    const user = userEvent.setup();
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({ serviceRequestId: 1, targetName: 'Juan Pérez' }),
      pendingOf({
        serviceRequestId: 2,
        targetName: 'Ana Gómez',
        closedAt: '2026-01-11T10:00:00Z',
      }),
    ]);
    mockedSubmitServiceReview.mockRejectedValue(
      new RatingApiError('Ya calificaste este servicio.', 'DUPLICATE', 409),
    );

    render(<PendingReviewGate />);
    const firstDialog = await screen.findByRole('dialog');
    await user.click(
      within(firstDialog).getByRole('radio', { name: /5 estrellas/i }),
    );
    await user.click(
      within(firstDialog).getByRole('button', { name: /publicar calificación/i }),
    );

    expect(
      await screen.findByText(/Vas a calificar a Ana Gómez/, undefined, {
        timeout: 3000,
      }),
    ).toBeInTheDocument();
  });

  it('mantiene el modal abierto y muestra el error cuando falla la red', async () => {
    const user = userEvent.setup();
    mockedGetPendingReviews.mockResolvedValue([
      pendingOf({ serviceRequestId: 10 }),
    ]);
    mockedSubmitServiceReview.mockRejectedValue(
      new Error('No pudimos conectarnos con el servidor.'),
    );

    render(<PendingReviewGate />);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: /4 estrellas/i }));
    await user.click(
      within(dialog).getByRole('button', { name: /publicar calificación/i }),
    );

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'No pudimos conectarnos con el servidor.',
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('si la consulta de pendientes falla no bloquea la app', async () => {
    mockedGetPendingReviews.mockRejectedValue(new Error('Network Error'));

    render(<PendingReviewGate />);

    await waitFor(() => expect(mockedGetPendingReviews).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
