import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  PROFESSIONAL_REQUESTS_PAGE_SIZE,
  professionalSolicitudRealService,
} from './professionalSolicitudService';
import type { IProfessionalSolicitudService } from './professionalSolicitudService';
import type { ApiErrorResponse } from '../types/clientProfile';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalServiceRequestPage,
  ProfessionalSolicitudErrorCode,
} from '../types/professionalSolicitud';
import { PROFESSIONAL_SOLICITUD_ERROR_MESSAGES, ProfessionalSolicitudApiError } from '../types/professionalSolicitud';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);

const BASE_PATH = '/api/v1/professionals/me/service-requests';

const page: ProfessionalServiceRequestPage = {
  content: [
    {
      id: 1,
      title: 'Pérdida de agua en la cocina',
      description: 'Descripción completa de la solicitud',
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      serviceLocation: 'Caballito',
      distanceKm: 2.4,
      status: 'OPEN',
      createdAt: '2026-10-24T12:00:00Z',
    },
  ],
  page: 0,
  size: 20,
  totalElements: 25,
  totalPages: 2,
  hasNext: true,
};

const detail: ProfessionalServiceRequestDetail = {
  ...page.content[0],
  clientId: 101,
  availability: 'Lunes a viernes, tarde',
  photos: [
    {
      id: '11111111-1111-4111-8111-aaaaaaaaaaaa',
      imageUrl: 'https://cdn.altoque.com/solicitudes/foto-1.jpg',
      displayOrder: 0,
    },
  ],
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: {
    status: number;
    data: unknown;
  };
  request?: unknown;
}

function createAxiosError(status?: number, data?: unknown): MockAxiosError {
  const error = new Error('Axios error') as MockAxiosError;
  error.isAxiosError = true;

  if (status !== undefined) {
    error.response = { status, data };
  } else {
    error.request = {};
  }

  return error;
}

async function getRejectedError(
  promise: Promise<unknown>,
): Promise<ProfessionalSolicitudApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(ProfessionalSolicitudApiError);
    return error as ProfessionalSolicitudApiError;
  }

  throw new Error('La operación debía rechazar.');
}

const apiError: ApiErrorResponse = {
  timestamp: '2026-10-24T12:00:00Z',
  status: 409,
  error: 'Conflict',
  message: 'Configurá tu zona y radio de cobertura para ver solicitudes.',
  path: BASE_PATH,
};

