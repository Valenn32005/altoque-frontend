import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import apiClient, { SESSION_STORAGE_KEY } from './apiClient';
import { authService, AUTH_MESSAGES } from './authService';
import { AuthServiceError } from '../types/auth';
import type { LoginResponse, UserSession } from '../types/auth';

vi.mock('./apiClient', () => ({
  default: {
    post: vi.fn(),
  },
  SESSION_STORAGE_KEY: 'al_toque_session',
}));

const mockPost = apiClient.post as unknown as ReturnType<typeof vi.fn>;

const mockLoginResponse: LoginResponse = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: 'https://ejemplo.com/avatar.jpg',
  token: 'jwt-token-de-prueba',
};

/** Construye un `AxiosError` con respuesta HTTP para simular códigos de estado. */
function buildHttpError(status: number, data?: unknown): AxiosError {
  const error = new AxiosError('Request failed');
  error.response = {
    status,
    statusText: '',
    data,
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  } as AxiosError['response'];
  return error;
}

/** Construye un `AxiosError` sin respuesta (fallo de red / timeout). */
function buildNetworkError(): AxiosError {
  return new AxiosError('Network Error', AxiosError.ERR_NETWORK);
}

describe('authService · login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('despacha POST /api/v1/login con el email normalizado', async () => {
    mockPost.mockResolvedValueOnce({ data: mockLoginResponse });

    await authService.login({ email: '  Usuario@Ejemplo.com  ', password: 'Password123#' });

    expect(mockPost).toHaveBeenCalledWith('/api/v1/login', {
      email: 'usuario@ejemplo.com',
      password: 'Password123#',
    });
  });

  it('retorna el LoginResponse del backend', async () => {
    mockPost.mockResolvedValueOnce({ data: mockLoginResponse });

    const result = await authService.login({
      email: 'usuario@ejemplo.com',
      password: 'Password123#',
    });

    expect(result).toEqual(mockLoginResponse);
    expect(result.token).toBe('jwt-token-de-prueba');
  });

  it('no trunca contraseñas con caracteres especiales', async () => {
    mockPost.mockResolvedValueOnce({ data: mockLoginResponse });

    await authService.login({ email: 'usuario@ejemplo.com', password: 'clave /# $% con espacios' });

    expect(mockPost).toHaveBeenCalledWith('/api/v1/login', {
      email: 'usuario@ejemplo.com',
      password: 'clave /# $% con espacios',
    });
  });
});

describe('authService · persistencia de sesión', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('saveSession persiste la sesión con la clave al_toque_session', () => {
    const session: UserSession = {
      ...mockLoginResponse,
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };

    authService.saveSession(session);

    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string)).toEqual(session);
  });

  it('getStoredSession recupera la sesión persistida', () => {
    const session: UserSession = {
      ...mockLoginResponse,
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(session);

    expect(authService.getStoredSession()).toEqual(session);
  });

  it('getStoredSession retorna null si no hay sesión', () => {
    expect(authService.getStoredSession()).toBeNull();
  });

  it('getStoredSession retorna null si el JSON está corrupto', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{ json-invalido');
    expect(authService.getStoredSession()).toBeNull();
  });

  it('getStoredSession retorna null si faltan campos obligatorios', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ id: 1, fullName: 'X' }));
    expect(authService.getStoredSession()).toBeNull();
  });

  it('clearSession elimina la sesión almacenada', () => {
    const session: UserSession = {
      ...mockLoginResponse,
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(session);

    authService.clearSession();

    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(authService.getStoredSession()).toBeNull();
  });
});

describe('authService · mapeo de errores HTTP', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  async function expectAuthError() {
    try {
      await authService.login({ email: 'usuario@ejemplo.com', password: 'Password123#' });
      throw new Error('La promesa debió rechazarse');
    } catch (error) {
      expect(error).toBeInstanceOf(AuthServiceError);
      return error as AuthServiceError;
    }
  }

  it('mapea 401 a un mensaje genérico anti-enumeración', async () => {
    mockPost.mockRejectedValueOnce(buildHttpError(401, { status: 401, message: 'detalle interno' }));

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('invalid_credentials');
    expect(error.status).toBe(401);
    expect(error.message).toBe(AUTH_MESSAGES.invalidCredentials);
    // No debe filtrar el mensaje crudo del backend.
    expect(error.message).not.toContain('detalle interno');
  });

  it('mapea 400 a errores por campo sin exponer detalles técnicos', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(400, {
        status: 400,
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'Formato de email inválido' }],
      }),
    );

    const error = await expectAuthError();

    expect(error.status).toBe(400);
    expect(error.fieldErrors).toEqual([{ field: 'email', message: 'Formato de email inválido' }]);
  });

  it('mapea 403 a cuenta no verificada', async () => {
    mockPost.mockRejectedValueOnce(buildHttpError(403, { status: 403 }));

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('unverified_account');
    expect(error.status).toBe(403);
    expect(error.message).toBe(AUTH_MESSAGES.unverifiedAccount);
  });

  it('mapea 429 a rate limiting con mensaje de espera', async () => {
    mockPost.mockRejectedValueOnce(buildHttpError(429, { status: 429 }));

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('rate_limited');
    expect(error.status).toBe(429);
    expect(error.message).toBe(AUTH_MESSAGES.rateLimited);
  });

  it('mapea un error de red a mensaje de contingencia', async () => {
    mockPost.mockRejectedValueOnce(buildNetworkError());

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('network_error');
    expect(error.status).toBe(0);
    expect(error.message).toBe(AUTH_MESSAGES.networkError);
  });

  it('mapea un 500 a mensaje de contingencia sin exponer detalles', async () => {
    mockPost.mockRejectedValueOnce(buildHttpError(500, { status: 500, message: 'stacktrace' }));

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('network_error');
    expect(error.message).toBe(AUTH_MESSAGES.networkError);
    expect(error.message).not.toContain('stacktrace');
  });
});

describe('authService · resendVerificationEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('despacha POST /api/v1/auth/resend-verification con el correo normalizado', async () => {
    mockPost.mockResolvedValueOnce({ data: { message: 'Correo reenviado' } });

    const result = await authService.resendVerificationEmail('  Usuario@Ejemplo.com  ');

    expect(mockPost).toHaveBeenCalledWith('/api/v1/auth/resend-verification', {
      email: 'usuario@ejemplo.com',
    });
    expect(result.message).toBe('Correo reenviado');
  });
});

describe('authService · loginWithGoogle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('despacha POST /api/v1/login/google con el idToken', async () => {
    mockPost.mockResolvedValueOnce({ data: mockLoginResponse });

    const result = await authService.loginWithGoogle({ idToken: 'google-id-token' });

    expect(mockPost).toHaveBeenCalledWith('/api/v1/login/google', {
      idToken: 'google-id-token',
    });
    expect(result).toEqual(mockLoginResponse);
  });

  it('propaga el error estructurado ante un idToken inválido (400)', async () => {
    mockPost.mockRejectedValueOnce(buildHttpError(400, { status: 400 }));

    await expect(authService.loginWithGoogle({ idToken: 'invalido' })).rejects.toBeInstanceOf(
      AuthServiceError,
    );
  });

  it('mapea un fallo de red a feedback de conexión', async () => {
    mockPost.mockRejectedValueOnce(buildNetworkError());

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      feedbackType: 'network_error',
      status: 0,
    });
  });
});
