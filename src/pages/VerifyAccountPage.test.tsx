import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { VerifyAccountPage } from './VerifyAccountPage';
import { authService } from '../services/authService';
import { setAuthToken } from '../services/apiClient';

vi.mock('../services/apiClient', () => ({
  default: {},
  setAuthToken: vi.fn(),
}));

vi.mock('../services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('../services/authService')>('../services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      verifyEmail: vi.fn(),
      resendVerification: vi.fn(),
    },
  };
});

const mockedVerifyEmail = vi.mocked(authService.verifyEmail);
const mockedResendVerification = vi.mocked(authService.resendVerification);
const mockedSetAuthToken = vi.mocked(setAuthToken);

function renderPage(initialEntry: string) {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/verificar-cuenta" element={<VerifyAccountPage />} />
        <Route path="/" element={<p>Inicio autenticado</p>} />
        <Route path="/registro/cliente" element={<p>Registro de cliente</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('VerifyAccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('despacha automáticamente el token y guarda la sesión al verificar', async () => {
    mockedVerifyEmail.mockResolvedValueOnce({
      message: 'Email verificado exitosamente',
      accessToken: 'jwt-verify',
    });

    renderPage('/verificar-cuenta?token=valid-token');

    expect(
      await screen.findByRole('heading', { name: '¡Cuenta verificada!' }),
    ).toBeInTheDocument();
    expect(mockedVerifyEmail).toHaveBeenCalledWith({ token: 'valid-token' });
    expect(mockedSetAuthToken).toHaveBeenCalledWith('jwt-verify');
  });

  it('muestra el error de enlace vencido o ya utilizado y permite reenviar', async () => {
    mockedVerifyEmail.mockRejectedValueOnce({
      code: 'TOKEN_EXPIRED',
      message: 'El token expiró o ya fue utilizado',
    });
    mockedResendVerification.mockResolvedValueOnce({ message: 'Correo reenviado' });

    renderPage('/verificar-cuenta?token=expired-token');

    expect(
      await screen.findByRole('heading', { name: 'Este enlace ya no es válido' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/venció o ya fue utilizado/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Email de tu cuenta'), {
      target: { value: 'juan.perez@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await waitFor(() => {
      expect(mockedResendVerification).toHaveBeenCalledWith({
        email: 'juan.perez@example.com',
      });
    });
    expect(
      await screen.findByText(/Te enviamos un nuevo correo de verificación/),
    ).toBeInTheDocument();
  });

  it('informa el límite de reenvíos (429) desde la pantalla de error', async () => {
    mockedVerifyEmail.mockRejectedValueOnce({
      code: 'TOKEN_EXPIRED',
      message: 'El token expiró o ya fue utilizado',
    });
    mockedResendVerification.mockRejectedValueOnce({
      code: 'TOO_MANY_RESENDS',
      message: 'Demasiados reenvíos',
    });

    renderPage('/verificar-cuenta?token=expired-token');

    await screen.findByRole('heading', { name: 'Este enlace ya no es válido' });

    fireEvent.change(screen.getByLabelText('Email de tu cuenta'), {
      target: { value: 'juan.perez@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(/Alcanzaste el límite de reenvíos/),
    ).toBeInTheDocument();
  });

  it('muestra un error cuando la URL no incluye token', () => {
    renderPage('/verificar-cuenta');

    expect(
      screen.getByRole('heading', { name: 'No pudimos verificar tu cuenta' }),
    ).toBeInTheDocument();
    expect(screen.getByText('El enlace no incluye un token de verificación.')).toBeInTheDocument();
    expect(mockedVerifyEmail).not.toHaveBeenCalled();
  });
});
