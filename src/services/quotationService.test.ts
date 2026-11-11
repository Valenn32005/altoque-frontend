import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  CLIENT_QUOTATION_BASE_PATH,
  CLIENT_RECENT_QUOTATIONS_PATH,
  PROFESSIONAL_QUOTATIONS_BASE_PATH,
  QUOTATION_BASE_PATH,
  quotationRealService,
} from './quotationService';
import type { ApiErrorResponse } from '../types/clientProfile';
import type { QuotationResponse, QuotationSummary } from '../types/quotation';
import {
  QUOTATION_ERROR_MESSAGES,
  QuotationApiError,
} from '../types/quotation';

vi.mock('./apiClient', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockedPost = vi.mocked(apiClient.post);
const mockedGet = vi.mocked(apiClient.get);

const response: QuotationResponse = {
  id: 42,
  serviceRequestId: 2003,
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

const payload = {
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
};

const summary: QuotationSummary = {
  id: 42,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: { status: number; data: unknown };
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

function buildApiError(status: number, message: string): ApiErrorResponse {
  return {
    timestamp: '2026-10-26T18:00:00Z',
    status,
    error: 'Error',
    message,
    path: `${QUOTATION_BASE_PATH}/2003/quotations`,
  };
}

async function getRejectedError(
  promise: Promise<unknown>
): Promise<QuotationApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(QuotationApiError);
    return error as QuotationApiError;
  }

  throw new Error('La operación debía rechazar.');
}

describe('quotationRealService (US 4B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('envía la cotización al endpoint del contrato con el cuerpo correcto', async () => {
    mockedPost.mockResolvedValueOnce({ data: response, status: 201 });

    await expect(quotationRealService.submit(2003, payload)).resolves.toEqual(
      response
    );

    expect(mockedPost).toHaveBeenCalledWith(
      `${QUOTATION_BASE_PATH}/2003/quotations`,
      payload
    );
  });

  it.each([
    [400, 'El costo debe ser mayor a cero', 'VALIDATION_ERROR'],
    [401, 'Sesión vencida', 'UNAUTHORIZED'],
    [403, 'Sin permiso', 'FORBIDDEN'],
    [404, 'No disponible', 'NOT_FOUND'],
  ] as const)(
    'mapea el error %s a %s',
    async (status, message, expectedCode) => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(status, buildApiError(status, message))
      );

      const error = await getRejectedError(
        quotationRealService.submit(2003, payload)
      );

      expect(error.code).toBe(expectedCode);
      expect(error.statusCode).toBe(status);
      expect(error.message).toBe(message);
      expect(error.isNetworkError).toBe(false);
      expect(error.apiError?.message).toBe(message);
    }
  );

  it('distingue el 409 de cotización duplicado por el mensaje del backend', async () => {
    mockedPost.mockRejectedValueOnce(
      createAxiosError(
        409,
        buildApiError(409, 'Ya existe una cotización tuya para esta solicitud.')
      )
    );

    const error = await getRejectedError(
      quotationRealService.submit(2003, payload)
    );

    expect(error.code).toBe('DUPLICATE');
    expect(error.message).toBe(
      'Ya existe una cotización tuya para esta solicitud.'
    );
  });

  it('clasifica el 409 restante como solicitud no cotizable', async () => {
    mockedPost.mockRejectedValueOnce(
      createAxiosError(
        409,
        buildApiError(409, 'La solicitud ya no acepta nuevas cotizaciones.')
      )
    );

    const error = await getRejectedError(
      quotationRealService.submit(2003, payload)
    );

    expect(error.code).toBe('NOT_QUOTABLE');
    expect(error.message).toBe(
      'La solicitud ya no acepta nuevas cotizaciones.'
    );
  });

  it('usa el mensaje de respaldo cuando el 409 no trae mensaje', async () => {
    mockedPost.mockRejectedValueOnce(createAxiosError(409, {}));

    const error = await getRejectedError(
      quotationRealService.submit(2003, payload)
    );

    expect(error.code).toBe('NOT_QUOTABLE');
    expect(error.message).toBe(QUOTATION_ERROR_MESSAGES.NOT_QUOTABLE);
  });

  it('mapea el 500 a SERVER_ERROR', async () => {
    mockedPost.mockRejectedValueOnce(createAxiosError(500, {}));

    const error = await getRejectedError(
      quotationRealService.submit(2003, payload)
    );

    expect(error.code).toBe('SERVER_ERROR');
    expect(error.statusCode).toBe(500);
    expect(error.message).toBe(QUOTATION_ERROR_MESSAGES.SERVER_ERROR);
  });

  it('mapea la falla de red a NETWORK_ERROR', async () => {
    mockedPost.mockRejectedValueOnce(createAxiosError());

    const error = await getRejectedError(
      quotationRealService.submit(2003, payload)
    );

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.isNetworkError).toBe(true);
    expect(error.message).toBe(QUOTATION_ERROR_MESSAGES.NETWORK_ERROR);
  });

  it('rechaza un requestId inválido sin llamar al backend', async () => {
    const error = await getRejectedError(
      quotationRealService.submit(0, payload)
    );

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('rechaza un payload inválido sin llamar al backend', async () => {
    const error = await getRejectedError(
      quotationRealService.submit(2003, { amount: 0, estimatedMinutes: 120 })
    );

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('El costo debe ser mayor a cero');
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('rechaza una respuesta con formato inesperado', async () => {
    mockedPost.mockResolvedValueOnce({ data: { id: '42' }, status: 201 });

    const error = await getRejectedError(
      quotationRealService.submit(2003, payload)
    );

    expect(error.code).toBe('UNKNOWN');
  });

  it('lista los cotizaciones del cliente con la distancia congelada (US 19C)', async () => {
    mockedGet.mockResolvedValueOnce({ data: [summary], status: 200 });

    await expect(quotationRealService.listForRequest(2003)).resolves.toEqual([
      summary,
    ]);

    expect(mockedGet).toHaveBeenCalledWith(
      `${CLIENT_QUOTATION_BASE_PATH}/2003/quotations`,
      {
        params: {
          status: undefined,
          sortBy: undefined,
        },
      }
    );
  });

  it('acepta distanceKm nulo al listar cotizaciones', async () => {
    mockedGet.mockResolvedValueOnce({
      data: [{ ...summary, distanceKm: null }],
      status: 200,
    });

    const result = await quotationRealService.listForRequest(2003);

    expect(result[0]?.distanceKm).toBeNull();
  });

  it('rechaza listados con formato inesperado y requestIds inválidos', async () => {
    mockedGet.mockResolvedValueOnce({
      data: [{ ...summary, distanceKm: '2.4' }],
      status: 200,
    });

    const invalidShape = await getRejectedError(
      quotationRealService.listForRequest(2003)
    );
    expect(invalidShape.code).toBe('UNKNOWN');

    const invalidId = await getRejectedError(
      quotationRealService.listForRequest(0)
    );
    expect(invalidId.code).toBe('VALIDATION_ERROR');
    expect(mockedGet).toHaveBeenCalledTimes(1);
  });

  it('mapea el 404 del listado de cotizaciones', async () => {
    mockedGet.mockRejectedValueOnce(
      createAxiosError(404, buildApiError(404, 'Solicitud no disponible'))
    );

    const error = await getRejectedError(
      quotationRealService.listForRequest(2003)
    );

    expect(error.code).toBe('NOT_FOUND');
    expect(error.statusCode).toBe(404);
  });

  describe('US 08: getServiceRequestQuotations', () => {
    it('obtiene la solicitud contextual y lista de cotizaciones unificadas', async () => {
      const payload = {
        serviceRequest: {
          id: 1042,
          title: 'Instalación de split',
          description: '3000 frigorías',
          status: 'OPEN',
          serviceLocation: 'Palermo, CABA',
          createdAt: '2026-11-01T14:30:00Z',
        },
        quotations: [summary],
      };

      mockedGet.mockResolvedValueOnce({ data: payload, status: 200 });

      const result = await quotationRealService.getServiceRequestQuotations(
        1042,
        {
          sortBy: 'PRICE_ASC',
        }
      );

      expect(result.serviceRequest.id).toBe(1042);
      expect(result.quotations).toHaveLength(1);
      expect(mockedGet).toHaveBeenCalledWith(
        `${CLIENT_QUOTATION_BASE_PATH}/1042/quotations`,
        {
          params: {
            status: undefined,
            sortBy: 'PRICE_ASC',
          },
        }
      );
    });
  });

  describe('listMyQuotations (US 23)', () => {
    const pagedResponse = {
      content: [
        {
          id: 101,
          amount: 15000,
          estimatedMinutes: 120,
          status: 'SENT',
          createdAt: '2026-10-31T12:00:00Z',
          serviceRequest: {
            id: 45,
            title: 'Reparación cocina',
            status: 'IN_QUOTATION',
          },
          client: {
            id: 12,
            fullName: 'Juan Pérez',
          },
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    };

    it('obtiene la lista paginada enviando parámetros correctamente', async () => {
      mockedGet.mockResolvedValueOnce({ status: 200, data: pagedResponse });

      const result = await quotationRealService.listMyQuotations({
        status: 'SENT',
        page: 0,
        size: 10,
      });

      expect(mockedGet).toHaveBeenCalledWith(
        PROFESSIONAL_QUOTATIONS_BASE_PATH,
        {
          params: { status: 'SENT', page: 0, size: 10 },
        }
      );
      expect(result.content).toHaveLength(1);
      expect(result.content[0].id).toBe(101);
    });

    it('lanza UNKNOWN cuando la respuesta no cumple el schema', async () => {
      mockedGet.mockResolvedValueOnce({ status: 200, data: { invalid: true } });

      await expect(
        quotationRealService.listMyQuotations()
      ).rejects.toMatchObject({
        name: 'QuotationApiError',
        code: 'UNKNOWN',
      });
    });
  });

  describe('getMyQuotationDetail (US 23)', () => {
    const detailResponse = {
      id: 101,
      amount: 15000,
      estimatedMinutes: 120,
      note: 'Nota de prueba',
      distanceKm: 2.5,
      status: 'SENT',
      createdAt: '2026-10-31T12:00:00Z',
      updatedAt: '2026-10-31T12:00:00Z',
      serviceRequest: {
        id: 45,
        title: 'Reparación cocina',
        description: 'Detalle de la cocina',
        status: 'IN_QUOTATION',
        serviceLocation: 'Palermo, CABA',
        serviceAddressNormalized: null,
        createdAt: '2026-10-31T10:00:00Z',
      },
      client: {
        id: 12,
        fullName: 'Juan Pérez',
        email: 'juan@example.com',
        phone: null,
        profilePhotoUrl: null,
        locationZone: 'Palermo, CABA',
      },
    };

    it('obtiene el detalle de la cotización por id', async () => {
      mockedGet.mockResolvedValueOnce({ status: 200, data: detailResponse });

      const result = await quotationRealService.getMyQuotationDetail(101);

      expect(mockedGet).toHaveBeenCalledWith(
        `${PROFESSIONAL_QUOTATIONS_BASE_PATH}/101`
      );
      expect(result.id).toBe(101);
      expect(result.note).toBe('Nota de prueba');
    });

    it('falla con VALIDATION_ERROR si el id no es entero positivo', async () => {
      await expect(
        quotationRealService.getMyQuotationDetail(0)
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
    });
  });

  describe('cancelMyQuotation', () => {
    const cancelledResponse = {
      id: 101,
      amount: 15000,
      estimatedMinutes: 120,
      note: null,
      distanceKm: 2.5,
      status: 'CANCELLED',
      createdAt: '2026-10-31T12:00:00Z',
      updatedAt: '2026-10-31T12:30:00Z',
      serviceRequest: {
        id: 45,
        title: 'Reparación cocina',
        description: 'Detalle de la cocina',
        status: 'IN_QUOTATION',
        serviceLocation: 'Palermo, CABA',
        serviceAddressNormalized: null,
        createdAt: '2026-10-31T10:00:00Z',
      },
      client: {
        id: 12,
        fullName: 'Juan Pérez',
        email: 'juan@example.com',
        phone: null,
        profilePhotoUrl: null,
        locationZone: null,
      },
    };

    it('cancela la cotización con POST /quotations/:id/cancel y devuelve el detalle', async () => {
      mockedPost.mockResolvedValueOnce({ status: 200, data: cancelledResponse });

      const result = await quotationRealService.cancelMyQuotation(101);

      expect(mockedPost).toHaveBeenCalledWith(`${PROFESSIONAL_QUOTATIONS_BASE_PATH}/101/cancel`);
      expect(result.status).toBe('CANCELLED');
    });

    it('falla con VALIDATION_ERROR si el id no es entero positivo', async () => {
      await expect(quotationRealService.cancelMyQuotation(0)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
    });
  });

  describe('getMyQuotationForRequest (anti-duplicado US-4B)', () => {
    function pagedSentQuotations(
      content: readonly unknown[],
      hasNext: boolean
    ): unknown {
      return {
        content,
        page: 0,
        size: 50,
        totalElements: content.length,
        totalPages: hasNext ? 2 : 1,
        isLast: !hasNext,
        hasNext,
      };
    }

    function sentSummary(
      quotationId: number,
      serviceRequestId: number
    ): unknown {
      return {
        id: quotationId,
        amount: 15000,
        estimatedMinutes: 120,
        status: 'SENT',
        createdAt: '2026-10-31T12:00:00Z',
        serviceRequest: {
          id: serviceRequestId,
          title: `Solicitud ${serviceRequestId}`,
          status: 'OPEN',
        },
        client: {
          id: 12,
          fullName: 'Juan Pérez',
        },
      };
    }

    it('encuentra la cotización SENT propia en la primera página', async () => {
      mockedGet.mockResolvedValueOnce({
        status: 200,
        data: pagedSentQuotations(
          [sentSummary(101, 2025), sentSummary(102, 3007)],
          false
        ),
      });

      const result = await quotationRealService.getMyQuotationForRequest(3007);

      expect(mockedGet).toHaveBeenCalledWith(
        PROFESSIONAL_QUOTATIONS_BASE_PATH,
        {
          params: { status: 'SENT', page: 0, size: 50 },
        }
      );
      expect(result).toEqual({
        id: 102,
        amount: 15000,
        estimatedMinutes: 120,
        status: 'SENT',
        createdAt: '2026-10-31T12:00:00Z',
      });
    });

    it('pagina hasta encontrarla cuando no está en la primera', async () => {
      mockedGet
        .mockResolvedValueOnce({
          status: 200,
          data: pagedSentQuotations([sentSummary(103, 44)], true),
        })
        .mockResolvedValueOnce({
          status: 200,
          data: pagedSentQuotations([sentSummary(104, 77)], false),
        });

      const result = await quotationRealService.getMyQuotationForRequest(77);

      expect(mockedGet).toHaveBeenNthCalledWith(
        2,
        PROFESSIONAL_QUOTATIONS_BASE_PATH,
        { params: { status: 'SENT', page: 1, size: 50 } }
      );
      expect(result?.id).toBe(104);
    });

    it('devuelve null cuando no hay cotización SENT para la solicitud', async () => {
      mockedGet.mockResolvedValueOnce({
        status: 200,
        data: pagedSentQuotations([sentSummary(105, 99)], false),
      });

      await expect(
        quotationRealService.getMyQuotationForRequest(42)
      ).resolves.toBeNull();
    });

    it('mapea errores de red a NETWORK_ERROR', async () => {
      mockedGet.mockRejectedValueOnce(createAxiosError());

      const error = await getRejectedError(
        quotationRealService.getMyQuotationForRequest(7)
      );

      expect(error.code).toBe('NETWORK_ERROR');
    });

    it('falla con VALIDATION_ERROR si el id no es entero positivo', async () => {
      await expect(
        quotationRealService.getMyQuotationForRequest(-1)
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
      expect(mockedGet).not.toHaveBeenCalled();
    });
  });
});

describe('getRecentClientQuotations', () => {
  beforeEach(() => {
    mockedPost.mockReset();
    mockedGet.mockReset();
  });

  it('obtiene las cotizaciones recientes con limit por query param', async () => {
    const mockRaw = [
      {
        id: 10,
        serviceRequestId: 50,
        serviceRequestTitle: 'Reparación de caño',
        serviceRequestTradeName: 'Plomería',
        professionalId: 'prof-uuid-1',
        professionalName: 'Carlos Font',
        professionalImageUrl: '/media/prof1.jpg',
        amount: 18000,
        status: 'SENT',
        createdAt: '2026-11-04T12:00:00Z',
        averageRating: 4.5,
        totalReviews: 8,
        conversationId: null,
      },
    ];
    mockedGet.mockResolvedValueOnce({ data: mockRaw, status: 200 });

    const result = await quotationRealService.getRecentClientQuotations(3);

    expect(mockedGet).toHaveBeenCalledWith(CLIENT_RECENT_QUOTATIONS_PATH, {
      params: { limit: 3 },
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(10);
    expect(result[0].professionalName).toBe('Carlos Font');
    expect(result[0].amount).toBe(18000);
    expect(result[0].status).toBe('SENT');
  });

  it('llama sin params si no se provee limit', async () => {
    mockedGet.mockResolvedValueOnce({ data: [], status: 200 });

    const result = await quotationRealService.getRecentClientQuotations();

    expect(mockedGet).toHaveBeenCalledWith(CLIENT_RECENT_QUOTATIONS_PATH, {
      params: undefined,
    });
    expect(result).toEqual([]);
  });

  it('normaliza defensivamente elementos omitiendo o rellenando datos inválidos', async () => {
    const mockRaw = [
      {
        id: 1,
        serviceRequestId: 10,
        serviceRequestTitle: '',
        professionalId: 'uuid-1',
        professionalName: '',
        amount: 5000,
        status: 'accepted',
        createdAt: '2026-11-04T10:00:00Z',
      },
      {
        id: 'invalido',
        serviceRequestId: 10,
      },
    ];
    mockedGet.mockResolvedValueOnce({ data: mockRaw, status: 200 });

    const result = await quotationRealService.getRecentClientQuotations(5);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
    expect(result[0].professionalName).toBe('Profesional');
    expect(result[0].serviceRequestTitle).toBe('Solicitud');
    expect(result[0].status).toBe('ACCEPTED');
  });

  it('rechaza respuestas que no son un arreglo', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { unexpected: 'object' },
      status: 200,
    });

    const error = await getRejectedError(
      quotationRealService.getRecentClientQuotations(3)
    );

    expect(error.code).toBe('UNKNOWN');
  });

  it('mapea errores 404 al código NOT_FOUND', async () => {
    mockedGet.mockRejectedValueOnce(
      createAxiosError(404, buildApiError(404, 'Endpoint no encontrado.'))
    );

    const error = await getRejectedError(
      quotationRealService.getRecentClientQuotations(3)
    );

    expect(error.code).toBe('NOT_FOUND');
  });

  it('mapea errores 401 al código UNAUTHORIZED', async () => {
    mockedGet.mockRejectedValueOnce(
      createAxiosError(401, buildApiError(401, 'No autenticado.'))
    );

    const error = await getRejectedError(
      quotationRealService.getRecentClientQuotations(3)
    );

    expect(error.code).toBe('UNAUTHORIZED');
  });
});
