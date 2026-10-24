import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoleSelectorModal } from './RoleSelectorModal';
import { AuthContext, type AuthContextType } from '../../context/AuthContext';
import type { LoginResponse, PendingRoleSelection } from '../../types/auth';

const mockLoginResponse: LoginResponse = {
  id: 100,
  fullName: 'Usuario Dual',
  email: 'dual@ejemplo.com',
  role: 'CLIENT',
  roles: ['CLIENT', 'PROFESSIONAL'],
  token: 'jwt-dual-token',
};

const mockPendingSelection: PendingRoleSelection = {
  loginResponse: mockLoginResponse,
  availableRoles: ['CLIENT', 'PROFESSIONAL'],
};

function renderWithAuthContext(
  contextOverrides: Partial<AuthContextType> = {},
) {
  const defaultContext: AuthContextType = {
    user: null,
    isAuthenticated: false,
    isInitializing: false,
    isAuthenticating: false,
    pendingRoleSelection: mockPendingSelection,
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    selectRole: vi.fn(),
    switchRole: vi.fn(),
    establishSession: vi.fn(),
    updateSessionUser: vi.fn(),
    logout: vi.fn(),
    ...contextOverrides,
  };

  return {
    ...render(
      <AuthContext.Provider value={defaultContext}>
        <RoleSelectorModal />
      </AuthContext.Provider>,
    ),
    context: defaultContext,
  };
}

describe('RoleSelectorModal', () => {
  it('renderiza el título y los dos botones de rol cuando pendingRoleSelection está activo', () => {
    renderWithAuthContext();

    expect(
      screen.getByRole('dialog', { name: 'Elegí con qué perfil ingresar' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tu cuenta tiene acceso a ambos perfiles. Podés cambiarlo después desde el menú.'),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Continuar como Cliente' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Continuar como Profesional' }),
    ).toBeInTheDocument();
  });

  it('no renderiza nada si pendingRoleSelection es null', () => {
    renderWithAuthContext({ pendingRoleSelection: null });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('llama a selectRole con "CLIENT" al hacer clic en "Continuar como Cliente"', async () => {
    const selectRoleMock = vi.fn();
    renderWithAuthContext({ selectRole: selectRoleMock });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Continuar como Cliente' }));

    expect(selectRoleMock).toHaveBeenCalledTimes(1);
    expect(selectRoleMock).toHaveBeenCalledWith('CLIENT');
  });

  it('llama a selectRole con "PROFESSIONAL" al hacer clic en "Continuar como Profesional"', async () => {
    const selectRoleMock = vi.fn();
    renderWithAuthContext({ selectRole: selectRoleMock });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Continuar como Profesional' }));

    expect(selectRoleMock).toHaveBeenCalledTimes(1);
    expect(selectRoleMock).toHaveBeenCalledWith('PROFESSIONAL');
  });

  it('no contiene ningún botón de cierre con "×" ni con aria-label="Cerrar"', () => {
    renderWithAuthContext();

    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    expect(screen.queryByText('×')).not.toBeInTheDocument();
    expect(screen.queryByText('X')).not.toBeInTheDocument();
  });

  it('presionar Escape no desmonta el diálogo ni llama a selectRole', async () => {
    const selectRoleMock = vi.fn();
    renderWithAuthContext({ selectRole: selectRoleMock });

    const user = userEvent.setup();
    await user.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(selectRoleMock).not.toHaveBeenCalled();
  });

  it('hacer clic en el overlay o dentro del modal no lo desmonta', async () => {
    const selectRoleMock = vi.fn();
    const { container } = renderWithAuthContext({ selectRole: selectRoleMock });

    const user = userEvent.setup();
    // El contenedor exterior es el overlay con fixed inset-0
    const overlay = container.firstChild as HTMLElement;
    await user.click(overlay);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(selectRoleMock).not.toHaveBeenCalled();
  });
});
