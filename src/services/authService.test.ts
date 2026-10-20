import { vi } from 'vitest';
import apiClient from './apiClient';
import { AuthApiError, authService } from './authService';

vi.mock('./apiClient', () => ({
  default: {
    post: vi.fn(),
  },
}));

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
    };
    const response = { user_id: 42, message: 'Registro exitoso' };
    mockedPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerClient(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/register', request);
  });

  it('registra con Google en POST /api/v1/register/google y devuelve access_token', async () => {
    const request = { id_token: 'google-id-token' };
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
      }),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      code: 'EMAIL_ALREADY_REGISTERED',
      status: 409,
      message: 'El email ya está registrado',
      fields: [{ field: 'resend_verification', message: 'true' }],
    });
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
