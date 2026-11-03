import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportUserButton } from './ReportUserButton';
import { useAuth } from '../../hooks/useAuth';
import type { UserSession } from '../../types/auth';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

// Mockeamos ReportUserModal para verificar su apertura sin renderizar el DOM completo del modal
vi.mock('./ReportUserModal', () => ({
  ReportUserModal: vi.fn(({ isOpen, onClose, target, targetFullName }) =>
    isOpen ? (
      <div role="dialog" data-testid="mock-report-modal">
        <span>Modal para {targetFullName || target.type}</span>
        <button type="button" onClick={onClose}>
          Cerrar modal mock
        </button>
      </div>
    ) : null,
  ),
}));

describe('ReportUserButton', () => {
  const baseClientUser: UserSession = {
    id: 10,
    fullName: 'Cliente Uno',
    email: 'cliente@test.com',
    role: 'CLIENT',
    roles: ['CLIENT', 'PROFESSIONAL'],
    professionalId: 'prof-uuid-own',
    profilePhotoUrl: null,
    token: 'jwt-client',
    authenticatedAt: Date.now(),
  };

  const baseProfUser: UserSession = {
    ...baseClientUser,
    role: 'PROFESSIONAL',
  };

  const baseAdminUser: UserSession = {
    id: 99,
    fullName: 'Admin Uno',
    email: 'admin@test.com',
    role: 'ADMIN',
    roles: ['ADMIN'],
    profilePhotoUrl: null,
    token: 'jwt-admin',
    authenticatedAt: Date.now(),
  };

  const mockUseAuth = (user: UserSession | null, isInitializing = false) => {
    vi.mocked(useAuth).mockReturnValue({
      user,
      isInitializing,
      isAuthenticated: Boolean(user),
      isAuthenticating: false,
      pendingRoleSelection: null,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      logout: vi.fn(),
      selectRole: vi.fn(),
      switchRole: vi.fn(),
      establishSession: vi.fn(),
      updateSessionUser: vi.fn(),
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no se renderiza si la sesión se está inicializando', () => {
    mockUseAuth(baseClientUser, true);
    const { container } = render(
      <ReportUserButton target={{ type: 'client', clientId: 55 }} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('no se renderiza para usuarios anónimos', () => {
    mockUseAuth(null, false);
    const { container } = render(
      <ReportUserButton target={{ type: 'client', clientId: 55 }} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('no se renderiza para administradores', () => {
    mockUseAuth(baseAdminUser, false);
    const { container } = render(
      <ReportUserButton target={{ type: 'client', clientId: 55 }} />,
    );
    expect(container.firstChild).toBeNull();
  });

  describe('Detección agnóstica de perfil de cliente propio', () => {
    it('se oculta si el clientId coincide con user.id estando en rol CLIENT', () => {
      mockUseAuth(baseClientUser);
      const { container } = render(
        <ReportUserButton target={{ type: 'client', clientId: 10 }} />,
      );
      expect(container.firstChild).toBeNull();
    });

    it('se oculta si el clientId coincide con user.id estando en rol PROFESSIONAL', () => {
      mockUseAuth(baseProfUser);
      const { container } = render(
        <ReportUserButton target={{ type: 'client', clientId: 10 }} />,
      );
      expect(container.firstChild).toBeNull();
    });

    it('se oculta si el target es "me" o id no positivo/no entero', () => {
      mockUseAuth(baseClientUser);
      // @ts-expect-error probando valor string no numérico
      const { container: c1 } = render(<ReportUserButton target={{ type: 'client', clientId: 'me' }} />);
      expect(c1.firstChild).toBeNull();

      const { container: c2 } = render(<ReportUserButton target={{ type: 'client', clientId: 0 }} />);
      expect(c2.firstChild).toBeNull();

      const { container: c3 } = render(<ReportUserButton target={{ type: 'client', clientId: -4 }} />);
      expect(c3.firstChild).toBeNull();

      const { container: c4 } = render(<ReportUserButton target={{ type: 'client', clientId: 3.14 }} />);
      expect(c4.firstChild).toBeNull();
    });
  });

  describe('Detección agnóstica de perfil profesional propio', () => {
    it('se oculta si el professionalId coincide con user.professionalId estando en rol PROFESSIONAL', () => {
      mockUseAuth(baseProfUser);
      const { container } = render(
        <ReportUserButton target={{ type: 'professional', professionalId: 'prof-uuid-own' }} />,
      );
      expect(container.firstChild).toBeNull();
    });

    it('se oculta si el professionalId coincide con user.professionalId estando en rol CLIENT', () => {
      mockUseAuth(baseClientUser);
      const { container } = render(
        <ReportUserButton target={{ type: 'professional', professionalId: 'prof-uuid-own' }} />,
      );
      expect(container.firstChild).toBeNull();
    });

    it('se oculta si el professionalId es "me" o está vacío', () => {
      mockUseAuth(baseClientUser);
      const { container: c1 } = render(
        <ReportUserButton target={{ type: 'professional', professionalId: 'me' }} />,
      );
      expect(c1.firstChild).toBeNull();

      const { container: c2 } = render(
        <ReportUserButton target={{ type: 'professional', professionalId: '   ' }} />,
      );
      expect(c2.firstChild).toBeNull();
    });
  });

  describe('Renderizado y apertura de modal para perfiles ajenos', () => {
    it('se muestra para un cliente ajeno y abre el modal al hacer clic', () => {
      mockUseAuth(baseClientUser);
      render(
        <ReportUserButton
          target={{ type: 'client', clientId: 999 }}
          targetFullName="Carlos Gómez"
        />,
      );

      const button = screen.getByRole('button', { name: 'Reportar a Carlos Gómez' });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Reportar usuario');
      expect(screen.queryByTestId('mock-report-modal')).not.toBeInTheDocument();

      fireEvent.click(button);

      expect(screen.getByTestId('mock-report-modal')).toBeInTheDocument();
      expect(screen.getByText('Modal para Carlos Gómez')).toBeInTheDocument();

      // Cerrar modal
      fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal mock' }));
      expect(screen.queryByTestId('mock-report-modal')).not.toBeInTheDocument();
    });

    it('se muestra para un profesional ajeno', () => {
      mockUseAuth(baseProfUser);
      render(
        <ReportUserButton
          target={{ type: 'professional', professionalId: 'prof-other-uuid' }}
        />,
      );

      const button = screen.getByRole('button', { name: 'Reportar usuario' });
      expect(button).toBeInTheDocument();
    });
  });
});
