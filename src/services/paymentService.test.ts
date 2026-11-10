import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  CLIENT_PAYMENTS_BASE_PATH,
  CLIENT_SERVICE_REQUESTS_PATH,
  parseContentDispositionFilename,
  paymentRealService,
} from './paymentService';
import {
  PAYMENT_ERROR_MESSAGES,
  PaymentApiError,
  type AcceptAndPayResponse,
  type ClientPaymentDetail,
  type PaymentErrorCode,
} from '../types/payment';

vi.mock('./apiClient', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockedPost = vi.mocked(apiClient.post);
const mockedGet = vi.mocked(apiClient.get);

const payResponse: AcceptAndPayResponse = {
  paymentId: 101,
  serviceRequestId: 45,
  quotationId: 12,
  status: 'RETAINED',
  grossAmount: 15000,
  commissionAmount: 1500,
  netAmount: 13500,
  receiptNumber: 'AT-2026-000001',
  conversationId: 7,
  retainedAt: '2026-11-08T13:00:00Z',
};

const detail: ClientPaymentDetail = {
  id: 101,
  serviceRequestId: 45,
  serviceRequestTitle: 'Arreglo eléctrico',
  quotationId: 12,
  professionalId: 3,
  professionalName: 'Carlos',
  grossAmount: 15000,
  commissionAmount: 1500,
  netAmount: 13500,
  status: 'PENDING_RELEASE',
  paymentMethodCode: 'APRO',
  receiptNumber: 'AT-2026-000001',
  hasOpenDispute: false,
  retainedAt: '2026-11-08T13:00:00Z',
  serviceCompletedAt: '2026-11-09T13:00:00Z',
  releaseDueAt: '2026-11-11T13:00:00Z',
  creditedAt: null,
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: { status: number; data: unknown };
  request?: unknown;
}

function axiosError(status?: number, data?: unknown): MockAxiosError {
  const error = new Error('Axios error') as MockAxiosError;
  error.isAxiosError = true;
  if (status !== undefined) {
    error.response = { status, data };
  } else {
    error.request = {};
  }
  return error;
}

async function rejection(promise: Promise<unknown>): Promise<PaymentApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(PaymentApiError);
    return error as PaymentApiError;
  }
  throw new Error('La operación debía rechazar.');
}

const body = { idempotencyKey: '3f2b8a52-3b0e-4f5e-9d3a-0e6d3f9c1a11', paymentMethodCode: 'APRO' } as const;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('paymentRealService.acceptAndPay', () => {
  it('envía medio de pago e idempotencyKey, sin monto ni pagador, y devuelve la respuesta', async () => {
    mockedPost.mockResolvedValueOnce({ data: payResponse });

    const result = await paymentRealService.acceptAndPay(45, 12, body);

    expect(result).toEqual(payResponse);
    expect(mockedPost).toHaveBeenCalledWith(
      `${CLIENT_SERVICE_REQUESTS_PATH}/45/quotations/12/accept-and-pay`,
      { paymentMethodCode: 'APRO', idempotencyKey: body.idempotencyKey },
    );
    const sent = mockedPost.mock.calls[0][1] as Record<string, unknown>;
    expect(Object.keys(sent).sort()).toEqual(['idempotencyKey', 'paymentMethodCode']);
  });

  it.each<[number, string, PaymentErrorCode]>([
    [400, 'VALIDATION_ERROR', 'VALIDATION_ERROR'],
    [402, 'PAYMENT_INSUFFICIENT_FUNDS', 'PAYMENT_INSUFFICIENT_FUNDS'],
    [402, 'PAYMENT_DECLINED_BY_ISSUER', 'PAYMENT_DECLINED_BY_ISSUER'],
    [404, 'RESOURCE_NOT_FOUND', 'RESOURCE_NOT_FOUND'],
    [409, 'PAYMENT_IN_PROGRESS', 'PAYMENT_IN_PROGRESS'],
    [409, 'PAYMENT_ALREADY_IN_PROGRESS', 'PAYMENT_ALREADY_IN_PROGRESS'],
    [409, 'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH', 'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH'],
    [409, 'PAYMENT_ATTEMPT_EXPIRED', 'PAYMENT_ATTEMPT_EXPIRED'],
    [409, 'PAYMENT_ATTEMPT_COMPENSATED', 'PAYMENT_ATTEMPT_COMPENSATED'],
    [409, 'QUOTATION_CONFLICT', 'QUOTATION_CONFLICT'],
    [409, 'PAYMENT_REQUIRED_USE_ACCEPT_AND_PAY', 'PAYMENT_REQUIRED_USE_ACCEPT_AND_PAY'],
    [500, 'PAYMENT_PERSISTENCE_ERROR', 'PAYMENT_PERSISTENCE_ERROR'],
  ])('mapea %i %s con su mensaje en español', async (status, backendCode, expected) => {
    mockedPost.mockRejectedValueOnce(
      axiosError(status, { code: backendCode, message: 'texto del backend', fields: [] }),
    );

    const error = await rejection(paymentRealService.acceptAndPay(45, 12, body));

    expect(error.code).toBe(expected);
    expect(error.statusCode).toBe(status);
    expect(error.isNetworkError).toBe(false);
    if (expected !== 'VALIDATION_ERROR') {
      expect(error.message).toBe(PAYMENT_ERROR_MESSAGES[expected]);
    }
  });

  it('conserva los errores por campo del backend en VALIDATION_ERROR', async () => {
    mockedPost.mockRejectedValueOnce(
      axiosError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Datos inválidos',
        fields: [{ field: 'paymentMethodCode', message: 'Medio de pago inválido' }],
      }),
    );

    const error = await rejection(paymentRealService.acceptAndPay(45, 12, body));

    expect(error.fields).toEqual([{ field: 'paymentMethodCode', message: 'Medio de pago inválido' }]);
    expect(error.message).toBe('Datos inválidos');
  });

  it('marca como error de red la falta de respuesta (para reintentar con la misma clave)', async () => {
    mockedPost.mockRejectedValueOnce(axiosError());

    const error = await rejection(paymentRealService.acceptAndPay(45, 12, body));

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.isNetworkError).toBe(true);
    expect(error.statusCode).toBeUndefined();
  });

  it('rechaza ids inválidos y claves vacías o de más de 100 caracteres sin llamar a la API', async () => {
    expect((await rejection(paymentRealService.acceptAndPay(0, 12, body))).code).toBe('VALIDATION_ERROR');
    expect((await rejection(paymentRealService.acceptAndPay(45, -1, body))).code).toBe('VALIDATION_ERROR');
    expect(
      (await rejection(paymentRealService.acceptAndPay(45, 12, { ...body, idempotencyKey: ' ' }))).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      (
        await rejection(
          paymentRealService.acceptAndPay(45, 12, { ...body, idempotencyKey: 'x'.repeat(101) }),
        )
      ).code,
    ).toBe('VALIDATION_ERROR');
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('trata una respuesta con forma inesperada como error', async () => {
    mockedPost.mockResolvedValueOnce({ data: { paymentId: 'x' } });

    const error = await rejection(paymentRealService.acceptAndPay(45, 12, body));

    expect(error.code).toBe('UNKNOWN');
  });
});

