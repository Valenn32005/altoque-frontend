import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from './DashboardLayout';
import { AuthProvider } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import {
  connectChatStream,
  disconnectChatStream,
} from '../../services/chatStream';
import { useChatStreamStatus } from '../../hooks/useChatStreamStatus';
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

vi.mock('../../services/chatStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/chatStream')>();
  return {
    ...actual,
    connectChatStream: vi.fn(),
    disconnectChatStream: vi.fn(),
  };
});

vi.mock('../../hooks/useChatStreamStatus', () => ({
  useChatStreamStatus: vi.fn(),
}));

const mockAuthService = authService as unknown as {
  getStoredSession: ReturnType<typeof vi.fn>;
  switchRole: ReturnType<typeof vi.fn>;
};

type SessionRole = 'CLIENT' | 'PROFESSIONAL';

function renderLayout(
  children = <p>Contenido</p>,
  path = PROFESSIONAL_SOLICITUDES_PATH,
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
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

  it('mantiene la sidebar del cliente con accesos rápidos a sus solicitudes y "Buscar"', async () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'Buscar profesionales' })).toHaveAttribute(
      'href',
      '/buscar',
    );
    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).toHaveAttribute(
      'href',
      '/solicitudes/nueva',
    );
    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).toHaveAttribute(
      'href',
      '/solicitudes',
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

  it('muestra la foto correspondiente al rol activo', () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      token: 'jwt-token-professional',
      profilePhotoUrl: 'https://cdn.altoque.com/foto-cliente.jpg',
      professionalProfileImageUrl: 'https://cdn.altoque.com/foto-profesional.jpg',
      authenticatedAt: Date.now(),
    });

    const { container } = renderLayout();

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://cdn.altoque.com/foto-profesional.jpg',
    );
  });

  it('muestra la foto de cliente cuando el rol activo es CLIENT', () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role: 'CLIENT' as SessionRole,
      token: 'jwt-token-client',
      profilePhotoUrl: 'https://cdn.altoque.com/foto-cliente.jpg',
      professionalProfileImageUrl: 'https://cdn.altoque.com/foto-profesional.jpg',
      authenticatedAt: Date.now(),
    });

    const { container } = renderLayout();

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://cdn.altoque.com/foto-cliente.jpg',
    );
  });
});

describe('DashboardLayout — estado activo de solicitudes y logo (cliente)', () => {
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

  it('marca solo "Nueva solicitud" como activa en /solicitudes/nueva', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes/nueva');

    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).toHaveClass('bg-white');
    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).not.toHaveClass('bg-white');
  });

  it('marca solo "Ver solicitudes" como activa en /solicitudes', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes');

    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).toHaveClass('bg-white');
    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).not.toHaveClass('bg-white');
  });

  it('marca "Ver solicitudes" como activa en el detalle de una solicitud', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes/7/editar');

    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).toHaveClass('bg-white');
    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).not.toHaveClass('bg-white');
  });

  it('muestra el logo del rayo como imagen estática sin enlace', () => {
    renderLayout();

    expect(screen.queryByRole('link', { name: 'Ir al Dashboard' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'AlToque' })).toBeInTheDocument();
  });

  it('usa el ícono de casita en el botón que lleva al Dashboard', () => {
    renderLayout();

    const dashboardLink = screen.getByRole('link', { name: 'Dashboard' });
    expect(dashboardLink.querySelector('.lucide-house')).not.toBeNull();
  });
});

