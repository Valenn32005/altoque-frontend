import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from './AdminLayout';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('AdminLayout', () => {
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 1,
        fullName: 'Admin Test',
        email: 'admintest@altoque.com',
        role: 'ADMIN',
        profilePhotoUrl: null,
        token: 'token-admin',
        authenticatedAt: Date.now(),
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
      logout: mockLogout,
    });
  });

  it('renderiza la identidad AlToque · Administración, navegación al panel y landmarks', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminLayout>
          <div>Contenido de prueba</div>
        </AdminLayout>
      </MemoryRouter>,
    );

    expect(screen.getByText('AlToque · Administración')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Panel/i })).toHaveAttribute('href', '/admin');
    expect(screen.getByText('Admin Test')).toBeInTheDocument();
    expect(screen.getByText('admintest@altoque.com')).toBeInTheDocument();
    expect(screen.getByText('Contenido de prueba')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Navegación de administración' });
    expect(nav).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(main).toBeInTheDocument();
  });

  it('ejecuta logout al presionar el botón de cerrar sesión', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminLayout>
          <div>Contenido</div>
        </AdminLayout>
      </MemoryRouter>,
    );

    const logoutButton = screen.getByRole('button', { name: /Cerrar sesión/i });
    await user.click(logoutButton);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
