import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import apiClient, {
  DEFAULT_API_TIMEOUT_MS,
  SANCTION_NOTICE_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  getAuthToken,
  getSanctionListenerCount,
  registerSanctionListener,
  resetSanctionHandling,
  setAuthToken,
} from './apiClient';
import type { AuthSanctionErrorPayload, UserSession } from '../types/auth';

/**
 * Ejecuta la cadena de interceptores de request registrados sobre una config
 * sintética, replicando lo que Axios hace antes de despachar una petición.
 */
async function runRequestInterceptors(
  config: InternalAxiosRequestConfig,
): Promise<InternalAxiosRequestConfig> {
  const handlers = (
    apiClient.interceptors.request as unknown as {
      handlers: Array<{ fulfilled: (c: InternalAxiosRequestConfig) => InternalAxiosRequestConfig }>;
    }
  ).handlers;

  let current = config;
  for (const handler of handlers) {
    if (handler?.fulfilled) {
      current = handler.fulfilled(current);
    }
  }
  return current;
}

function buildConfig(): InternalAxiosRequestConfig {
  return { headers: new AxiosHeaders() } as unknown as InternalAxiosRequestConfig;
}

const validSession: UserSession = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token-de-prueba',
  authenticatedAt: Date.now(),
};

describe('apiClient · configuración base', () => {
  it('debe tener baseURL configurada desde VITE_API_BASE_URL', () => {
    expect(apiClient.defaults.baseURL).toBe(import.meta.env.VITE_API_BASE_URL);
  });

  it('debe tener un timeout suficiente para el cold start del hosting free tier', () => {
    // Render free tier suspende el backend por inactividad y el spin-up
    // tarda ~50-60 s: con 10 s el login cortaba como "error de conexión".
    expect(DEFAULT_API_TIMEOUT_MS).toBeGreaterThanOrEqual(120000);
    expect(apiClient.defaults.timeout).toBe(DEFAULT_API_TIMEOUT_MS);
  });

  it('debe tener Content-Type application/json por defecto', () => {
    expect(apiClient.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('la baseURL no debe estar vacía', () => {
    expect(apiClient.defaults.baseURL).toBeTruthy();
    expect(typeof apiClient.defaults.baseURL).toBe('string');
  });

  it('expone la clave de almacenamiento al_toque_session', () => {
    expect(SESSION_STORAGE_KEY).toBe('al_toque_session');
  });
});

describe('apiClient · gestión de token (setAuthToken / getAuthToken)', () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthToken(null);
  });

  afterEach(() => {
    localStorage.clear();
    setAuthToken(null);
  });

  it('debe permitir almacenar y recuperar el token de autenticación', () => {
    setAuthToken('test-jwt-token');
    expect(getAuthToken()).toBe('test-jwt-token');
  });

  it('debe limpiar el token de autenticación al pasar null', () => {
    setAuthToken('test-jwt-token');
    setAuthToken(null);
    expect(getAuthToken()).toBeNull();
  });
});

describe('apiClient · interceptor de autenticación (sesión de login)', () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthToken(null);
  });

  afterEach(() => {
    localStorage.clear();
    setAuthToken(null);
  });

  it('inyecta Authorization: Bearer <token> cuando hay sesión activa', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession));

    const config = await runRequestInterceptors(buildConfig());

    expect(config.headers.get('Authorization')).toBe(`Bearer ${validSession.token}`);
  });

  it('no inyecta Authorization cuando no hay sesión almacenada', async () => {
    const config = await runRequestInterceptors(buildConfig());

    expect(config.headers.get('Authorization')).toBeUndefined();
  });

  it('no inyecta Authorization cuando el token está vacío', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ ...validSession, token: '' }),
    );

    const config = await runRequestInterceptors(buildConfig());

    expect(config.headers.get('Authorization')).toBeUndefined();
  });

  it('ignora una sesión corrupta sin lanzar excepciones', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{ json-invalido');

    const config = await runRequestInterceptors(buildConfig());

    expect(config.headers.get('Authorization')).toBeUndefined();
  });

  it('ignora un payload sin la propiedad token', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ id: 1 }));

    const config = await runRequestInterceptors(buildConfig());

    expect(config.headers.get('Authorization')).toBeUndefined();
  });

  it('funciona aunque localStorage.getItem falle', async () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('localStorage no disponible');
    });

    const config = await runRequestInterceptors(buildConfig());

    expect(config.headers.get('Authorization')).toBeUndefined();
    spy.mockRestore();
  });
});

async function runResponseErrorInterceptors(error: unknown): Promise<unknown> {
  const handlers = (
    apiClient.interceptors.response as unknown as {
      handlers: Array<{ rejected?: (err: unknown) => unknown }>;
    }
  ).handlers;

  let currentError = error;
  for (const handler of handlers) {
    if (handler?.rejected) {
      try {
        await handler.rejected(currentError);
      } catch (err) {
        currentError = err;
      }
    }
  }
  return Promise.reject(currentError);
}

