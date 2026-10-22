import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { VerifyAccountPage } from './VerifyAccountPage';
import { authService } from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import { savePendingRegistrationUser } from '../services/pendingRegistration';

const { mockEstablishSession } = vi.hoisted(() => ({ mockEstablishSession: vi.fn() }));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ establishSession: mockEstablishSession }),
}));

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
        <Route path="/dashboard" element={<p>marcador-dashboard</p>} />
        <Route path="/" element={<p>Inicio autenticado</p>} />
        <Route path="/registro/cliente" element={<p>Registro de cliente</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('VerifyAccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('al_toque_pending_registration');
  });

  afterEach(() => {
    localStorage.removeItem('al_toque_pending_registration');
  });

  it('establece la sesión con los datos pendientes del registro y consume el stash', async () => {
    savePendingRegistrationUser({
      id: 7,
      fullName: 'Juan Pérez',
      email: 'juan.perez@example.com',
      role: 'PROFESSIONAL',
    });
    mockedVerifyEmail.mockResolvedValueOnce({
      message: 'Email verificado exitosamente',
      accessToken: 'jwt-verify',
    });

    renderPage('/verificar-cuenta?token=valid-token');

    expect(
      await screen.findByRole('heading', { name: '¡Cuenta verificada!' }),
    ).toBeInTheDocument();
    expect(mockEstablishSession).toHaveBeenCalledWith({
      id: 7,
      fullName: 'Juan Pérez',
      email: 'juan.perez@example.com',
      role: 'PROFESSIONAL',
      token: 'jwt-verify',
    });
    // El stash se consume: una segunda visita del enlace no recrea la sesión.
    expect(localStorage.getItem('al_toque_pending_registration')).toBeNull();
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
    expect(screen.getByText('El enlace de verificación no es válido.')).toBeInTheDocument();
    expect(mockedVerifyEmail).not.toHaveBeenCalled();
  });

  it('traduce INVALID_TOKEN sin mostrar el mensaje técnico del backend', async () => {
    mockedVerifyEmail.mockRejectedValueOnce({
      code: 'INVALID_TOKEN',
      message: 'Invalid token',
    });

    renderPage('/verificar-cuenta?token=bad-token');

    expect(
      await screen.findByRole('heading', { name: 'No pudimos verificar tu cuenta' }),
    ).toBeInTheDocument();
    expect(screen.getByText('El enlace de verificación no es válido.')).toBeInTheDocument();
    expect(screen.queryByText('Invalid token')).not.toBeInTheDocument();
  });

  it('usa copy neutro en el éxito y no ofrece volver al inicio', async () => {
    mockedVerifyEmail.mockResolvedValueOnce({
      message: 'Email verificado exitosamente',
      accessToken: 'jwt-neutral',
    });

    renderPage('/verificar-cuenta?token=valid-token');

    const sub = await screen.findByText(/Tu cuenta ya está activa/);
    expect(sub).not.toHaveTextContent(/cliente/i);
    expect(sub).not.toHaveTextContent(/profesional/i);
    expect(
      screen.getByRole('button', { name: 'Continuar a la aplicación' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Volver al inicio' })).not.toBeInTheDocument();
    expect(mockedSetAuthToken).toHaveBeenCalledWith('jwt-neutral');

    fireEvent.click(screen.getByRole('button', { name: 'Continuar a la aplicación' }));

    expect(await screen.findByText('marcador-dashboard')).toBeInTheDocument();
  });

  it('muestra "Volver al inicio" solo en error y navega al inicio', async () => {
    mockedVerifyEmail.mockRejectedValueOnce({
      code: 'TOKEN_EXPIRED',
      message: 'expired',
    });

    renderPage('/verificar-cuenta?token=expired-token');

    await screen.findByRole('heading', { name: 'Este enlace ya no es válido' });
    const backHome = screen.getByRole('button', { name: 'Volver al inicio' });
    fireEvent.click(backHome);

    expect(await screen.findByText('Inicio autenticado')).toBeInTheDocument();
  });

  it('informa ACCOUNT_ALREADY_VERIFIED al reenviar la verificación', async () => {
    mockedVerifyEmail.mockRejectedValueOnce({
      code: 'TOKEN_EXPIRED',
      message: 'expired',
    });
    mockedResendVerification.mockRejectedValueOnce({
      code: 'ACCOUNT_ALREADY_VERIFIED',
      message: 'Already verified',
    });

    renderPage('/verificar-cuenta?token=expired-token');

    await screen.findByRole('heading', { name: 'Este enlace ya no es válido' });
    fireEvent.change(screen.getByLabelText('Email de tu cuenta'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(
        'La cuenta ya está activa. No es necesario reenviar la verificación.',
      ),
    ).toBeInTheDocument();
  });

  it('establece la sesión propagando el role del registro pendiente cuando existe', async () => {
    savePendingRegistrationUser({
      id: 8,
      fullName: 'María Profesional',
      email: 'maria@example.com',
      role: 'PROFESSIONAL',
    });
    mockedVerifyEmail.mockResolvedValueOnce({
      message: 'Email verificado exitosamente',
      accessToken: 'jwt-pro-verify',
    });

    renderPage('/verificar-cuenta?token=pro-token');

    expect(
      await screen.findByRole('heading', { name: '¡Cuenta verificada!' }),
    ).toBeInTheDocument();
    expect(mockEstablishSession).toHaveBeenCalledWith({
      id: 8,
      fullName: 'María Profesional',
      email: 'maria@example.com',
      token: 'jwt-pro-verify',
      role: 'PROFESSIONAL',
    });
  });
});