describe('professionalSolicitudRealService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('lista la página con el tamaño de página del contrato', async () => {
    mockedGet.mockResolvedValueOnce({ data: page });

    await expect(
      professionalSolicitudRealService.list(1, PROFESSIONAL_REQUESTS_PAGE_SIZE),
    ).resolves.toEqual(page);

    expect(PROFESSIONAL_REQUESTS_PAGE_SIZE).toBe(20);
    expect(mockedGet).toHaveBeenCalledWith(BASE_PATH, {
      params: { page: 1, size: 20 },
      paramsSerializer: { indexes: null },
    });
  });

  it('envía filtros de oficios, distancia y calificación al backend', async () => {
    mockedGet.mockResolvedValueOnce({ data: page });
    await professionalSolicitudRealService.list(0, 20, {
      tradeCodes: ['PLOMERIA', 'PINTURA'],
      maxDistanceKm: 15,
      minClientRating: 4,
    });
    expect(mockedGet).toHaveBeenCalledWith(BASE_PATH, {
      params: { page: 0, size: 20, tradeCodes: ['PLOMERIA', 'PINTURA'], maxDistanceKm: 15, minClientRating: 4 },
      paramsSerializer: { indexes: null },
    });
  });

  it('no envía filtro de oficios cuando la lista está vacía', async () => {
    mockedGet.mockResolvedValueOnce({ data: page });

    await professionalSolicitudRealService.list(0, 20, {
      tradeCodes: [],
      maxDistanceKm: 15,
      minClientRating: 4,
    });

    expect(mockedGet).toHaveBeenCalledWith(BASE_PATH, {
      params: { page: 0, size: 20, tradeCodes: '', maxDistanceKm: 15, minClientRating: 4 },
      paramsSerializer: { indexes: null },
    });
  });

  it('obtiene el detalle por id desde el endpoint autenticado', async () => {
    mockedGet.mockResolvedValueOnce({ data: detail });

    await expect(professionalSolicitudRealService.getById(42)).resolves.toEqual(
      detail,
    );

    expect(mockedGet).toHaveBeenCalledWith(`${BASE_PATH}/42`);
  });

  it('finaliza el trabajo enviando el código de confirmación', async () => {
    const completion = { serviceRequestId: 42, status: 'COMPLETED' };
    mockedPost.mockResolvedValueOnce({ data: completion });

    await expect(
      professionalSolicitudRealService.complete(42, ' 482913 '),
    ).resolves.toEqual(completion);

    expect(mockedPost).toHaveBeenCalledWith(`${BASE_PATH}/42/complete`, {
      confirmationCode: '482913',
    });
  });

  it.each(['', '12345', '1234567', 'abc123'])(
    'rechaza el código %s sin llamar a apiClient',
    async (code) => {
      const error = await getRejectedError(
        professionalSolicitudRealService.complete(42, code),
      );

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.statusCode).toBe(400);
      expect(mockedPost).not.toHaveBeenCalled();
    },
  );

  it.each([0, -1, 1.5, Number.NaN])(
    'rechaza el id %s al finalizar sin llamar a apiClient',
    async (id) => {
      const error = await getRejectedError(
        professionalSolicitudRealService.complete(id, '482913'),
      );

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(mockedPost).not.toHaveBeenCalled();
    },
  );

  it.each([
    [400, 'INVALID_CONFIRMATION_CODE'],
    [409, 'SERVICE_NOT_COMPLETABLE'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
  ])(
    'mapea el HTTP %s de finalización al código %s',
    async (status, code) => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(status, { message: `Mensaje ${status}` }),
      );

      const error = await getRejectedError(
        professionalSolicitudRealService.complete(42, '482913'),
      );

      expect(error.code).toBe(code);
      expect(error.statusCode).toBe(status);
      expect(error.message).toBe(`Mensaje ${status}`);
    },
  );

  it('usa el mensaje de respaldo cuando el backend no explica el error de finalización', async () => {
    mockedPost.mockRejectedValueOnce(createAxiosError(400, { error: 'Bad Request' }));

    const error = await getRejectedError(
      professionalSolicitudRealService.complete(42, '482913'),
    );

    expect(error.code).toBe('INVALID_CONFIRMATION_CODE');
    expect(error.message).toBe(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.INVALID_CONFIRMATION_CODE,
    );
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'rechaza el id %s sin llamar a apiClient',
    async (id) => {
      const error = await getRejectedError(
        professionalSolicitudRealService.getById(id),
      );

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(mockedGet).not.toHaveBeenCalled();
    },
  );

  it.each<[number, ProfessionalSolicitudErrorCode]>([
    [400, 'VALIDATION_ERROR'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'COVERAGE_NOT_CONFIGURED'],
    [500, 'SERVER_ERROR'],
    [503, 'SERVER_ERROR'],
  ])(
    'mapea el HTTP %s al código %s priorizando el mensaje del backend',
    async (status, code) => {
      mockedGet.mockRejectedValueOnce(
        createAxiosError(status, { message: `Mensaje ${status}` }),
      );

      const error = await getRejectedError(
        professionalSolicitudRealService.list(0, 20),
      );

      expect(error.code).toBe(code);
      expect(error.statusCode).toBe(status);
      expect(error.isNetworkError).toBe(false);
      expect(error.message).toBe(`Mensaje ${status}`);
    },
  );

  it('usa el mensaje de respaldo cuando el backend no envía message', async () => {
    mockedGet.mockRejectedValueOnce(createAxiosError(403, { error: 'Forbidden' }));

    const error = await getRejectedError(
      professionalSolicitudRealService.getById(1),
    );

    expect(error.code).toBe('FORBIDDEN');
    expect(error.message).toBe(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.FORBIDDEN);
  });

  it('ignora un message vacío o no string y usa el respaldo', async () => {
    mockedGet.mockRejectedValueOnce(createAxiosError(500, { message: '   ' }));

    const emptyMessageError = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );
    expect(emptyMessageError.message).toBe(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.SERVER_ERROR,
    );

    mockedGet.mockRejectedValueOnce(createAxiosError(400, { message: 123 }));

    const nonStringError = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );
    expect(nonStringError.message).toBe(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.VALIDATION_ERROR,
    );
  });

  it('mapea un error sin respuesta a NETWORK_ERROR', async () => {
    mockedGet.mockRejectedValueOnce(createAxiosError());

    const error = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.statusCode).toBeUndefined();
    expect(error.isNetworkError).toBe(true);
    expect(error.message).toBe(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.NETWORK_ERROR,
    );
  });

  it('mapea un error desconocido a UNKNOWN', async () => {
    mockedGet.mockRejectedValueOnce(new Error('Se rompió algo'));

    const knownError = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );
    expect(knownError.code).toBe('UNKNOWN');
    expect(knownError.message).toBe('Se rompió algo');

    mockedGet.mockRejectedValueOnce('texto inesperado');

    const unknownError = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );
    expect(unknownError.code).toBe('UNKNOWN');
    expect(unknownError.message).toBe(
      PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
    );
  });

  it('adjunta apiError cuando el cuerpo tiene la forma esperada', async () => {
    mockedGet.mockRejectedValueOnce(createAxiosError(409, apiError));

    const error = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );

    expect(error.apiError).toEqual(apiError);
    expect(error.message).toBe(apiError.message);
  });

  it('no adjunta apiError cuando el cuerpo no tiene la forma esperada', async () => {
    mockedGet.mockRejectedValueOnce(
      createAxiosError(409, { message: 'Cobertura', status: '409' }),
    );

    const error = await getRejectedError(
      professionalSolicitudRealService.list(0, 20),
    );

    expect(error.apiError).toBeUndefined();
  });
});