function buildAxiosError(status: number, data: unknown, url = '/api/v1/clients/me') {
  return new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_REQUEST,
    { url, headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
    {},
    {
      status,
      statusText: 'Forbidden',
      headers: {},
      config: { url, headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
      data,
    } as AxiosResponse,
  );
}

describe('apiClient · interceptor de respuestas de sanción (403 ACCOUNT_BANNED / ACCOUNT_RESTRICTED)', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setAuthToken(null);
    resetSanctionHandling();

    // Mock de window.location.assign
    Object.defineProperty(window, 'location', {
      writable: true,
      value: {
        ...originalLocation,
        assign: vi.fn(),
      },
    });
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setAuthToken(null);
    resetSanctionHandling();
    Object.defineProperty(window, 'location', {
      writable: true,
      value: originalLocation,
    });
  });

  it('ignora respuestas 403 con códigos distintos a ACCOUNT_BANNED y ACCOUNT_RESTRICTED', async () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    const err = buildAxiosError(403, { code: 'OTHER_FORBIDDEN', message: 'No tenés permiso' });

    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    expect(sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY)).toBeNull();
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it('ignora respuestas 403 provenientes de URLs de login (/api/v1/login)', async () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    const err = buildAxiosError(
      403,
      { code: 'ACCOUNT_BANNED', message: 'Suspendido' },
      '/api/v1/login',
    );

    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    expect(sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY)).toBeNull();
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it('ignora respuestas 403 provenientes de login federado (/api/v1/login/google)', async () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    const err = buildAxiosError(
      403,
      { code: 'ACCOUNT_RESTRICTED', message: 'Restringido' },
      '/api/v1/login/google',
    );

    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    expect(sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY)).toBeNull();
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it('con ACCOUNT_BANNED emite el evento global y guarda el aviso flash en sessionStorage', async () => {
    const listenerMock = vi.fn();
    const unregister = registerSanctionListener(listenerMock);

    const err = buildAxiosError(
      403,
      { code: 'ACCOUNT_BANNED', message: 'Tu cuenta fue suspendida de forma permanente' },
      '/api/v1/clients/me',
    );

    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    const storedNotice = JSON.parse(
      sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY) ?? '{}',
    ) as AuthSanctionErrorPayload;

    expect(storedNotice.code).toBe('ACCOUNT_BANNED');
    expect(storedNotice.message).toBe('Tu cuenta fue suspendida de forma permanente');
    expect(listenerMock).toHaveBeenCalledTimes(1);
    expect(listenerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'ACCOUNT_BANNED',
        message: 'Tu cuenta fue suspendida de forma permanente',
      }),
    );

    unregister();
  });

  it('con ACCOUNT_RESTRICTED emite el evento y persiste endsAt en sessionStorage', async () => {
    const listenerMock = vi.fn();
    const unregister = registerSanctionListener(listenerMock);

    const err = buildAxiosError(
      403,
      {
        code: 'ACCOUNT_RESTRICTED',
        message: 'Cuenta restringida',
        endsAt: '2026-12-17T20:15:00Z',
      },
      '/api/v1/requests',
    );

    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    const storedNotice = JSON.parse(
      sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY) ?? '{}',
    ) as AuthSanctionErrorPayload;

    expect(storedNotice.code).toBe('ACCOUNT_RESTRICTED');
    expect(storedNotice.endsAt).toBe('2026-12-17T20:15:00Z');
    expect(listenerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'ACCOUNT_RESTRICTED',
        endsAt: '2026-12-17T20:15:00Z',
      }),
    );

    unregister();
  });

  it('es idempotente ante ráfagas concurrentes: solo el primer 403 emite el evento y escribe el aviso', async () => {
    const listenerMock = vi.fn();
    const unregister = registerSanctionListener(listenerMock);

    const err1 = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Ban 1' }, '/api/v1/a');
    const err2 = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Ban 2' }, '/api/v1/b');
    const err3 = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Ban 3' }, '/api/v1/c');

    const results = await Promise.allSettled([
      runResponseErrorInterceptors(err1),
      runResponseErrorInterceptors(err2),
      runResponseErrorInterceptors(err3),
    ]);

    expect(results.every((r) => r.status === 'rejected')).toBe(true);
    expect(listenerMock).toHaveBeenCalledTimes(1);
    expect(listenerMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Ban 1' }),
    );

    unregister();
  });

  it('tras invocar resetSanctionHandling(), una nueva sanción vuelve a procesar y emitir el evento', async () => {
    const listenerMock = vi.fn();
    const unregister = registerSanctionListener(listenerMock);

    const err1 = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Ban 1' });
    await expect(runResponseErrorInterceptors(err1)).rejects.toThrow();
    expect(listenerMock).toHaveBeenCalledTimes(1);

    // Segundo intento antes de resetear: bloqueado por idempotencia
    const err2 = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Ban 2' });
    await expect(runResponseErrorInterceptors(err2)).rejects.toThrow();
    expect(listenerMock).toHaveBeenCalledTimes(1);

    // Reinicio de semáforo
    resetSanctionHandling();

    const err3 = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Ban 3' });
    await expect(runResponseErrorInterceptors(err3)).rejects.toThrow();
    expect(listenerMock).toHaveBeenCalledTimes(2);
    expect(listenerMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'Ban 3' }),
    );

    unregister();
  });

  it('respaldo determinista: si NO hay listener registrado, limpia la sesión y redirige a /login', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession));
    setAuthToken('legacy-token');

    expect(getSanctionListenerCount()).toBe(0);

    const err = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Suspendido' });
    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(getAuthToken()).toBeNull();
    expect(window.location.assign).toHaveBeenCalledWith('/login');
  });

  it('si HAY listener registrado, NO ejecuta el respaldo determinista (no redirige con assign)', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession));
    setAuthToken('legacy-token');

    const unregister = registerSanctionListener(vi.fn());
    expect(getSanctionListenerCount()).toBe(1);

    const err = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Suspendido' });
    await expect(runResponseErrorInterceptors(err)).rejects.toThrow();

    // Conserva la sesión porque el contexto de React se encargará vía evento
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
    expect(window.location.assign).not.toHaveBeenCalled();

    unregister();
  });

  it('la promesa rechazada siempre preserva el error original recibido', async () => {
    const err = buildAxiosError(403, { code: 'ACCOUNT_BANNED', message: 'Error original' });

    try {
      await runResponseErrorInterceptors(err);
      expect.unreachable('Debería haber rechazado');
    } catch (rejectedError) {
      expect(rejectedError).toBe(err);
    }
  });
});
