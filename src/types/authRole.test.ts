import { describe, expect, it } from 'vitest';
import {
  AuthServiceError,
  type AuthFeedbackType,
  type AuthSanctionErrorPayload,
  type LoginResponse,
  type PendingRoleSelection,
  type SanctionErrorCode,
  type SwitchRoleRequest,
  type SwitchRoleResponse,
  type UserRole,
  type UserSession,
} from './auth';

describe('tipos de rol de usuario en autenticación', () => {
  it('admite UserRole con valores CLIENT, PROFESSIONAL y ADMIN', () => {
    const clientRole: UserRole = 'CLIENT';
    const professionalRole: UserRole = 'PROFESSIONAL';
    const adminRole: UserRole = 'ADMIN';

    expect(clientRole).toBe('CLIENT');
    expect(professionalRole).toBe('PROFESSIONAL');
    expect(adminRole).toBe('ADMIN');
  });

  it('valida tipos de error de cuenta sancionada (AuthSanctionErrorPayload)', () => {
    const bannedCode: SanctionErrorCode = 'ACCOUNT_BANNED';
    const restrictedCode: SanctionErrorCode = 'ACCOUNT_RESTRICTED';

    const bannedPayload: AuthSanctionErrorPayload = {
      code: bannedCode,
      message: 'Tu cuenta ha sido suspendida permanentemente por un administrador.',
    };

    const restrictedPayload: AuthSanctionErrorPayload = {
      code: restrictedCode,
      message: 'Tu cuenta se encuentra temporalmente restringida.',
      endsAt: '2026-12-17T23:15:00Z',
    };

    expect(bannedPayload.code).toBe('ACCOUNT_BANNED');
    expect(bannedPayload.endsAt).toBeUndefined();
    expect(restrictedPayload.code).toBe('ACCOUNT_RESTRICTED');
    expect(restrictedPayload.endsAt).toBe('2026-12-17T23:15:00Z');
  });

  it('valida valores de feedback de sanción en AuthFeedbackType y AuthServiceError', () => {
    const bannedFeedback: AuthFeedbackType = 'account_banned';
    const restrictedFeedback: AuthFeedbackType = 'account_restricted';

    const bannedError = new AuthServiceError(
      'Tu cuenta fue suspendida de forma permanente por un administrador.',
      403,
      bannedFeedback,
    );

    const restrictedError = new AuthServiceError(
      'Tu cuenta está restringida hasta el 17 de diciembre de 2026.',
      403,
      restrictedFeedback,
      [],
      '2026-12-17T23:15:00Z',
    );

    expect(bannedError.feedbackType).toBe('account_banned');
    expect(bannedError.status).toBe(403);
    expect(bannedError.endsAt).toBeUndefined();

    expect(restrictedError.feedbackType).toBe('account_restricted');
    expect(restrictedError.status).toBe(403);
    expect(restrictedError.endsAt).toBe('2026-12-17T23:15:00Z');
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

  it('valida UserSession y LoginResponse con colección roles opcional', () => {
    const dualSession: UserSession = {
      id: 40,
      fullName: 'Usuario Dual',
      email: 'dual@ejemplo.com',
      role: 'CLIENT',
      roles: ['CLIENT', 'PROFESSIONAL'],
      profilePhotoUrl: null,
      token: 'jwt-dual',
      authenticatedAt: 1710000000000,
    };

    const singleSession: UserSession = {
      id: 41,
      fullName: 'Usuario Solo Cliente',
      email: 'single@ejemplo.com',
      role: 'CLIENT',
      profilePhotoUrl: null,
      token: 'jwt-single',
      authenticatedAt: 1710000000000,
    };

    const dualLoginResponse: LoginResponse = {
      id: 50,
      fullName: 'Login Dual',
      email: 'logindual@ejemplo.com',
      role: 'CLIENT',
      roles: ['CLIENT', 'PROFESSIONAL'],
      token: 'jwt-login-dual',
    };

    expect(dualSession.roles).toEqual(['CLIENT', 'PROFESSIONAL']);
    expect(singleSession.roles).toBeUndefined();
    expect(dualLoginResponse.roles).toEqual(['CLIENT', 'PROFESSIONAL']);
  });

  it('valida los DTOs de conmutación de rol y selección pendiente', () => {
    const switchReq: SwitchRoleRequest = { role: 'PROFESSIONAL' };
    const switchRes: SwitchRoleResponse = {
      token: 'jwt-switched',
      role: 'PROFESSIONAL',
      roles: ['CLIENT', 'PROFESSIONAL'],
      message: 'Rol cambiado exitosamente',
    };

    const pendingSelection: PendingRoleSelection = {
      loginResponse: {
        id: 60,
        fullName: 'Pending User',
        email: 'pending@ejemplo.com',
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
        token: 'jwt-pending',
      },
      availableRoles: ['CLIENT', 'PROFESSIONAL'],
    };

    expect(switchReq.role).toBe('PROFESSIONAL');
    expect(switchRes.role).toBe('PROFESSIONAL');
    expect(switchRes.roles).toEqual(['CLIENT', 'PROFESSIONAL']);
    expect(pendingSelection.availableRoles).toEqual(['CLIENT', 'PROFESSIONAL']);
  });
});