describe('DashboardLayout — conmutación de rol dual en el menú del sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra "Cambiar a Profesional" cuando el usuario dual tiene rol activo CLIENT', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role: 'CLIENT' as SessionRole,
      roles: ['CLIENT' as SessionRole, 'PROFESSIONAL' as SessionRole],
      token: 'jwt-token-client',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    renderLayout();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Carlos Gómez' }));

    expect(screen.getByRole('menuitem', { name: 'Cambiar a Profesional' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Cambiar a Cliente' })).not.toBeInTheDocument();
  });

  it('muestra "Cambiar a Cliente" cuando el usuario dual tiene rol activo PROFESSIONAL', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      roles: ['CLIENT' as SessionRole, 'PROFESSIONAL' as SessionRole],
      token: 'jwt-token-professional',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    renderLayout();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Mariano Profesional' }));

    expect(screen.getByRole('menuitem', { name: 'Cambiar a Cliente' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Cambiar a Profesional' })).not.toBeInTheDocument();
  });

  it('llama a switchRole con "PROFESSIONAL" al hacer clic en "Cambiar a Profesional"', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role: 'CLIENT' as SessionRole,
      roles: ['CLIENT' as SessionRole, 'PROFESSIONAL' as SessionRole],
      token: 'jwt-token-client',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
    mockAuthService.switchRole.mockResolvedValueOnce({
      token: 'new-pro-token',
      role: 'PROFESSIONAL',
      roles: ['CLIENT', 'PROFESSIONAL'],
      message: 'Rol cambiado exitosamente',
    });

    renderLayout();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Carlos Gómez' }));
    await user.click(screen.getByRole('menuitem', { name: 'Cambiar a Profesional' }));

    await waitFor(() => {
      expect(mockAuthService.switchRole).toHaveBeenCalledWith('PROFESSIONAL');
    });
  });

  it('muestra "Cambiar a Cliente" llamando a switchRole con "CLIENT" cuando el rol activo es PROFESSIONAL', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      roles: ['CLIENT' as SessionRole, 'PROFESSIONAL' as SessionRole],
      token: 'jwt-token-professional',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
    mockAuthService.switchRole.mockResolvedValueOnce({
      token: 'new-client-token',
      role: 'CLIENT',
      roles: ['CLIENT', 'PROFESSIONAL'],
      message: 'Rol cambiado exitosamente',
    });

    renderLayout();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Mariano Profesional' }));
    await user.click(screen.getByRole('menuitem', { name: 'Cambiar a Cliente' }));

    await waitFor(() => {
      expect(mockAuthService.switchRole).toHaveBeenCalledWith('CLIENT');
    });
  });

  it('no muestra la opción de cambio de rol cuando el usuario tiene un solo rol', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      roles: ['PROFESSIONAL' as SessionRole],
      token: 'jwt-token-professional',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    renderLayout();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Menú de Mariano Profesional' }));

    expect(screen.queryByRole('menuitem', { name: 'Cambiar a Cliente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Cambiar a Profesional' })).not.toBeInTheDocument();
  });

  it('redirige a /admin cuando el usuario autenticado tiene rol ADMIN', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 999,
      fullName: 'Admin User',
      email: 'admin@altoque.com',
      role: 'ADMIN',
      roles: ['ADMIN'],
      token: 'jwt-token-admin',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    render(
      <MemoryRouter initialEntries={[PROFESSIONAL_SOLICITUDES_PATH]}>
        <AuthProvider>
          <Routes>
            <Route
              path={PROFESSIONAL_SOLICITUDES_PATH}
              element={
                <DashboardLayout>
                  <p>Contenido</p>
                </DashboardLayout>
              }
            />
            <Route path="/admin" element={<p>Panel de administración</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Panel de administración')).toBeInTheDocument();
    expect(screen.queryByText('Contenido')).not.toBeInTheDocument();
  });
});

describe('DashboardLayout — chat interno (US 16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useChatStreamStatus).mockReturnValue(null);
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

  it('muestra el ítem "Chats" en el sidebar para el cliente', () => {
    renderLayout();

    const chatLink = screen.getByRole('link', { name: 'Chats' });
    expect(chatLink).toHaveAttribute('href', '/chat');
  });

  it('muestra el ítem "Chats" en el sidebar para el profesional', async () => {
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

    const chatLink = screen.getByRole('link', { name: 'Chats' });
    expect(chatLink).toHaveAttribute('href', '/chat');
  });

  it('abre el canal SSE al autenticarse y lo cierra al desmontar', () => {
    const { unmount } = renderLayout();

    expect(vi.mocked(connectChatStream)).toHaveBeenCalledTimes(1);
    unmount();
    expect(vi.mocked(disconnectChatStream)).toHaveBeenCalled();
  });

  it('muestra el aviso de reconexión cuando el stream se corta', () => {
    vi.mocked(useChatStreamStatus).mockReturnValue('disconnected');

    renderLayout();

    expect(screen.getByTestId('chat-stream-status')).toBeInTheDocument();
  });
});
