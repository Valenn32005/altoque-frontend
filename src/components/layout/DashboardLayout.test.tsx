import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardLayout } from './DashboardLayout';
import { AuthProvider } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import {
  PROFESSIONAL_SOLICITUDES_PATH,
  TERMS_AND_CONDITIONS_PATH,
} from '../../constants/routes';

vi.mock('../../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      getStoredSession: vi.fn(),
      clearSession: vi.fn(),
      saveSession: vi.fn(),
      switchRole: vi.fn(),
    },
  };
});

const mockAuthService = authService as unknown as {
  getStoredSession: ReturnType<typeof vi.fn>;
};

type SessionRole = 'CLIENT' | 'PROFESSIONAL';

function renderLayout(children = <p>Contenido</p>) {
  return render(
    <MemoryRouter initialEntries={[PROFESSIONAL_SOLICITUDES_PATH]}>
      <AuthProvider>
        <DashboardLayout>{children}</DashboardLayout>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('DashboardLayout — navegación de solicitudes por rol (US 4A)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthService.getStoredSession.mockReturnValue({
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role: 'CLIENT' as SessionRole,
      token: 'jwt-token-client',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
  });

  it('muestra la entrada "Solicitudes" en sidebar y menú de usuario para el profesional', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      token: 'jwt-token-professional',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    renderLayout();

    const sidebarLink = screen.getByRole('link', { name: 'Solicitudes' });
    expect(sidebarLink).toHaveAttribute('href', PROFESSIONAL_SOLICITUDES_PATH);
    expect(sidebarLink.getAttribute('aria-label')).toContain('Solicitudes');

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Mariano Profesional' }));

    const menuItem = screen.getByRole('menuitem', { name: 'Solicitudes' });
    expect(menuItem).toHaveAttribute('href', PROFESSIONAL_SOLICITUDES_PATH);
  });

  it('oculta el ítem "Buscar" en la sidebar del profesional porque la ruta es solo para clientes', () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      token: 'jwt-token-professional',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    renderLayout();

    expect(screen.queryByRole('link', { name: 'Buscar profesionales' })).not.toBeInTheDocument();
  });

  it('mantiene la sidebar del cliente sin "Solicitudes" y con "Buscar"', async () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'Buscar profesionales' })).toHaveAttribute(
      'href',
      '/buscar',
    );
    expect(screen.queryByRole('link', { name: 'Solicitudes' })).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Carlos Gómez' }));

    expect(screen.queryByRole('menuitem', { name: 'Solicitudes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Mi disponibilidad' })).not.toBeInTheDocument();
  });

  it('incluye el pie de página con el enlace a Términos y Condiciones en el panel privado', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'Términos y Condiciones' })).toHaveAttribute(
      'href',
      TERMS_AND_CONDITIONS_PATH,
    );
  });
});
