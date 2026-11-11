import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import apiClient, { SESSION_STORAGE_KEY } from './apiClient';
import {
  authService,
  AuthApiError,
  AUTH_MESSAGES,
  formatSanctionDate,
  toUserSession,
} from './authService';
import { AuthServiceError } from '../types/auth';
import type { LoginResponse, SwitchRoleResponse, UserSession } from '../types/auth';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
  SESSION_STORAGE_KEY: 'al_toque_session',
}));

const mockGet = apiClient.get as unknown as ReturnType<typeof vi.fn>;
const mockPost = apiClient.post as unknown as ReturnType<typeof vi.fn>;
const mockDelete = apiClient.delete as unknown as ReturnType<typeof vi.fn>;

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

/** Construye un objeto con forma de error Axios para el flujo de registro. */
function axiosError(status: number | undefined, data?: unknown) {
  return {
    isAxiosError: true,
    message: 'Request failed',
    response: status === undefined ? undefined : { status, data },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

/* ================================================================== *
 * Switch Role (specs/04-dual-role-frontend)
 * ================================================================== */

describe('authService · switchRole', () => {
  const mockSwitchResponse: SwitchRoleResponse = {
    token: 'jwt-switched-token',
    role: 'PROFESSIONAL',
    roles: ['CLIENT', 'PROFESSIONAL'],
    message: 'Rol cambiado exitosamente',
  };

  it('despacha POST /api/v1/me/switch-role con el rol indicado', async () => {
    mockPost.mockResolvedValueOnce({ data: mockSwitchResponse });

    const result = await authService.switchRole('PROFESSIONAL');

    expect(mockPost).toHaveBeenCalledWith('/api/v1/me/switch-role', {
      role: 'PROFESSIONAL',
    });
    expect(result).toEqual(mockSwitchResponse);
  });

  it('despacha POST /api/v1/me/switch-role para cambiar a CLIENT', async () => {
    const clientSwitchResponse: SwitchRoleResponse = {
      ...mockSwitchResponse,
      role: 'CLIENT',
    };
    mockPost.mockResolvedValueOnce({ data: clientSwitchResponse });

    const result = await authService.switchRole('CLIENT');

    expect(mockPost).toHaveBeenCalledWith('/api/v1/me/switch-role', {
      role: 'CLIENT',
    });
    expect(result.role).toBe('CLIENT');
  });

  it('mapea error 400 a AuthServiceError con tipo network_error', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(400, {
        status: 400,
        message: 'Rol inválido',
      }),
    );

    await expect(authService.switchRole('PROFESSIONAL')).rejects.toMatchObject({
      name: 'AuthServiceError',
      status: 400,
      feedbackType: 'network_error',
    });
  });

  it('mapea error 403 a AuthServiceError con tipo unverified_account', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, {
        status: 403,
        message: 'Rol no asignado',
      }),
    );

    await expect(authService.switchRole('PROFESSIONAL')).rejects.toMatchObject({
      name: 'AuthServiceError',
      status: 403,
      feedbackType: 'unverified_account',
    });
  });
});

/* ================================================================== *
 * Baja de cuenta
 * ================================================================== */

describe('authService · deleteAccount', () => {
  it('despacha DELETE /api/v1/me', async () => {
    mockDelete.mockResolvedValueOnce({ status: 204 });

    await authService.deleteAccount();

    expect(mockDelete).toHaveBeenCalledWith('/api/v1/me');
  });

  it('propaga un error de red como AuthServiceError', async () => {
    mockDelete.mockRejectedValueOnce(buildNetworkError());

    await expect(authService.deleteAccount()).rejects.toMatchObject({
      name: 'AuthServiceError',
      status: 0,
      feedbackType: 'network_error',
    });
  });
});

/* ================================================================== *
 * Login (specs/03-login-de-cuenta)
 * ================================================================== */

describe('authService · login', () => {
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

describe('authService · loginWithGoogle', () => {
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

  it('mapea GOOGLE_INVALID_TOKEN a un mensaje de token vencido', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, { code: 'GOOGLE_INVALID_TOKEN', message: 'Token de Google inválido' }),
    );

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      status: 403,
      message: AUTH_MESSAGES.googleInvalidToken,
    });
  });

  it('mapea GOOGLE_ACCOUNT_NOT_FOUND (404) a un mensaje que invita a registrarse', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(404, {
        code: 'GOOGLE_ACCOUNT_NOT_FOUND',
        message: 'No existe una cuenta registrada con este correo de Google.',
      }),
    );

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      status: 404,
      message: AUTH_MESSAGES.googleAccountNotFound,
    });
  });

  it('mapea GOOGLE_NOT_CONFIGURED a un mensaje de entorno no disponible', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(503, { code: 'GOOGLE_NOT_CONFIGURED', message: 'Google no configurado' }),
    );

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      status: 503,
      message: AUTH_MESSAGES.googleUnavailable,
    });
  });

  it('mapea un fallo de red a feedback de conexión', async () => {
    mockPost.mockRejectedValueOnce(buildNetworkError());

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      feedbackType: 'network_error',
      status: 0,
    });
  });
});