describe('selección del servicio profesional', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function loadServiceModule() {
    return import('./professionalSolicitudService');
  }

  it("usa el mock cuando VITE_ENABLE_MOCK_API es 'true'", async () => {
    vi.resetModules();
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');

    const serviceModule = await loadServiceModule();
    const mockModule = await import('./professionalSolicitudService.mock');

    expect(serviceModule.professionalSolicitudService).toBe(
      mockModule.professionalSolicitudMockService,
    );
  });

  it.each(['false', undefined, 'TRUE'])(
    'usa el servicio real cuando VITE_ENABLE_MOCK_API es %s',
    async (value) => {
      vi.resetModules();
      vi.stubEnv('VITE_ENABLE_MOCK_API', value);

      const serviceModule = await loadServiceModule();

      expect(serviceModule.professionalSolicitudService).toBe(
        serviceModule.professionalSolicitudRealService,
      );
    },
  );

  it('expone la interfaz esperada en ambas implementaciones', async () => {
    vi.resetModules();

    const serviceModule = await loadServiceModule();
    const mockModule = await import('./professionalSolicitudService.mock');

    const services: readonly IProfessionalSolicitudService[] = [
      serviceModule.professionalSolicitudRealService,
      mockModule.professionalSolicitudMockService,
    ];

    for (const service of services) {
      expect(typeof service.list).toBe('function');
      expect(typeof service.getById).toBe('function');
      expect(typeof service.complete).toBe('function');
    }
  });
});
