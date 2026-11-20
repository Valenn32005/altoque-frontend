import type { IQuotationService } from './quotationService';
import type {
  CreateQuotationRequest,
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationDetail,
  ProfessionalQuotationPreview,
  QuotationResponse,
  QuotationSortBy,
  ProfessionalQuotationStatus,
  QuotationStatus,
  QuotationSummary,
  RecentClientQuotation,
  ServiceRequestQuotationsResponse,
} from '../types/quotation';
import {
  QUOTATION_ERROR_MESSAGES,
  QuotationApiError,
} from '../types/quotation';
import {
  clearQuotationMockScenario,
  getQuotationMockScenario,
  setQuotationMockScenario,
} from '../utils/quotationMockScenario';

export interface IQuotationMockService extends IQuotationService {
  /** Restaura las cotizaciones en memoria y limpia el escenario de sessionStorage. */
  reset(): void;
}

const INITIAL_MOCK_QUOTATIONS: readonly ProfessionalQuotationDetail[] = [
  {
    id: 101,
    amount: 18500,
    estimatedMinutes: 90,
    note: 'Incluye revisión completa de la instalación eléctrica y materiales normalizados.',
    distanceKm: 3.2,
    status: 'SENT',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    serviceRequest: {
      id: 201,
      title: 'Reparación de cortocircuito en tablero principal',
      description:
        'Saltó la térmica y no puedo restablecer la luz en la cocina.',
      status: 'IN_QUOTATION',
      serviceLocation: 'Palermo, CABA',
      serviceAddressNormalized: 'Av. Santa Fe 3420, Palermo, CABA',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
    client: {
      id: 501,
      fullName: 'Mariana Gómez',
      email: 'mariana@example.com',
      phone: '+5491145678901',
      profilePhotoUrl: null,
      locationZone: 'Palermo, CABA',
    },
  },
  {
    id: 102,
    amount: 32000,
    estimatedMinutes: 180,
    note: 'Cotización con cañería termofusión de primera calidad y prueba de estanqueidad.',
    distanceKm: 5.8,
    status: 'ACCEPTED',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    serviceRequest: {
      id: 202,
      title: 'Cambio de bajada de agua en baño principal',
      description: 'Pérdida continua en caño antiguo de plomo.',
      status: 'HIRED',
      serviceLocation: 'Belgrano, CABA',
      serviceAddressNormalized: 'Juramento 2150, Belgrano, CABA',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    },
    client: {
      id: 502,
      fullName: 'Carlos Benítez',
      email: 'carlos@example.com',
      phone: '+5491187654321',
      profilePhotoUrl: null,
      locationZone: 'Belgrano, CABA',
    },
  },
  {
    id: 103,
    amount: 14000,
    estimatedMinutes: 60,
    note: 'Instalación de grifería monocomando en cocina.',
    distanceKm: 1.5,
    status: 'REJECTED',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
    serviceRequest: {
      id: 203,
      title: 'Instalación de grifería monocomando',
      description:
        'Tengo la grifería nueva comprada, necesito que la coloquen.',
      status: 'CANCELLED',
      serviceLocation: 'Almagro, CABA',
      serviceAddressNormalized: 'Billinghurst 1100, Almagro, CABA',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
    },
    client: {
      id: 503,
      fullName: 'Lucía Fernández',
      email: 'lucia@example.com',
      phone: '+5491167891234',
      profilePhotoUrl: null,
      locationZone: 'Almagro, CABA',
    },
  },
  {
    id: 104,
    amount: 25000,
    estimatedMinutes: 120,
    note: 'Pintura látex lavable en dos manos.',
    distanceKm: 8.0,
    status: 'CANCELLED',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString(),
    serviceRequest: {
      id: 204,
      title: 'Pintar habitación 3x3',
      description: 'Paredes preparadas para pintar.',
      status: 'CANCELLED',
      serviceLocation: 'Colegiales, CABA',
      serviceAddressNormalized: 'Cabildo 1500, Colegiales, CABA',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 11).toISOString(),
    },
    client: {
      id: 504,
      fullName: 'Martín Rossi',
      email: 'martin@example.com',
      phone: null,
      profilePhotoUrl: null,
      locationZone: 'Colegiales, CABA',
    },
  },
];

const EXPIRED_SESSION_MESSAGE =
  'Tu sesión ha expirado. Iniciá sesión nuevamente.';
const NOT_QUOTABLE_MESSAGE = 'La solicitud ya no acepta nuevas cotizaciones.';
const DUPLICATE_MESSAGE = 'Ya existe una cotización tuya para esta solicitud.';
const NOT_FOUND_MESSAGE =
  'La solicitud no existe o no está disponible para tu perfil.';