describe('authService · persistencia de sesión', () => {
  it('toUserSession conserva el rol y el id público del profesional', () => {
    const professionalId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

    const session = toUserSession({
      ...mockLoginResponse,
      role: 'PROFESSIONAL',
      professionalId,
    });

    expect(session.role).toBe('PROFESSIONAL');
    expect(session.professionalId).toBe(professionalId);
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

  it('getStoredSession acepta sesiones con rol CLIENT, PROFESSIONAL y ADMIN', () => {
    const clientSession: UserSession = {
      ...mockLoginResponse,
      role: 'CLIENT',
      roles: ['CLIENT'],
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(clientSession);
    expect(authService.getStoredSession()).toEqual(clientSession);

    const proSession: UserSession = {
      ...mockLoginResponse,
      role: 'PROFESSIONAL',
      roles: ['CLIENT', 'PROFESSIONAL'],
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(proSession);
    expect(authService.getStoredSession()).toEqual(proSession);

    const adminSession: UserSession = {
      ...mockLoginResponse,
      role: 'ADMIN',
      roles: ['ADMIN'],
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(adminSession);
    expect(authService.getStoredSession()).toEqual(adminSession);
  });

  it('getStoredSession acepta sesiones legadas sin rol ni roles', () => {
    const legacySession: UserSession = {
      ...mockLoginResponse,
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(legacySession);

    const stored = authService.getStoredSession();
    expect(stored).toEqual(legacySession);
    expect(stored?.role).toBeUndefined();
    expect(stored?.roles).toBeUndefined();
  });

  it('getStoredSession rechaza sesiones con rol inválido (cadena no reconocida, número o null)', () => {
    const base = {
      id: 1,
      fullName: 'Usuario',
      email: 'u@ejemplo.com',
      token: 'jwt-token',
      authenticatedAt: Date.now(),
    };

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...base, role: 'SUPERUSER' }));
    expect(authService.getStoredSession()).toBeNull();

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...base, role: 123 }));
    expect(authService.getStoredSession()).toBeNull();

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...base, role: null }));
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

describe('toUserSession', () => {
  it('incluye el rol si viene definido en LoginResponse', () => {
    const clientResponse: LoginResponse = {
      ...mockLoginResponse,
      role: 'CLIENT',
    };
    const clientSession = toUserSession(clientResponse);
    expect(clientSession.role).toBe('CLIENT');
    expect('role' in clientSession).toBe(true);

    const proResponse: LoginResponse = {
      ...mockLoginResponse,
      role: 'PROFESSIONAL',
    };
    const proSession = toUserSession(proResponse);
    expect(proSession.role).toBe('PROFESSIONAL');
    expect('role' in proSession).toBe(true);

    const adminResponse: LoginResponse = {
      ...mockLoginResponse,
      role: 'ADMIN',
      roles: ['ADMIN'],
    };
    const adminSession = toUserSession(adminResponse);
    expect(adminSession.role).toBe('ADMIN');
    expect(adminSession.roles).toEqual(['ADMIN']);
  });

  it('no incluye la propiedad role si response.role es undefined', () => {
    const responseWithoutRole: LoginResponse = {
      ...mockLoginResponse,
      role: undefined,
    };
    const session = toUserSession(responseWithoutRole);
    expect('role' in session).toBe(false);
    expect(session.role).toBeUndefined();
  });

  it('conserva profileCompleted cuando el backend lo informa', () => {
    expect(
      toUserSession({ ...mockLoginResponse, profileCompleted: true }).profileCompleted,
    ).toBe(true);
    expect(
      toUserSession({ ...mockLoginResponse, profileCompleted: false }).profileCompleted,
    ).toBe(false);
  });

  it('no inventa profileCompleted en sesiones de login que no lo traen', () => {
    const session = toUserSession({ ...mockLoginResponse, profileCompleted: undefined });
    expect('profileCompleted' in session).toBe(false);
  });

  it('transfiere roles cuando vienen definidos en LoginResponse', () => {
    const dualResponse: LoginResponse = {
      ...mockLoginResponse,
      role: 'CLIENT',
      roles: ['CLIENT', 'PROFESSIONAL'],
    };
    const session = toUserSession(dualResponse);
    expect(session.roles).toEqual(['CLIENT', 'PROFESSIONAL']);
    expect('roles' in session).toBe(true);
  });

  it('no incluye la propiedad roles si response.roles es undefined', () => {
    const legacyResponse: LoginResponse = {
      ...mockLoginResponse,
      roles: undefined,
    };
    const session = toUserSession(legacyResponse);
    expect('roles' in session).toBe(false);
    expect(session.roles).toBeUndefined();
  });
});

describe('authService · mapeo de errores HTTP (login)', () => {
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

  it('mapea 403 a cuenta no verificada cuando no hay código de sanción', async () => {
    mockPost.mockRejectedValueOnce(buildHttpError(403, { status: 403 }));

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('unverified_account');
    expect(error.status).toBe(403);
    expect(error.message).toBe(AUTH_MESSAGES.unverifiedAccount);
  });

  it('mapea 403 ACCOUNT_BANNED a feedback de ban permanente en login tradicional', async () => {
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, {
        code: 'ACCOUNT_BANNED',
        message: 'Account banned',
      }),
    );

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('account_banned');
    expect(error.status).toBe(403);
    expect(error.message).toBe('Tu cuenta fue suspendida de forma permanente por un administrador.');
    expect(error.endsAt).toBeUndefined();
  });

  it('mapea 403 ACCOUNT_RESTRICTED con fecha válida formateada en login tradicional', async () => {
    const rawDate = '2026-12-17T20:15:00Z';
    const formattedDate = formatSanctionDate(rawDate);

    mockPost.mockRejectedValueOnce(
      buildHttpError(403, {
        code: 'ACCOUNT_RESTRICTED',
        message: 'Account restricted',
        endsAt: rawDate,
      }),
    );

    const error = await expectAuthError();

    expect(error.feedbackType).toBe('account_restricted');
    expect(error.status).toBe(403);
    expect(error.endsAt).toBe(rawDate);
    expect(error.message).toBe(`Tu cuenta está restringida hasta el ${formattedDate}.`);
  });

  it('mapea 403 ACCOUNT_RESTRICTED sin fecha o con fecha inválida a mensaje sin fecha', async () => {
    // Sin fecha
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, {
        code: 'ACCOUNT_RESTRICTED',
      }),
    );

    const errorNoDate = await expectAuthError();
    expect(errorNoDate.feedbackType).toBe('account_restricted');
    expect(errorNoDate.endsAt).toBeUndefined();
    expect(errorNoDate.message).toBe('Tu cuenta está restringida temporalmente.');

    // Con fecha inválida
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, {
        code: 'ACCOUNT_RESTRICTED',
        endsAt: 'fecha-invalida',
      }),
    );

    const errorInvalidDate = await expectAuthError();
    expect(errorInvalidDate.feedbackType).toBe('account_restricted');
    expect(errorInvalidDate.endsAt).toBeUndefined();
    expect(errorInvalidDate.message).toBe('Tu cuenta está restringida temporalmente.');
  });

  it('mapea 403 de sanción en login de Google a account_banned y account_restricted', async () => {
    // Google login con ACCOUNT_BANNED
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, { code: 'ACCOUNT_BANNED', message: 'Ban' }),
    );

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      feedbackType: 'account_banned',
      status: 403,
      message: 'Tu cuenta fue suspendida de forma permanente por un administrador.',
    });

    // Google login con ACCOUNT_RESTRICTED
    const rawDate = '2026-12-17T20:15:00Z';
    const formatted = formatSanctionDate(rawDate);
    mockPost.mockRejectedValueOnce(
      buildHttpError(403, { code: 'ACCOUNT_RESTRICTED', endsAt: rawDate }),
    );

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      feedbackType: 'account_restricted',
      status: 403,
      endsAt: rawDate,
      message: `Tu cuenta está restringida hasta el ${formatted}.`,
    });

    // Google login con 403 estándar sin código de sanción
    mockPost.mockRejectedValueOnce(buildHttpError(403, { status: 403 }));

    await expect(authService.loginWithGoogle({ idToken: 'token' })).rejects.toMatchObject({
      feedbackType: 'invalid_credentials',
      status: 403,
      message: AUTH_MESSAGES.googleInvalidToken,
    });
  });

  it('formatSanctionDate formatea fechas válidas y retorna null para inválidas', () => {
    expect(formatSanctionDate('2026-12-17T20:15:00Z')).toBeTruthy();
    expect(formatSanctionDate('invalido')).toBeNull();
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

describe('authService · resendVerificationEmail (login)', () => {
  it('despacha POST /api/v1/resend-verification con el correo normalizado', async () => {
    mockPost.mockResolvedValueOnce({ data: { message: 'Correo reenviado' } });

    const result = await authService.resendVerificationEmail('  Usuario@Ejemplo.com  ');

    expect(mockPost).toHaveBeenCalledWith('/api/v1/resend-verification', {
      email: 'usuario@ejemplo.com',
    });
    expect(result.message).toBe('Correo reenviado');
  });
});

/* ================================================================== *
 * Registro y verificación (dev)
 * ================================================================== */

describe('authService · registro', () => {
  it('registra un cliente por email y contraseña en POST /api/v1/register', async () => {
    const request = {
      full_name: 'Juan Pérez',
      email: 'juan@example.com',
      password: 'Password123#',
      dni: '12345678',
    };
    const response = { user_id: 42, message: 'Registro exitoso' };
    mockPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerClient(request)).resolves.toEqual(response);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/register', request);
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
    mockPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerWithGoogle(request)).resolves.toEqual(response);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/register/google', request);
  });

  it('obtiene el catálogo de oficios en GET /api/v1/trades', async () => {
    const response = [
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ];
    mockGet.mockResolvedValueOnce({ data: response });

    await expect(authService.listTrades()).resolves.toEqual(response);
    expect(mockGet).toHaveBeenCalledWith('/api/v1/trades');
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
    mockPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerProfessional(request)).resolves.toEqual(response);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/register/professional', request);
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
    mockPost.mockResolvedValueOnce({ data: response });

    await expect(authService.registerProfessionalWithGoogle(request)).resolves.toEqual(response);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/register/professional/google', request);
    const payload = mockPost.mock.calls[0][1] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('full_name');
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('profile_photo_url');
  });
});

