import { vi } from 'vitest';
import apiClient from './apiClient';
import { AuthApiError, authService } from './authService';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);

function axiosError(status: number, data?: unknown) {
  return {
    isAxiosError: true,
    message: 'Request failed',
    response: status === undefined ? undefined : { status, data },
  };
}

describe('authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registra un cliente por email y contraseña en POST /api/v1/register', async () => {
    const request = {
      full_name: 'Juan Pérez',
      email: 'juan@example.com',
      password: 'Password123#',
      dni: '12345678',
    };
    const response = { user_id: 42, message: 'Registro exitoso' };
    mockedPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerClient(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/register', request);
  });

  it('registra con Google en POST /api/v1/register/google con id_token, dni y password', async () => {
    const request = {
      id_token: 'google-id-token',
      dni: '12345678',
      password: 'Password123#',
    };
    const response = {
      user_id: 7,
      full_name: 'Martín Gómez',
      email: 'martin@gmail.com',
      profile_photo_url: 'https://example.com/photo.png',
      access_token: 'jwt-google',
    };
    mockedPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerWithGoogle(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/register/google', request);
  });

  it('obtiene el catálogo de oficios en GET /api/v1/trades', async () => {
    const response = [
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ];
    mockedGet.mockResolvedValueOnce({ data: response });

    await expect(authService.listTrades()).resolves.toEqual(response);
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/trades');
  });

  it('registra un profesional por email con DNI, oficios y declaración', async () => {
    const request = {
      full_name: 'Ana Pérez',
      email: 'ana@example.com',
      password: 'Password1#',
      dni: '12345678',
      trades: ['electricidad', 'plomeria'],
      declaration_accepted: true as const,
    };
    const response = {
      user_id: 101,
      professional_id: 55,
      email: 'ana@example.com',
      message: 'Registro exitoso. Revisá tu correo para verificar la cuenta.',
      verification_required: true as const,
    };
    mockedPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerProfessional(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/register/professional', request);
  });

  it('registra un profesional con Google sin enviar nombre, email ni foto', async () => {
    const request = {
      id_token: 'google-id-token',
      dni: '12345678',
      password: 'Password1#',
      trades: ['electricidad'],
      declaration_accepted: true as const,
    };
    const response = {
      user_id: 102,
      professional_id: 56,
      full_name: 'Ana Pérez',
      email: 'ana@example.com',
      profile_photo_url: null,
      access_token: 'jwt-google-professional',
      message: 'Registro exitoso. Tu cuenta profesional ya está activa.',
      verification_required: false as const,
    };
    mockedPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerProfessionalWithGoogle(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/register/professional/google', request);
    const payload = mockedPost.mock.calls[0][1] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('full_name');
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('profile_photo_url');
  });

  it('verifica el email en POST /api/v1/verify devolviendo accessToken en camelCase', async () => {
    const request = { token: 'verify-token' };
    const response = { message: 'Email verificado exitosamente', accessToken: 'jwt-verify' };
    mockedPost.mockResolvedValueOnce({ data: response });

    const result = await authService.verifyEmail(request);

    expect(result).toEqual(response);
    expect(result.accessToken).toBe('jwt-verify');
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/verify', request);
  });

  it('reenvía la verificación en POST /api/v1/resend-verification', async () => {
    const request = { email: 'juan@example.com' };
    const response = { message: 'Correo reenviado' };
    mockedPost.mockResolvedValueOnce({ data: response });

    await expect(authService.resendVerification(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/resend-verification', request);
  });

  it('mapea errores 409 con resend_verification conservando el código y los campos', async () => {
    mockedPost.mockRejectedValueOnce(
      axiosError(409, {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'El email ya está registrado',
        fields: [{ field: 'resend_verification', message: 'true' }],
      }),
    );

    await expect(
      authService.registerClient({
        full_name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'Password123#',
        dni: '12345678',
      }),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      code: 'EMAIL_ALREADY_REGISTERED',
      status: 409,
      message: 'El email ya está registrado',
      fields: [{ field: 'resend_verification', message: 'true' }],
    });
  });

  it('mapea INVALID_DNI, DNI_ALREADY_REGISTERED, INVALID_DECLARATION y GOOGLE_INVALID_TOKEN', async () => {
    mockedPost.mockRejectedValueOnce(
      axiosError(400, {
        code: 'INVALID_DNI',
        message: 'El DNI debe tener exactamente 7 u 8 dígitos',
        fields: [{ field: 'dni', message: 'El DNI debe tener exactamente 7 u 8 dígitos' }],
      }),
    );
    await expect(
      authService.registerProfessional({
        full_name: 'Ana Pérez',
        email: 'ana@example.com',
        password: 'Password1#',
        dni: '123',
        trades: ['electricidad'],
        declaration_accepted: true,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_DNI', status: 400 });

    mockedPost.mockRejectedValueOnce(
      axiosError(409, {
        code: 'DNI_ALREADY_REGISTERED',
        message: 'El DNI ya está registrado',
        fields: [{ field: 'dni', message: 'El DNI ya está registrado' }],
      }),
    );
    await expect(
      authService.registerClient({
        full_name: 'Ana Pérez',
        email: 'ana@example.com',
        password: 'Password1#',
        dni: '12345678',
      }),
    ).rejects.toMatchObject({ code: 'DNI_ALREADY_REGISTERED', status: 409 });

    mockedPost.mockRejectedValueOnce(
      axiosError(400, {
        code: 'INVALID_DECLARATION',
        message: 'La declaración jurada debe ser aceptada.',
        fields: [{ field: 'declaration_accepted', message: 'Debe aceptar' }],
      }),
    );
    await expect(
      authService.registerProfessional({
        full_name: 'Ana Pérez',
        email: 'ana@example.com',
        password: 'Password1#',
        dni: '12345678',
        trades: ['electricidad'],
        declaration_accepted: true,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_DECLARATION', status: 400 });

    mockedPost.mockRejectedValueOnce(
      axiosError(403, {
        code: 'GOOGLE_INVALID_TOKEN',
        message: 'Token de Google inválido',
        fields: [],
      }),
    );
    await expect(
      authService.registerProfessionalWithGoogle({
        id_token: 'expired',
        dni: '12345678',
        password: 'Password1#',
        trades: ['electricidad'],
        declaration_accepted: true,
      }),
    ).rejects.toMatchObject({ code: 'GOOGLE_INVALID_TOKEN', status: 403 });
  });

  it('mapea errores 410 y 429 del backend', async () => {
    mockedPost.mockRejectedValueOnce(
      axiosError(410, {
        code: 'TOKEN_EXPIRED',
        message: 'El token expiró o ya fue utilizado',
        fields: null,
      }),
    );

    await expect(authService.verifyEmail({ token: 'expired' })).rejects.toMatchObject({
      code: 'TOKEN_EXPIRED',
      status: 410,
    });

    mockedPost.mockRejectedValueOnce(
      axiosError(429, {
        code: 'TOO_MANY_RESENDS',
        message: 'Alcanzaste el límite de reenvíos',
        fields: null,
      }),
    );

    await expect(
      authService.resendVerification({ email: 'juan@example.com' }),
    ).rejects.toMatchObject({
      code: 'TOO_MANY_RESENDS',
      status: 429,
    });
  });

  it('mapea errores de red a un mensaje amigable', async () => {
    mockedPost.mockRejectedValueOnce(
      axiosError(undefined as unknown as number, undefined),
    );

    const promise = authService.resendVerification({ email: 'juan@example.com' });

    await expect(promise).rejects.toBeInstanceOf(AuthApiError);
    await expect(promise).rejects.toMatchObject({
      message: expect.stringContaining('No pudimos conectarnos'),
    });
  });
});
