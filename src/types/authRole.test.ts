import { describe, expect, it } from 'vitest';
import type { LoginResponse, UserRole, UserSession } from './auth';

describe('tipos de rol de usuario en autenticación', () => {
  it('admite UserRole con valores CLIENT y PROFESSIONAL', () => {
    const clientRole: UserRole = 'CLIENT';
    const professionalRole: UserRole = 'PROFESSIONAL';

    expect(clientRole).toBe('CLIENT');
    expect(professionalRole).toBe('PROFESSIONAL');
  });

  it('valida UserSession con rol CLIENT', () => {
    const session: UserSession = {
      id: 10,
      fullName: 'Cliente de Prueba',
      email: 'cliente@ejemplo.com',
      role: 'CLIENT',
      profilePhotoUrl: 'https://ejemplo.com/avatar.jpg',
      token: 'jwt-token-client',
      authenticatedAt: 1710000000000,
    };

    expect(session.id).toBe(10);
    expect(session.fullName).toBe('Cliente de Prueba');
    expect(session.email).toBe('cliente@ejemplo.com');
    expect(session.role).toBe('CLIENT');
    expect(session.profilePhotoUrl).toBe('https://ejemplo.com/avatar.jpg');
    expect(session.token).toBe('jwt-token-client');
    expect(session.authenticatedAt).toBe(1710000000000);
  });

  it('valida UserSession con rol PROFESSIONAL', () => {
    const session: UserSession = {
      id: 20,
      fullName: 'Profesional de Prueba',
      email: 'profesional@ejemplo.com',
      role: 'PROFESSIONAL',
      profilePhotoUrl: null,
      token: 'jwt-token-professional',
      authenticatedAt: 1710000000000,
    };

    expect(session.role).toBe('PROFESSIONAL');
    expect(session.profilePhotoUrl).toBeNull();
  });

  it('valida UserSession legada sin rol (role opcional)', () => {
    const session: UserSession = {
      id: 30,
      fullName: 'Usuario Sin Rol',
      email: 'sinrol@ejemplo.com',
      profilePhotoUrl: null,
      token: 'jwt-token-legacy',
      authenticatedAt: 1710000000000,
    };

    expect(session.role).toBeUndefined();
    expect('role' in session).toBe(false);
  });

  it('valida LoginResponse con rol explícito y sin rol', () => {
    const loginWithRole: LoginResponse = {
      id: 1,
      fullName: 'Ana Gómez',
      email: 'ana@ejemplo.com',
      role: 'CLIENT',
      profilePhotoUrl: null,
      token: 'jwt-token',
    };

    const loginWithoutRole: LoginResponse = {
      id: 2,
      fullName: 'Carlos López',
      email: 'carlos@ejemplo.com',
      token: 'jwt-token',
    };

    expect(loginWithRole.role).toBe('CLIENT');
    expect(loginWithoutRole.role).toBeUndefined();
  });
});