describe('authService · verificación de email', () => {
  it('verifica el email en POST /api/v1/verify devolviendo accessToken en camelCase', async () => {
    const request = { token: 'verify-token' };
    const response = { message: 'Email verificado exitosamente', accessToken: 'jwt-verify' };
    mockPost.mockResolvedValueOnce({ data: response });

    const result = await authService.verifyEmail(request);

    expect(result).toEqual(response);
    expect(result.accessToken).toBe('jwt-verify');
    expect(mockPost).toHaveBeenCalledWith('/api/v1/verify', request);
  });

  it('reenvía la verificación en POST /api/v1/resend-verification', async () => {
    const request = { email: 'juan@example.com' };
    const response = { message: 'Correo reenviado' };
    mockPost.mockResolvedValueOnce({ data: response });

    await expect(authService.resendVerification(request)).resolves.toEqual(response);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/resend-verification', request);
  });
});

describe('authService · mapeo de errores del registro', () => {
  it('mapea errores 409 con resend_verification conservando el código y los campos', async () => {
    mockPost.mockRejectedValueOnce(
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
    mockPost.mockRejectedValueOnce(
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

    mockPost.mockRejectedValueOnce(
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

    mockPost.mockRejectedValueOnce(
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

    mockPost.mockRejectedValueOnce(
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
    mockPost.mockRejectedValueOnce(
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

    mockPost.mockRejectedValueOnce(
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

  it('copia role del error 410 al AuthApiError cuando es CLIENT o PROFESSIONAL y lo descarta si es otro valor', async () => {
    // 1. Caso PROFESSIONAL
    mockPost.mockRejectedValueOnce(
      axiosError(410, {
        code: 'TOKEN_EXPIRED',
        message: 'El token expiró o ya fue utilizado',
        role: 'PROFESSIONAL',
        fields: null,
      }),
    );
    const errorPro = await authService.verifyEmail({ token: 'expired-pro' }).catch((e) => e);
    expect(errorPro).toBeInstanceOf(AuthApiError);
    expect(errorPro.role).toBe('PROFESSIONAL');
    expect(errorPro.status).toBe(410);

    // 2. Caso CLIENT
    mockPost.mockRejectedValueOnce(
      axiosError(410, {
        code: 'TOKEN_EXPIRED',
        message: 'El token expiró o ya fue utilizado',
        role: 'CLIENT',
        fields: null,
      }),
    );
    const errorClient = await authService.verifyEmail({ token: 'expired-cli' }).catch((e) => e);
    expect(errorClient).toBeInstanceOf(AuthApiError);
    expect(errorClient.role).toBe('CLIENT');
    expect(errorClient.status).toBe(410);

    // 3. Caso otro valor (descartado -> undefined)
    mockPost.mockRejectedValueOnce(
      axiosError(410, {
        code: 'TOKEN_EXPIRED',
        message: 'El token expiró o ya fue utilizado',
        role: 'ADMIN',
        fields: null,
      }),
    );
    const errorOther = await authService.verifyEmail({ token: 'expired-other' }).catch((e) => e);
    expect(errorOther).toBeInstanceOf(AuthApiError);
    expect(errorOther.role).toBeUndefined();
    expect(errorOther.status).toBe(410);
  });

  it('mapea errores de red a un mensaje amigable', async () => {
    mockPost.mockRejectedValueOnce(axiosError(undefined, undefined));

    const promise = authService.resendVerification({ email: 'juan@example.com' });

    await expect(promise).rejects.toBeInstanceOf(AuthApiError);
    await expect(promise).rejects.toMatchObject({
      message: expect.stringContaining('No pudimos conectarnos'),
    });
  });
});
