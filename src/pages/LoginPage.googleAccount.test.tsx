import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';
import { AuthServiceError } from '../types/auth';

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isInitializing: false,
    pendingRoleSelection: null,
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
  }),
}));

vi.mock('../components/auth/LoginForm', () => ({ LoginForm: () => <form aria-label="login" /> }));
vi.mock('../components/auth/RoleSelectorModal', () => ({ RoleSelectorModal: () => null }));

// Simula la respuesta del servidor al iniciar sesión con un correo de Google sin cuenta.
vi.mock('../components/auth/GoogleLoginButton', () => ({
  GoogleLoginButton: ({ onError }: { onError: (error: Error) => void }) => (
    <button
      type="button"
      onClick={() =>
        onError(
          new AuthServiceError(
            'No existe una cuenta registrada con este correo de Google. Por favor, realizá el registro previo.',
            404,
            'invalid_credentials',
          ),
        )
      }
    >
      Google
    </button>
  ),
}));

describe('LoginPage - Google sin cuenta registrada', () => {
  it('permanece en el login, avisa que no hay cuenta y ofrece ir al registro', async () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Google' }));

    expect(
      screen.getByText(/No existe una cuenta registrada con este correo de Google/),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a registrarme' })).toHaveAttribute(
      'href',
      '/registro',
    );
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });
});
