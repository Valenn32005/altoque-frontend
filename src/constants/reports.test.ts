import { describe, expect, it } from 'vitest';
import {
  ADMIN_USER_ROLE_LABELS,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  formatReportDate,
  getAdminErrorMessage,
  getReportedPublicProfileLinks,
} from './reports';
import { AdminApiError } from '../services/adminService';

describe('reports constants & formatters', () => {
  it('contiene etiquetas correctas en español para todos los motivos', () => {
    expect(REPORT_REASON_LABELS.COMPORTAMIENTO_INADECUADO).toBe('Comportamiento inadecuado');
    expect(REPORT_REASON_LABELS.INCUMPLIMIENTO).toBe('Incumplimiento');
    expect(REPORT_REASON_LABELS.FRAUDE).toBe('Fraude');
    expect(REPORT_REASON_LABELS.OTRO).toBe('Otro');
  });

  it('contiene etiquetas correctas en español para todos los estados', () => {
    expect(REPORT_STATUS_LABELS.PENDIENTE).toBe('Pendiente');
    expect(REPORT_STATUS_LABELS.REVISADO).toBe('Revisado');
    expect(REPORT_STATUS_LABELS.DESESTIMADO).toBe('Desestimado');
  });

  it('contiene etiquetas para roles en administración', () => {
    expect(ADMIN_USER_ROLE_LABELS.CLIENT).toBe('Cliente');
    expect(ADMIN_USER_ROLE_LABELS.PROFESSIONAL).toBe('Profesional');
    expect(ADMIN_USER_ROLE_LABELS.ADMIN).toBe('Administrador');
  });

  it('formatea fechas válidas según es-AR y retorna la entrada si no es válida', () => {
    const valid = '2026-11-03T15:30:00Z';
    const formatted = formatReportDate(valid);
    expect(formatted).toBeTruthy();
    expect(formatted).toMatch(/03/);
    expect(formatted).toMatch(/11/);
    expect(formatted).toMatch(/2026/);

    const invalid = 'fecha-invalida';
    expect(formatReportDate(invalid)).toBe(invalid);
  });

  it('getAdminErrorMessage clasifica errores 401, 403 y otros correctamente', () => {
    const err401 = new AdminApiError('Unauthorized', 'UNAUTHORIZED', 401);
    expect(getAdminErrorMessage(err401)).toEqual({
      message: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
      isUnauthorized: true,
      isForbidden: false,
    });

    const err403 = new AdminApiError('Forbidden', 'FORBIDDEN', 403);
    expect(getAdminErrorMessage(err403)).toEqual({
      message: 'No tenés permisos de administrador.',
      isUnauthorized: false,
      isForbidden: true,
    });

    const errCustom = new AdminApiError('Error de prueba', 'UNKNOWN');
    expect(getAdminErrorMessage(errCustom)).toEqual({
      message: 'Error de prueba',
      isUnauthorized: false,
      isForbidden: false,
    });

    const unknownErr = { foo: 'bar' };
    expect(getAdminErrorMessage(unknownErr)).toEqual({
      message: 'Ocurrió un error inesperado al procesar la solicitud.',
      isUnauthorized: false,
      isForbidden: false,
    });
  });

  describe('getReportedPublicProfileLinks', () => {
    it('genera enlace a profesional solo cuando existe professionalPublicId (UUID)', () => {
      const user = {
        id: 10,
        role: 'PROFESSIONAL' as const,
        professionalPublicId: 'uuid-prof-123',
      };
      expect(getReportedPublicProfileLinks(user)).toEqual([
        {
          label: 'Ver ficha profesional',
          path: '/profesionales/uuid-prof-123',
        },
      ]);
    });

    it('nunca arma enlace a /profesionales/ con id numérico si falta professionalPublicId', () => {
      const user = {
        id: 10,
        role: 'PROFESSIONAL' as const,
      };
      expect(getReportedPublicProfileLinks(user)).toEqual([]);
    });

    it('genera enlace a cliente solo si role es CLIENT', () => {
      const user = {
        id: 42,
        role: 'CLIENT' as const,
      };
      expect(getReportedPublicProfileLinks(user)).toEqual([
        {
          label: 'Ver ficha de cliente',
          path: '/clientes/42',
        },
      ]);
    });

    it('genera ambos enlaces con el profesional primero para cuentas con doble rol', () => {
      const user = {
        id: 55,
        role: 'CLIENT' as const,
        professionalPublicId: 'uuid-55',
      };
      expect(getReportedPublicProfileLinks(user)).toEqual([
        {
          label: 'Ver ficha profesional',
          path: '/profesionales/uuid-55',
        },
        {
          label: 'Ver ficha de cliente',
          path: '/clientes/55',
        },
      ]);
    });

    it('no genera enlaces para ADMIN o usuarios sin datos suficientes', () => {
      expect(getReportedPublicProfileLinks(null)).toEqual([]);
      expect(getReportedPublicProfileLinks(undefined)).toEqual([]);
      expect(getReportedPublicProfileLinks({ id: 1, role: 'ADMIN' })).toEqual([]);
    });
  });
});
