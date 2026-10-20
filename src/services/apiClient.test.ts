import { describe, it, expect } from 'vitest';
import apiClient from './apiClient';

describe('apiClient', () => {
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
});
