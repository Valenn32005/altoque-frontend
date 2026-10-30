import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FavoriteButton } from './FavoriteButton';
import { useAuth } from '../../hooks/useAuth';
import { useFavorite } from '../../hooks/useFavorite';
import type { AuthContextType } from '../../context/AuthContext';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../hooks/useFavorite', () => ({
  useFavorite: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedUseFavorite = vi.mocked(useFavorite);

describe('FavoriteButton', () => {
  const defaultAuthClient: AuthContextType = {
    user: {
      id: 1,
      fullName: 'Cliente',
      email: 'cli@test.com',
      role: 'CLIENT',
      profilePhotoUrl: null,
      token: 'jwt-123',
      authenticatedAt: 1700000000000,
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

  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth.mockReturnValue(defaultAuthClient);
    mockedUseFavorite.mockReturnValue({
      isFavorite: false,
      isLoading: false,
      isToggling: false,
      error: null,
      toggleFavorite: vi.fn().mockResolvedValue(true),
      setIsFavorite: vi.fn(),
    });
  });

  it('renderiza botón inactivo con atributos ARIA correctos cuando no es favorito', () => {
    render(<FavoriteButton professionalId="prof-1" professionalName="Carlos Gómez" />);

    const button = screen.getByRole('button', { name: /agregar a carlos gómez a favoritos/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('renderiza botón activo con atributos ARIA correctos cuando es favorito', () => {
    mockedUseFavorite.mockReturnValue({
      isFavorite: true,
      isLoading: false,
      isToggling: false,
      error: null,
      toggleFavorite: vi.fn().mockResolvedValue(false),
      setIsFavorite: vi.fn(),
    });

    render(<FavoriteButton professionalId="prof-1" professionalName="Carlos Gómez" />);

    const button = screen.getByRole('button', { name: /quitar a carlos gómez de favoritos/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button.querySelector('svg')).toHaveClass('fill-brand-red');
  });

  it('ejecuta toggleFavorite al hacer clic y llama a onToggleSuccess', async () => {
    const toggleMock = vi.fn().mockResolvedValue(true);
    const successCallback = vi.fn();

    mockedUseFavorite.mockReturnValue({
      isFavorite: false,
      isLoading: false,
      isToggling: false,
      error: null,
      toggleFavorite: toggleMock,
      setIsFavorite: vi.fn(),
    });

    render(
      <FavoriteButton
        professionalId="prof-1"
        onToggleSuccess={successCallback}
      />,
    );

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(toggleMock).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(successCallback).toHaveBeenCalledWith(true);
    });
  });

  it('se encuentra deshabilitado y con aria-busy cuando isToggling es true', () => {
    mockedUseFavorite.mockReturnValue({
      isFavorite: false,
      isLoading: false,
      isToggling: true,
      error: null,
      toggleFavorite: vi.fn(),
      setIsFavorite: vi.fn(),
    });

    render(<FavoriteButton professionalId="prof-1" />);

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('redirige a /login cuando un usuario no autenticado hace clic en el botón', () => {
    mockedUseAuth.mockReturnValue({
      ...defaultAuthClient,
      user: null,
      isAuthenticated: false,
    });

    render(<FavoriteButton professionalId="prof-1" />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('no renderiza nada si el usuario autenticado tiene rol distinto a CLIENT (ej. PROFESSIONAL)', () => {
    mockedUseAuth.mockReturnValue({
      ...defaultAuthClient,
      user: {
        id: 2,
        fullName: 'Pro',
        email: 'pro@test.com',
        role: 'PROFESSIONAL',
        profilePhotoUrl: null,
        token: 'jwt-pro',
        authenticatedAt: 1700000000000,
      },
      isAuthenticated: true,
    });

    const { container } = render(<FavoriteButton professionalId="prof-1" />);
    expect(container.firstChild).toBeNull();
  });
});
