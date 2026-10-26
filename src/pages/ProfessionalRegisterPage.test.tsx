import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfessionalRegisterResponse } from '../types/auth';
import { ProfessionalRegisterPage } from './ProfessionalRegisterPage';
import { authService } from '../services/authService';
import { setAuthToken } from '../services/apiClient';

const { mockEstablishSession, mockSavePendingRegistrationUser } = vi.hoisted(() => ({
  mockEstablishSession: vi.fn(),
  mockSavePendingRegistrationUser: vi.fn(),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ establishSession: mockEstablishSession }),
}));

vi.mock('../services/pendingRegistration', async () => {
  const actual = await vi.importActual<typeof import('../services/pendingRegistration')>(
    '../services/pendingRegistration',
  );
  return {
    ...actual,
    savePendingRegistrationUser: mockSavePendingRegistrationUser,
  };
});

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
      listTrades: vi.fn(),
      registerProfessional: vi.fn(),
      registerProfessionalWithGoogle: vi.fn(),
      resendVerification: vi.fn(),
    },
  };
});

vi.mock('../components/auth/professional/GoogleRegisterButton', () => ({
  GoogleRegisterButton: ({
    onIdentity,
    onStatusChange,
  }: {
    onIdentity: (token: string, identity: { full_name: string; email: string }) => void;
    onStatusChange: (status: 'ready') => void;
  }) => (
    <button
      type="button"
      onClick={() => {
        onStatusChange('ready');
        onIdentity('google-id-token', {
          full_name: 'Martín Gómez',
          email: 'martin@example.com',
        });
      }}
    >
      Registrarme con Google
    </button>
  ),
}));

const mockedListTrades = vi.mocked(authService.listTrades);
const mockedRegisterProfessional = vi.mocked(authService.registerProfessional);
const mockedRegisterProfessionalWithGoogle = vi.mocked(
  authService.registerProfessionalWithGoogle,
);
const mockedSetAuthToken = vi.mocked(setAuthToken);

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/registro/profesional']}>
      <Routes>
        <Route path="/registro/profesional" element={<ProfessionalRegisterPage />} />
        <Route path="/dashboard" element={<p>marcador-dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillAccount(values: { dni?: string; password?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Nombre completo'), {
    target: { value: 'Ana Pérez' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'Ana@Example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: values.password ?? 'Password1#' },
  });
  fireEvent.change(screen.getByLabelText('DNI'), {
    target: { value: values.dni ?? '12345678' },
  });
}

async function selectTrade(name = 'Electricidad') {
  const trigger = await screen.findByRole('button', { name: 'Elegí tus oficios' });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByLabelText(name));
}

async function goToDeclaration(values: { dni?: string; password?: string } = {}) {
  fillAccount(values);
  await selectTrade();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  await screen.findByRole('heading', { name: 'Un paso más' });
}

function acceptDeclarationAndTerms() {
  fireEvent.click(screen.getByLabelText('Acepto la declaración jurada'));
  fireEvent.click(
    screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    }),
  );
}