const VALIDATION_MESSAGE = 'El costo debe ser mayor a cero';

const quotations = new Map<number, QuotationResponse>();
let myMockQuotations: ProfessionalQuotationDetail[] = [
  ...INITIAL_MOCK_QUOTATIONS,
];
let nextId = 1;

function createValidationError(message: string): QuotationApiError {
  return new QuotationApiError(message, 'VALIDATION_ERROR', 400);
}

function validateRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createValidationError(
      'El identificador de la solicitud debe ser un entero positivo.'
    );
  }
}

function validatePayload(payload: CreateQuotationRequest): void {
  if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
    throw createValidationError('El costo debe ser mayor a cero');
  }

  if (
    !Number.isInteger(payload.estimatedMinutes) ||
    payload.estimatedMinutes <= 0
  ) {
    throw createValidationError('El tiempo estimado debe ser mayor a cero');
  }
}

function throwExpiredSession(): never {
  // Reset diferido: React.StrictMode ejecuta los efectos dos veces y ambas
  // llamadas del mismo instante deben ver el escenario activo.
  setTimeout(() => {
    setQuotationMockScenario('success');
  }, 0);

  throw new QuotationApiError(EXPIRED_SESSION_MESSAGE, 'UNAUTHORIZED', 401);
}

function throwNetworkError(): never {
  throw new QuotationApiError(
    QUOTATION_ERROR_MESSAGES.NETWORK_ERROR,
    'NETWORK_ERROR',
    undefined,
    true
  );
}

function throwServerError(): never {
  throw new QuotationApiError(
    QUOTATION_ERROR_MESSAGES.SERVER_ERROR,
    'SERVER_ERROR',
    500
  );
}

function throwNotFound(): never {
  throw new QuotationApiError(NOT_FOUND_MESSAGE, 'NOT_FOUND', 404);
}

function throwNotQuotable(): never {
  throw new QuotationApiError(NOT_QUOTABLE_MESSAGE, 'NOT_QUOTABLE', 409);
}

function throwDuplicate(): never {
  throw new QuotationApiError(DUPLICATE_MESSAGE, 'DUPLICATE', 409);
}

function createResponse(
  requestId: number,
  payload: CreateQuotationRequest
): QuotationResponse {
  const response: QuotationResponse = {
    id: nextId,
    serviceRequestId: requestId,
    amount: payload.amount,
    estimatedMinutes: payload.estimatedMinutes,
    note:
      payload.note === undefined || payload.note.trim().length === 0
        ? null
        : payload.note.trim(),
    distanceKm: 2.4,
    status: 'SENT',
    createdAt: new Date().toISOString(),
  };

  nextId += 1;
  return response;
}

function toQuotationPreviewFromDetail(
  quotation: ProfessionalQuotationDetail
): ProfessionalQuotationPreview {
  return {
    id: quotation.id,
    amount: quotation.amount,
    estimatedMinutes: quotation.estimatedMinutes,
    distanceKm: quotation.distanceKm,
    status: quotation.status,
    createdAt: quotation.createdAt,
  };
}

