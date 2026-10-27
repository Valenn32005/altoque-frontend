import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AxiosHeaders } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import apiClient, {
  DEFAULT_API_TIMEOUT_MS,
  SESSION_STORAGE_KEY,
  setAuthToken,
  getAuthToken,
} from './apiClient';
import type { UserSession } from '../types/auth';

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
