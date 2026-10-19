import { describe, it, expect, beforeEach } from 'vitest';
import apiClient, { setAuthToken, getAuthToken } from './apiClient';

describe('apiClient', () => {
  beforeEach(() => {
    setAuthToken(null);
  });

  it('debe tener baseURL configurada desde VITE_API_BASE_URL', () => {
    expect(apiClient.defaults.baseURL).toBe(import.meta.env.VITE_API_BASE_URL);
  });

  it('debe tener timeout configurado', () => {
    expect(apiClient.defaults.timeout).toBe(10000);
  });

  it('debe tener Content-Type application/json por defecto', () => {
    expect(apiClient.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('la baseURL no debe estar vacía', () => {
    expect(apiClient.defaults.baseURL).toBeTruthy();
    expect(typeof apiClient.defaults.baseURL).toBe('string');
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
