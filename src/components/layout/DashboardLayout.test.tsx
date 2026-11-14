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
  CLIENT_PAYMENTS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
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

    // El menú de usuario no repite lo que ya está en la sidebar.
    expect(screen.queryByRole('menuitem', { name: 'Solicitudes' })).not.toBeInTheDocument();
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

  it('el pie de página va dentro del área que scrollea, después del contenido (no queda fijo sobre el formulario)', () => {
    renderLayout();

    const scrollArea = screen.getByTestId('dashboard-scroll-area');
    const main = screen.getByRole('main');
    const footer = screen.getByRole('contentinfo');

    expect(scrollArea.className).toMatch(/overflow-y-auto/);
    expect(scrollArea).toContainElement(main);
    expect(scrollArea).toContainElement(footer);
    expect(main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // El contenido ocupa el espacio disponible: el pie queda abajo y no scrollea por separado.
    expect(main.className).toMatch(/flex-1/);
    expect(main.className).not.toMatch(/overflow/);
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

  it('US 37: el Cliente accede a la solicitud urgente desde la barra lateral', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes/urgente');

    const link = screen.getByRole('link', { name: 'Solicitud urgente' });
    expect(link).toHaveAttribute('href', '/solicitudes/urgente');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).not.toHaveAttribute('aria-current');
    expect(link.className).toContain('bg-brand-red');
  });

  it('el ítem urgente va en rojo también cuando no está activo', () => {
    renderLayout(<p>Contenido</p>, '/dashboard');

    expect(screen.getByRole('link', { name: 'Solicitud urgente' }).className).toContain('text-brand-red');
  });

  it('marca solo "Nueva solicitud" como activa en /solicitudes/nueva', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes/nueva');

    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).not.toHaveAttribute('aria-current');
  });

  it('marca solo "Ver solicitudes" como activa en /solicitudes', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes');

    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).not.toHaveAttribute('aria-current');
  });

  it('marca "Ver solicitudes" como activa en el detalle de una solicitud', () => {
    renderLayout(<p>Contenido</p>, '/solicitudes/7/editar');

    expect(screen.getByRole('link', { name: 'Ver solicitudes' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Nueva solicitud' })).not.toHaveAttribute('aria-current');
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

  it('el profesional tiene "Trabajos activos" en la barra lateral', () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 202,
      fullName: 'Mariano Profesional',
      email: 'mariano@altoque.com',
      role: 'PROFESSIONAL' as SessionRole,
      token: 'jwt-token-professional',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });

    renderLayout(<p>Contenido</p>, '/trabajos-activos');

    const link = screen.getByRole('link', { name: 'Trabajos activos' });
    expect(link).toHaveAttribute('href', '/trabajos-activos');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Solicitudes' })).not.toHaveAttribute('aria-current');
  });

  it('el Cliente también tiene "Trabajos activos" en la barra lateral', () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role: 'CLIENT' as SessionRole,
      token: 'jwt-token-client',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
    renderLayout();

    expect(screen.getByRole('link', { name: 'Trabajos activos' })).toHaveAttribute('href', '/trabajos-activos');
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

describe('DashboardLayout — accesos de pagos por rol activo (US 13)', () => {
  function setSession(role: SessionRole, roles?: readonly SessionRole[]) {
    mockAuthService.getStoredSession.mockReturnValue({
      id: role === 'CLIENT' ? 101 : 202,
      fullName: role === 'CLIENT' ? 'Carlos Gómez' : 'Mariano Profesional',
      email: 'usuario@altoque.com',
      role,
      roles,
      token: 'jwt-token',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('el cliente ve "Mis pagos" en la sidebar y en el menú de usuario, y no ve los accesos del profesional', async () => {
    setSession('CLIENT');
    renderLayout();

    expect(screen.getByRole('link', { name: 'Mis pagos' })).toHaveAttribute('href', CLIENT_PAYMENTS_PATH);
    expect(screen.queryByRole('link', { name: 'Mis liquidaciones' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mi cuenta bancaria' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Menú de Carlos Gómez' }));

    expect(screen.queryByRole('menuitem', { name: 'Mis pagos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Mis liquidaciones' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Mi cuenta bancaria' })).not.toBeInTheDocument();
  });

  it('el profesional ve "Mis liquidaciones" en la sidebar; cuenta bancaria y disponibilidad ya no están ni en la sidebar ni en el menú', async () => {
    setSession('PROFESSIONAL');
    renderLayout();

    expect(screen.getByRole('link', { name: 'Mis liquidaciones' })).toHaveAttribute('href', PROFESSIONAL_SETTLEMENTS_PATH);
    expect(screen.queryByRole('link', { name: 'Mi cuenta bancaria' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mi disponibilidad' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mis pagos' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Menú de Mariano Profesional' }));

    expect(screen.getByRole('menuitem', { name: 'Mi perfil' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Editar perfil' })).toBeInTheDocument();
    for (const name of ['Mis liquidaciones', 'Mi cuenta bancaria', 'Mi disponibilidad', 'Mis pagos', 'Notificaciones', 'Mis cotizaciones']) {
      expect(screen.queryByRole('menuitem', { name })).not.toBeInTheDocument();
    }
  });

  it('un usuario con doble rol ve los accesos del rol que tiene activo', () => {
    setSession('CLIENT', ['CLIENT', 'PROFESSIONAL']);
    const client = renderLayout();
    expect(screen.getByRole('link', { name: 'Mis pagos' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mis liquidaciones' })).not.toBeInTheDocument();
    client.unmount();

    setSession('PROFESSIONAL', ['CLIENT', 'PROFESSIONAL']);
    renderLayout();
    expect(screen.getByRole('link', { name: 'Mis liquidaciones' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mis pagos' })).not.toBeInTheDocument();
  });

  it('marca como activo el acceso de la ruta actual con el color de su rol (verde cliente, azul profesional)', () => {
    setSession('CLIENT');
    const client = renderLayout(<p>Contenido</p>, '/mis-pagos/101');
    const paymentsLink = screen.getByRole('link', { name: 'Mis pagos' });
    expect(paymentsLink).toHaveAttribute('aria-current', 'page');
    expect(paymentsLink.className).toMatch(/text-brand-green/);
    expect(paymentsLink.className).not.toMatch(/text-brand-blue/);
    client.unmount();

    setSession('PROFESSIONAL');
    const professional = renderLayout(<p>Contenido</p>, PROFESSIONAL_SETTLEMENTS_PATH);
    const settlementsLink = screen.getByRole('link', { name: 'Mis liquidaciones' });
    expect(settlementsLink.className).toMatch(/text-brand-blue/);
    expect(settlementsLink.className).not.toMatch(/text-brand-green/);
    professional.unmount();
  });
});


describe('DashboardLayout — barra lateral flotante', () => {
  beforeEach(() => {
    localStorage.removeItem('al_toque_sidebar_expanded');
    localStorage.removeItem('al_toque_theme');
    document.documentElement.classList.remove('dark');
  });

  it('el logo de la barra lateral muestra el nombre (con su temblor) solo al desplegarla', async () => {
    renderLayout();
    const sidebar = screen.getByTestId('floating-sidebar');
    expect(sidebar.querySelector('.alt-logo__word')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Expandir barra lateral' }));

    expect(sidebar.querySelector('.alt-logo__word')).toHaveTextContent('AlToque');
  });

  it('arranca colapsada y se expande y colapsa con el botón de la cabecera', async () => {
    renderLayout();
    const sidebar = screen.getByTestId('floating-sidebar');
    expect(sidebar).toHaveAttribute('data-expanded', 'false');

    await userEvent.click(screen.getByRole('button', { name: 'Expandir barra lateral' }));
    expect(sidebar).toHaveAttribute('data-expanded', 'true');
    expect(localStorage.getItem('al_toque_sidebar_expanded')).toBe('true');

    await userEvent.click(screen.getByRole('button', { name: 'Colapsar barra lateral' }));
    expect(sidebar).toHaveAttribute('data-expanded', 'false');
  });

  it('recuerda el estado expandido al volver a montarse', () => {
    localStorage.setItem('al_toque_sidebar_expanded', 'true');
    renderLayout();

    expect(screen.getByTestId('floating-sidebar')).toHaveAttribute('data-expanded', 'true');
  });

  it('alterna el tema de toda la web con el interruptor y lo persiste', async () => {
    renderLayout();
    const sidebar = screen.getByTestId('floating-sidebar');
    const toggle = screen.getByRole('switch', { name: 'Tema oscuro' });

    expect(sidebar).toHaveAttribute('data-theme', 'light');
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    await userEvent.click(toggle);
    expect(sidebar).toHaveAttribute('data-theme', 'dark');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('al_toque_theme')).toBe('dark');

    await userEvent.click(toggle);
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('marca la página actual con aria-current y conserva los nombres accesibles al colapsar', () => {
    mockAuthService.getStoredSession.mockReturnValue({
      id: 101,
      fullName: 'Carlos Gómez',
      email: 'carlos@altoque.com',
      role: 'CLIENT' as SessionRole,
      token: 'jwt-token-client',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
    renderLayout(<p>Contenido</p>, '/mis-pagos');

    expect(screen.getByRole('link', { name: 'Mis pagos' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Chats' })).not.toHaveAttribute('aria-current');
  });
});