export const quotationMockService: IQuotationMockService = {
  async submit(
    requestId: number,
    payload: CreateQuotationRequest
  ): Promise<QuotationResponse> {
    validateRequestId(requestId);

    const scenario = getQuotationMockScenario();

    switch (scenario) {
      case 'validation':
        throw createValidationError(VALIDATION_MESSAGE);
      case 'not-quotable': {
        throwNotQuotable();
        break;
      }
      case 'duplicate': {
        throwDuplicate();
        break;
      }
      case 'not-found': {
        throwNotFound();
        break;
      }
      case 'server-error': {
        throwServerError();
        break;
      }
      case 'network-error': {
        throwNetworkError();
        break;
      }
      case 'expired-session': {
        throwExpiredSession();
        break;
      }
      case 'success':
      default:
        break;
    }

    validatePayload(payload);

    if (quotations.has(requestId)) {
      throwDuplicate();
    }

    const response = createResponse(requestId, payload);
    quotations.set(requestId, response);
    return { ...response };
  },

  async listForRequest(
    requestId: number,
    params?: {
      status?: QuotationStatus;
      sortBy?: QuotationSortBy;
    }
  ): Promise<readonly QuotationSummary[]> {
    validateRequestId(requestId);

    const scenario = getQuotationMockScenario();
    if (scenario === 'network-error') {
      throwNetworkError();
    }
    if (scenario === 'server-error') {
      throwServerError();
    }

    if (requestId === 9999) {
      return [];
    }

    let items: QuotationSummary[] = [];
    const submitted = quotations.get(requestId);
    if (submitted) {
      items.push({
        id: submitted.id,
        professionalId: '00000000-0000-0000-0000-000000000001',
        professionalName: 'Profesional de prueba',
        professionalImageUrl: null,
        amount: submitted.amount,
        estimatedMinutes: submitted.estimatedMinutes,
        note: submitted.note ?? null,
        distanceKm: submitted.distanceKm,
        status: submitted.status,
        createdAt: submitted.createdAt,
        averageRating: 4.9,
        totalReviews: 62,
        ...(submitted.status === 'ACCEPTED' ? { conversationId: 1 } : {}),
      });
    } else if (requestId === 1042) {
      items = [
        {
          id: 10421,
          professionalId: '00000000-0000-0000-0000-000000000001',
          professionalName: 'Valeria Ortiz',
          professionalImageUrl: null,
          amount: 178000,
          estimatedMinutes: 2880,
          note: 'Incluye soporte, 3 m de cañería y puesta en marcha. Garantía de 6 meses.',
          distanceKm: 2.4,
          status: 'SENT',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
          averageRating: 4.9,
          totalReviews: 62,
        },
        {
          id: 10422,
          professionalId: '00000000-0000-0000-0000-000000000002',
          professionalName: 'Martín Sosa',
          professionalImageUrl: null,
          amount: 185000,
          estimatedMinutes: 2880,
          note: 'Materiales incluidos. Puedo ir el jueves a la tarde.',
          distanceKm: 3.8,
          status: 'SENT',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
          averageRating: 4.7,
          totalReviews: 41,
        },
        {
          id: 10423,
          professionalId: '00000000-0000-0000-0000-000000000003',
          professionalName: 'Gabriel Núñez',
          professionalImageUrl: null,
          amount: 210000,
          estimatedMinutes: 1440,
          note: 'Instalación en el día, con vacío de cañerías y prueba.',
          distanceKm: 4.5,
          status: 'SENT',
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
          averageRating: 4.4,
          totalReviews: 18,
        },
      ];
    }

    if (params?.status) {
      items = items.filter((q) => q.status === params.status);
    }

    if (params?.sortBy) {
      switch (params.sortBy) {
        case 'PRICE_ASC':
          items.sort((a, b) => a.amount - b.amount);
          break;
        case 'PRICE_DESC':
          items.sort((a, b) => b.amount - a.amount);
          break;
        case 'RATING_DESC':
          items.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
          break;
        case 'TIME_ASC':
          items.sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
          break;
        case 'DATE_DESC':
        default:
          items.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          break;
      }
    }

    return items;
  },

  async getServiceRequestQuotations(
    requestId: number,
    params?: {
      status?: QuotationStatus;
      sortBy?: QuotationSortBy;
    }
  ): Promise<ServiceRequestQuotationsResponse> {
    const quotationsList = await this.listForRequest(requestId, params);

    return {
      serviceRequest: {
        id: requestId,
        title: 'Instalación de aire acondicionado split',
        description:
          'Split 3000 frigorías en dormitorio, segundo piso. Necesito provisión de soporte y cañería.',
        status: 'OPEN',
        serviceLocation: 'Palermo, CABA',
        tradeName: 'Aire acondicionado',
        availability: 'Jue 5/11 · Tarde',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
      },
      quotations: quotationsList,
    };
  },

  async listMyQuotations(params?: {
    status?: ProfessionalQuotationStatus;
    page?: number;
    size?: number;
  }): Promise<PagedProfessionalQuotationSummary> {
    const scenario = getQuotationMockScenario();
    if (scenario === 'network-error') {
      throwNetworkError();
    }
    if (scenario === 'server-error') {
      throwServerError();
    }
    if (scenario === 'expired-session') {
      throwExpiredSession();
    }

    let filtered = [...myMockQuotations];
    if (params?.status) {
      filtered = filtered.filter((q) => q.status === params.status);
    }

    // Ordenar cronológicamente descendente
    filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const page = params?.page ?? 0;
    const size = params?.size ?? 10;
    const startIndex = page * size;
    const paginatedItems = filtered.slice(startIndex, startIndex + size);
    const totalPages = Math.ceil(filtered.length / size) || 1;

    const content = paginatedItems.map((item) => ({
      id: item.id,
      amount: item.amount,
      estimatedMinutes: item.estimatedMinutes,
      status: item.status,
      createdAt: item.createdAt,
      serviceRequest: {
        id: item.serviceRequest.id,
        title: item.serviceRequest.title,
        status: item.serviceRequest.status,
      },
      client: {
        id: item.client.id,
        fullName: item.client.fullName,
      },
    }));

    return {
      content,
      page,
      size,
      totalElements: filtered.length,
      totalPages,
      isLast: page >= totalPages - 1,
      hasNext: page < totalPages - 1,
    };
  },

  async getMyQuotationDetail(id: number): Promise<ProfessionalQuotationDetail> {
    validateRequestId(id);

    const scenario = getQuotationMockScenario();
    if (scenario === 'network-error') {
      throwNetworkError();
    }
    if (scenario === 'server-error') {
      throwServerError();
    }
    if (scenario === 'expired-session') {
      throwExpiredSession();
    }

    const found = myMockQuotations.find((q) => q.id === id);
    if (!found) {
      throwNotFound();
    }

    return { ...found };
  },

  async cancelMyQuotation(id: number): Promise<ProfessionalQuotationDetail> {
    validateRequestId(id);

    const scenario = getQuotationMockScenario();
    if (scenario === 'network-error') {
      throwNetworkError();
    }
    if (scenario === 'server-error') {
      throwServerError();
    }
    if (scenario === 'expired-session') {
      throwExpiredSession();
    }

    const index = myMockQuotations.findIndex((q) => q.id === id);
    if (index === -1) {
      throwNotFound();
    }
    if (myMockQuotations[index].status !== 'SENT') {
      throw new QuotationApiError(
        'Solo se pueden cancelar las cotizaciones que están en estado Enviada.',
        'NOT_QUOTABLE',
        409
      );
    }

    myMockQuotations[index] = { ...myMockQuotations[index], status: 'CANCELLED' };
    return { ...myMockQuotations[index] };
  },

  async getMyQuotationForRequest(
    requestId: number
  ): Promise<ProfessionalQuotationPreview | null> {
    validateRequestId(requestId);

    const submitted = quotations.get(requestId);
    if (submitted && submitted.status === 'SENT') {
      return {
        id: submitted.id,
        amount: submitted.amount,
        estimatedMinutes: submitted.estimatedMinutes,
        distanceKm: submitted.distanceKm,
        status: submitted.status,
        createdAt: submitted.createdAt,
      };
    }

    const seeded = myMockQuotations.find(
      (item) => item.serviceRequest.id === requestId && item.status === 'SENT'
    );
    if (seeded) {
      return toQuotationPreviewFromDetail(seeded);
    }

    return null;
  },

  async getRecentClientQuotations(
    limit: number = 3
  ): Promise<readonly RecentClientQuotation[]> {
    const scenario = getQuotationMockScenario();
    if (scenario === 'network-error') {
      throwNetworkError();
    }
    if (scenario === 'server-error') {
      throwServerError();
    }
    if (scenario === 'expired-session') {
      throwExpiredSession();
    }

    const mockRecent: RecentClientQuotation[] = [
      {
        id: 1,
        serviceRequestId: 101,
        serviceRequestTitle: 'Reparación de pérdida bajo mesada',
        serviceRequestTradeName: 'Plomería',
        professionalId: 'prof-uuid-1',
        professionalName: 'Mariano Rodríguez',
        professionalImageUrl: null,
        amount: 15000,
        status: 'SENT',
        createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        averageRating: 4.8,
        totalReviews: 12,
        conversationId: null,
      },
      {
        id: 2,
        serviceRequestId: 102,
        serviceRequestTitle: 'Instalación de tomacorrientes',
        serviceRequestTradeName: 'Electricidad',
        professionalId: 'prof-uuid-2',
        professionalName: 'Laura Morales',
        professionalImageUrl: null,
        amount: 22000,
        status: 'ACCEPTED',
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        averageRating: 4.9,
        totalReviews: 25,
        conversationId: 55,
      },
    ];

    return mockRecent.slice(0, limit);
  },

  async countSentForRequests(requestIds: readonly number[]): Promise<number> {
    const batches = await Promise.all(
      requestIds.map((id) => this.listForRequest(id, { status: 'SENT' }))
    );
    return batches.reduce(
      (sum, items) =>
        sum + items.filter((quotation) => quotation.status === 'SENT').length,
      0
    );
  },

  async getMyQuotationCounts(): Promise<{
    total: number;
    cancelled: number;
    accepted: number;
    completed: number;
  }> {
    const finished = (item: (typeof myMockQuotations)[number]): boolean =>
      item.serviceRequest.status === 'COMPLETED' || item.serviceRequest.status === 'CLOSED';
    return {
      total: myMockQuotations.length,
      cancelled: myMockQuotations.filter((item) => item.status === 'CANCELLED').length,
      accepted: myMockQuotations.filter(
        (item) => item.status === 'ACCEPTED' && !finished(item)
      ).length,
      completed: myMockQuotations.filter(
        (item) => item.status === 'ACCEPTED' && finished(item)
      ).length,
    };
  },

  reset(): void {
    quotations.clear();
    myMockQuotations = [...INITIAL_MOCK_QUOTATIONS];
    nextId = 1;
    clearQuotationMockScenario();
  },
};
