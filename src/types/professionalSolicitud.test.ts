import { describe, expect, it } from 'vitest';
import type { ApiErrorResponse } from './clientProfile';
import {
  PROFESSIONAL_SOLICITUD_ERROR_MESSAGES,
  ProfessionalSolicitudApiError,
} from './professionalSolicitud';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalServiceRequestPage,
  ProfessionalServiceRequestPhoto,
  ProfessionalServiceRequestSummary,
  ProfessionalSolicitudUiError,
} from './professionalSolicitud';

const apiError: ApiErrorResponse = {
  timestamp: '2026-10-24T12:00:00Z',
  status: 409,
  error: 'Conflict',
  message: 'Configurá tu zona y radio de cobertura para ver solicitudes.',
  path: '/api/v1/professionals/me/service-requests',
};

const summary: ProfessionalServiceRequestSummary = {
  id: 1,
  title: 'Pérdida de agua en la cocina',
  description: 'Descripción completa de la solicitud',
  tradeCode: 'PLOMERIA',
  tradeName: 'Plomería',
  serviceLocation: 'Caballito',
  distanceKm: 2.4,
  status: 'OPEN',
  createdAt: '2026-10-24T12:00:00Z',
};

const photo: ProfessionalServiceRequestPhoto = {
  id: '11111111-1111-4111-8111-aaaaaaaaaaaa',
  imageUrl: 'https://cdn.altoque.com/solicitudes/foto-1.jpg',
  displayOrder: 0,
};

describe('ProfessionalSolicitudApiError', () => {
  it('construye un error de API con código, estado y cuerpo del backend', () => {
    const error = new ProfessionalSolicitudApiError(
      'Configurá tu zona y radio de cobertura para ver solicitudes.',
      'COVERAGE_NOT_CONFIGURED',
      409,
      false,
      apiError,
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ProfessionalSolicitudApiError);
    expect(error.name).toBe('ProfessionalSolicitudApiError');
    expect(error.message).toBe(
      'Configurá tu zona y radio de cobertura para ver solicitudes.',
    );
    expect(error.code).toBe('COVERAGE_NOT_CONFIGURED');
    expect(error.statusCode).toBe(409);
    expect(error.isNetworkError).toBe(false);
    expect(error.apiError).toEqual(apiError);
  });

  it('marca los errores de red sin statusCode y con isNetworkError', () => {
    const error = new ProfessionalSolicitudApiError(
      'No se pudo conectar con el servidor.',
      'NETWORK_ERROR',
      undefined,
      true,
    );

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.statusCode).toBeUndefined();
    expect(error.isNetworkError).toBe(true);
    expect(error.apiError).toBeUndefined();
  });

  it('expone los mensajes de respaldo de todos los códigos', () => {
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.VALIDATION_ERROR).toBe(
      'Error en la solicitud. Revisá los parámetros e intentá nuevamente.',
    );
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNAUTHORIZED).toBe(
      'Tu sesión ha expirado. Iniciá sesión nuevamente.',
    );
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.FORBIDDEN).toBe(
      'No tenés permiso para ver estas solicitudes.',
    );
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.NOT_FOUND).toBe(
      'La solicitud solicitada no está disponible.',
    );
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.NETWORK_ERROR).toBe(
      'No se pudo conectar con el servidor.',
    );
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.SERVER_ERROR).toBe(
      'Ocurrió un error en el servidor.',
    );
    expect(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN).toBe(
      'Ocurrió un error inesperado.',
    );
  });
});

describe('tipos de solicitudes del profesional', () => {
  it('compone el listado con una página tipada', () => {
    const page: ProfessionalServiceRequestPage = {
      content: [summary],
      page: 0,
      size: 20,
      totalElements: 25,
      totalPages: 2,
      hasNext: true,
    };

    expect(page.content).toHaveLength(1);
    expect(page.content[0].status).toBe('OPEN');
    expect(page.totalPages).toBe(2);
    expect(page.hasNext).toBe(true);
  });

  it('compone el detalle con clientId, disponibilidad y fotos', () => {
    const detail: ProfessionalServiceRequestDetail = {
      ...summary,
      clientId: 101,
      availability: 'Lunes a viernes, tarde',
      photos: [photo],
    };

    expect(detail.clientId).toBe(101);
    expect(detail.availability).toBe('Lunes a viernes, tarde');
    expect(detail.photos[0].displayOrder).toBe(0);
    expect(detail.status).toBe('OPEN');
  });

  it('acepta una página fuera de rango con contenido vacío y total mayor a cero', () => {
    const page: ProfessionalServiceRequestPage = {
      content: [],
      page: 1,
      size: 20,
      totalElements: 25,
      totalPages: 2,
      hasNext: false,
    };

    expect(page.content).toEqual([]);
    expect(page.totalElements).toBe(25);
    expect(page.hasNext).toBe(false);
  });

  it('compone el error de UI sin exponer la clase Error', () => {
    const uiError: ProfessionalSolicitudUiError = {
      code: 'FORBIDDEN',
      message: 'No tenés permiso para ver estas solicitudes.',
      statusCode: 403,
    };

    expect(uiError.code).toBe('FORBIDDEN');
    expect(uiError.statusCode).toBe(403);
    expect('stack' in uiError).toBe(false);
  });
});