describe('paymentRealService.listClientPayments', () => {
  const page = {
    content: [
      {
        id: 101,
        serviceRequestId: 45,
        serviceRequestTitle: 'Arreglo eléctrico',
        professionalId: 3,
        professionalName: 'Carlos',
        grossAmount: 15000,
        status: 'RETAINED',
        receiptNumber: 'AT-2026-000001',
        retainedAt: '2026-11-08T13:00:00Z',
      },
    ],
    page: 0,
    size: 10,
    totalElements: 1,
    totalPages: 1,
  };

  it('usa page=0 y size=10 por defecto y devuelve la página', async () => {
    mockedGet.mockResolvedValueOnce({ data: page });

    const result = await paymentRealService.listClientPayments();

    expect(result.totalPages).toBe(1);
    expect(mockedGet).toHaveBeenCalledWith(CLIENT_PAYMENTS_BASE_PATH, { params: { page: 0, size: 10 } });
  });

  it('envía la página y el tamaño pedidos', async () => {
    mockedGet.mockResolvedValueOnce({ data: { ...page, page: 2, size: 20 } });

    await paymentRealService.listClientPayments({ page: 2, size: 20 });

    expect(mockedGet).toHaveBeenCalledWith(CLIENT_PAYMENTS_BASE_PATH, { params: { page: 2, size: 20 } });
  });

  it('acepta un listado vacío', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 },
    });

    const result = await paymentRealService.listClientPayments();

    expect(result.content).toEqual([]);
  });

  it('mapea 400 de paginación inválida, 401, 403, 500 y red', async () => {
    mockedGet.mockRejectedValueOnce(axiosError(400, { code: 'VALIDATION_ERROR', message: 'size inválido', fields: [] }));
    expect((await rejection(paymentRealService.listClientPayments({ size: 99 }))).code).toBe('VALIDATION_ERROR');

    mockedGet.mockRejectedValueOnce(axiosError(401, {}));
    expect((await rejection(paymentRealService.listClientPayments())).code).toBe('UNAUTHORIZED');

    mockedGet.mockRejectedValueOnce(axiosError(403, {}));
    expect((await rejection(paymentRealService.listClientPayments())).code).toBe('FORBIDDEN');

    mockedGet.mockRejectedValueOnce(axiosError(500, {}));
    expect((await rejection(paymentRealService.listClientPayments())).code).toBe('SERVER_ERROR');

    mockedGet.mockRejectedValueOnce(axiosError());
    const network = await rejection(paymentRealService.listClientPayments());
    expect(network.code).toBe('NETWORK_ERROR');
    expect(network.isNetworkError).toBe(true);
  });
});