describe('ProfessionalRegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedListTrades.mockResolvedValue([
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ]);
  });

  it('muestra el paso 1 y no llama al alta al continuar', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Soy profesional')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Ofrezco mis servicios de oficio' }),
    ).toBeInTheDocument();

    await goToDeclaration();

    expect(mockedRegisterProfessional).not.toHaveBeenCalled();
    expect(mockedRegisterProfessionalWithGoogle).not.toHaveBeenCalled();
  });

  it('muestra la declaración exacta con el nombre y los oficios en orden', async () => {
    renderPage();
    await goToDeclaration();

    expect(
      screen.getByText(
        'Yo, Ana Pérez, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: Electricidad.',
      ),
    ).toBeInTheDocument();
  });

  it('envía el payload de email exacto una sola vez y no guarda sesión', async () => {
    mockedRegisterProfessional.mockResolvedValueOnce({
      user_id: 101,
      professional_id: 55,
      email: 'ana@example.com',
      message: 'Registro exitoso',
      verification_required: true,
    });

    renderPage();
    await goToDeclaration();
    const declarationCheckbox = screen.getByLabelText('Acepto la declaración jurada');
    const termsCheckbox = screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    });
    fireEvent.click(declarationCheckbox);
    fireEvent.click(termsCheckbox);
    const submitBtn = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockedRegisterProfessional).toHaveBeenCalledWith({
        full_name: 'Ana Pérez',
        email: 'ana@example.com',
        password: 'Password1#',
        dni: '12345678',
        trades: ['electricidad'],
        declaration_accepted: true,
      });
    });
    expect(mockedRegisterProfessional).toHaveBeenCalledTimes(1);
    expect(mockedSetAuthToken).not.toHaveBeenCalled();
    expect(
      await screen.findByRole('heading', { name: 'Revisá tu correo' }),
    ).toBeInTheDocument();
  });

  it('envía el payload de Google sin nombre ni email y guarda el access_token', async () => {
    mockedRegisterProfessionalWithGoogle.mockResolvedValueOnce({
      user_id: 102,
      professional_id: 56,
      full_name: 'Martín Gómez',
      email: 'martin@example.com',
      access_token: 'jwt-google-professional',
      message: 'Registro exitoso',
      verification_required: false,
    });

    renderPage();
    await screen.findByRole('heading', { name: 'Datos de cuenta' });

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Martín Gómez');
    expect(screen.getByLabelText('Nombre completo')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');

    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password1#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    await selectTrade();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Un paso más' });

    acceptDeclarationAndTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockedRegisterProfessionalWithGoogle).toHaveBeenCalledWith({
        id_token: 'google-id-token',
        dni: '12345678',
        password: 'Password1#',
        trades: ['electricidad'],
        declaration_accepted: true,
      });
    });
    const payload = mockedRegisterProfessionalWithGoogle.mock.calls[0][0] as unknown as Record<
      string,
      unknown
    >;
    expect(payload).not.toHaveProperty('full_name');
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('profile_photo_url');
    expect(mockEstablishSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 102,
        fullName: 'Martín Gómez',
        email: 'martin@example.com',
        role: 'PROFESSIONAL',
        token: 'jwt-google-professional',
      }),
    );
    expect(await screen.findByText('marcador-dashboard')).toBeInTheDocument();
  });

  it('Volver conserva los datos del paso 1', async () => {
    renderPage();
    await goToDeclaration();

    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));

    expect(await screen.findByRole('heading', { name: 'Datos de cuenta' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana Pérez');
    expect(screen.getByLabelText('Email')).toHaveValue('Ana@Example.com');
    expect(screen.getByLabelText('DNI')).toHaveValue('12345678');
    expect(screen.getByText('Electricidad')).toBeInTheDocument();
  });

  it('un doble clic no duplica la solicitud', async () => {
    let resolveRequest: ((value: ProfessionalRegisterResponse) => void) | undefined;
    mockedRegisterProfessional.mockReturnValueOnce(
      new Promise<ProfessionalRegisterResponse>((resolve) => {
        resolveRequest = resolve;
      }),
    );

    renderPage();
    await goToDeclaration();
    acceptDeclarationAndTerms();

    const submit = screen.getByRole('button', { name: 'Crear cuenta' });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(mockedRegisterProfessional).toHaveBeenCalledTimes(1);

    resolveRequest?.({
      user_id: 101,
      professional_id: 55,
      email: 'ana@example.com',
      message: 'ok',
      verification_required: true,
    });
  });

  it('pasa role PROFESSIONAL a savePendingRegistrationUser en el alta con email', async () => {
    mockedRegisterProfessional.mockResolvedValueOnce({
      user_id: 101,
      professional_id: 55,
      email: 'ana@example.com',
      message: 'ok',
      verification_required: true,
    });

    renderPage();
    await goToDeclaration();
    const declarationCheckbox = screen.getByLabelText('Acepto la declaración jurada');
    const termsCheckbox = screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    });
    fireEvent.click(declarationCheckbox);
    fireEvent.click(termsCheckbox);
    const submitBtn = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSavePendingRegistrationUser).toHaveBeenCalledWith({
        id: 101,
        fullName: 'Ana Pérez',
        email: 'ana@example.com',
        role: 'PROFESSIONAL',
      });
    });
  });

  it('pasa role PROFESSIONAL a establishSession en el alta con Google', async () => {
    mockedRegisterProfessionalWithGoogle.mockResolvedValueOnce({
      user_id: 102,
      professional_id: 56,
      full_name: 'Martín Gómez',
      email: 'martin@example.com',
      access_token: 'jwt-google-professional',
      message: 'Registro exitoso',
      verification_required: false,
    });

    renderPage();
    await screen.findByRole('heading', { name: 'Datos de cuenta' });

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password1#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    await selectTrade();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Un paso más' });

    acceptDeclarationAndTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockEstablishSession).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 102,
          role: 'PROFESSIONAL',
        }),
      );
    });
  });

  it('deshabilita el botón de envío en el paso de declaración hasta marcar la casilla de Términos y Condiciones', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Datos de cuenta' });

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Martín Gómez' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'martin@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password1#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    await selectTrade();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Un paso más' });

    const submitBtn = screen.getByRole('button', { name: 'Crear cuenta' });
    const declarationCheckbox = screen.getByLabelText('Acepto la declaración jurada');
    const termsCheckbox = screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    });

    expect(submitBtn).toBeDisabled();

    fireEvent.click(declarationCheckbox);
    expect(submitBtn).toBeDisabled();

    fireEvent.click(termsCheckbox);
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(termsCheckbox);
    expect(submitBtn).toBeDisabled();
  });
});
