import type { IQuotationService } from './quotationService';
import type {
  AcceptQuotationResponse,
  CreateQuotationRequest,
  QuotationResponse,
  QuotationSummary,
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

const EXPIRED_SESSION_MESSAGE =
  'Tu sesión ha expirado. Iniciá sesión nuevamente.';
const NOT_QUOTABLE_MESSAGE = 'La solicitud ya no acepta nuevos presupuestos.';
const DUPLICATE_MESSAGE = 'Ya existe un presupuesto tuyo para esta solicitud.';
const NOT_FOUND_MESSAGE =
  'La solicitud no existe o no está disponible para tu perfil.';
const VALIDATION_MESSAGE = 'El costo debe ser mayor a cero';

const quotations = new Map<number, QuotationResponse>();
let nextId = 1;

function createValidationError(message: string): QuotationApiError {
  return new QuotationApiError(message, 'VALIDATION_ERROR', 400);
}

function validateRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createValidationError(
      'El identificador de la solicitud debe ser un entero positivo.',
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

  throw new QuotationApiError(
    EXPIRED_SESSION_MESSAGE,
    'UNAUTHORIZED',
    401,
  );
}

function throwNetworkError(): never {
  throw new QuotationApiError(
    QUOTATION_ERROR_MESSAGES.NETWORK_ERROR,
    'NETWORK_ERROR',
    undefined,
    true,
  );
}

function throwServerError(): never {
  throw new QuotationApiError(
    QUOTATION_ERROR_MESSAGES.SERVER_ERROR,
    'SERVER_ERROR',
    500,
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
  payload: CreateQuotationRequest,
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

export const quotationMockService: IQuotationMockService = {
  async accept(
    requestId: number,
    quotationId: number,
  ): Promise<AcceptQuotationResponse> {
    validateRequestId(requestId);
    validateRequestId(quotationId);

    const quotation = quotations.get(requestId);
    if (!quotation || quotation.id !== quotationId) {
      throwNotFound();
    }

    if (quotation.status !== 'SENT') {
      throw new QuotationApiError(
        'Esta cotización ya fue procesada.',
        'ALREADY_PROCESSED',
        409,
      );
    }

    quotations.set(requestId, { ...quotation, status: 'ACCEPTED' });

    return {
      quotationId: quotation.id,
      serviceRequestId: quotation.serviceRequestId,
      serviceRequestStatus: 'HIRED',
      conversationId: 1,
      amount: quotation.amount,
      acceptedAt: new Date().toISOString(),
    };
  },

  async submit(
    requestId: number,
    payload: CreateQuotationRequest,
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
  ): Promise<readonly QuotationSummary[]> {
    validateRequestId(requestId);

    const quotation = quotations.get(requestId);
    if (!quotation) {
      return [];
    }

    return [
      {
        id: quotation.id,
        professionalId: '00000000-0000-0000-0000-000000000001',
        professionalName: 'Profesional de prueba',
        professionalImageUrl: null,
        amount: quotation.amount,
        estimatedMinutes: quotation.estimatedMinutes,
        note: quotation.note ?? null,
        distanceKm: quotation.distanceKm,
        status: quotation.status,
        createdAt: quotation.createdAt,
        ...(quotation.status === 'ACCEPTED' ? { conversationId: 1 } : {}),
      },
    ];
  },

  reset(): void {
    quotations.clear();
    nextId = 1;
    clearQuotationMockScenario();
  },
};