describe('paymentRealService.getClientPaymentDetail', () => {
  it('devuelve el detalle con fechas presentes y nulas', async () => {
    mockedGet.mockResolvedValueOnce({ data: detail });

    const result = await paymentRealService.getClientPaymentDetail(101);

    expect(result.releaseDueAt).toBe('2026-11-11T13:00:00Z');
    expect(result.creditedAt).toBeNull();
    expect(mockedGet).toHaveBeenCalledWith(`${CLIENT_PAYMENTS_BASE_PATH}/101`);
  });

  it('responde RESOURCE_NOT_FOUND para un pago ajeno o inexistente', async () => {
    mockedGet.mockRejectedValueOnce(
      axiosError(404, { code: 'RESOURCE_NOT_FOUND', message: 'El pago no existe.', fields: [] }),
    );

    const error = await rejection(paymentRealService.getClientPaymentDetail(999));

    expect(error.code).toBe('RESOURCE_NOT_FOUND');
    expect(error.statusCode).toBe(404);
  });

  it('rechaza un id inválido sin llamar a la API', async () => {
    expect((await rejection(paymentRealService.getClientPaymentDetail(0))).code).toBe('VALIDATION_ERROR');
    expect(mockedGet).not.toHaveBeenCalled();
  });
});

describe('paymentRealService.downloadReceiptPdf', () => {
  const pdf = () => new Blob(['%PDF-1.4'], { type: 'application/pdf' });

  it('pide el PDF autenticado como blob y toma el nombre de Content-Disposition', async () => {
    mockedGet.mockResolvedValueOnce({
      data: pdf(),
      headers: { 'content-disposition': 'attachment; filename="comprobante-AT-2026-000001.pdf"' },
    });

    const result = await paymentRealService.downloadReceiptPdf(101, 'respaldo.pdf');

    expect(result.filename).toBe('comprobante-AT-2026-000001.pdf');
    expect(result.blob.type).toBe('application/pdf');
    expect(mockedGet).toHaveBeenCalledWith(`${CLIENT_PAYMENTS_BASE_PATH}/101/receipt`, {
      responseType: 'blob',
      headers: { Accept: 'application/pdf' },
    });
  });

  it('usa el nombre de respaldo si la cabecera no es legible (CORS sin Content-Disposition)', async () => {
    mockedGet.mockResolvedValueOnce({ data: pdf(), headers: {} });

    const result = await paymentRealService.downloadReceiptPdf(101, 'comprobante-AT-2026-000001.pdf');

    expect(result.filename).toBe('comprobante-AT-2026-000001.pdf');
  });

  it('usa un nombre genérico si no hay cabecera ni respaldo', async () => {
    mockedGet.mockResolvedValueOnce({ data: pdf(), headers: {} });

    expect((await paymentRealService.downloadReceiptPdf(101)).filename).toBe('comprobante-101.pdf');
  });

  it('rechaza un archivo vacío de 0 bytes', async () => {
    mockedGet.mockResolvedValueOnce({ data: new Blob([]), headers: {} });

    expect((await rejection(paymentRealService.downloadReceiptPdf(101))).code).toBe('UNKNOWN');
  });

  it('convierte el error JSON recibido como Blob y conserva su código', async () => {
    const errorBlob = new Blob([JSON.stringify({ code: 'RESOURCE_NOT_FOUND', message: 'El pago no existe.', fields: [] })], {
      type: 'application/json',
    });
    mockedGet.mockRejectedValueOnce(axiosError(404, errorBlob));

    const error = await rejection(paymentRealService.downloadReceiptPdf(101));

    expect(error.code).toBe('RESOURCE_NOT_FOUND');
    expect(error.statusCode).toBe(404);
  });

  it('mapea el fallo de red durante la descarga', async () => {
    mockedGet.mockRejectedValueOnce(axiosError());

    const error = await rejection(paymentRealService.downloadReceiptPdf(101));

    expect(error.code).toBe('NETWORK_ERROR');
  });
});

describe('parseContentDispositionFilename', () => {
  it('lee filename entre comillas, sin comillas y en formato UTF-8', () => {
    expect(parseContentDispositionFilename('attachment; filename="a.pdf"')).toBe('a.pdf');
    expect(parseContentDispositionFilename('attachment; filename=b.pdf')).toBe('b.pdf');
    expect(parseContentDispositionFilename("attachment; filename*=UTF-8''c%20d.pdf")).toBe('c d.pdf');
  });

  it('devuelve null si no hay cabecera o no trae nombre', () => {
    expect(parseContentDispositionFilename(undefined)).toBeNull();
    expect(parseContentDispositionFilename('attachment')).toBeNull();
  });
});
