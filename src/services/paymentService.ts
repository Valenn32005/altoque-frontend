import apiClient from './apiClient';
import { paymentMockService } from './paymentService.mock';
import {
  isAcceptAndPayResponse,
  isClientPaymentDetail,
  isPagedClientPayments,
  PAYMENT_ERROR_MESSAGES,
  PaymentApiError,
  type AcceptAndPayRequest,
  type AcceptAndPayResponse,
  type ClientPaymentDetail,
  type PagedClientPaymentsResponse,
  type PaymentErrorCode,
  type PaymentReceiptFile,
} from '../types/payment';
import { parseApiError } from '../utils/apiErrorBody';

export const CLIENT_PAYMENTS_BASE_PATH = '/api/v1/clients/me/payments';
export const CLIENT_SERVICE_REQUESTS_PATH = '/api/v1/clients/me/service-requests';

/** Largo máximo de la clave de idempotencia que acepta el backend. */
export const MAX_IDEMPOTENCY_KEY_LENGTH = 100;

export interface PaymentListParams {
  /** Página desde 0 (por defecto 0). */
  readonly page?: number;
  /** Tamaño de página (por defecto 10, máximo 50). */
  readonly size?: number;
}

export interface IPaymentService {
  /**
   * Contrata y paga en un solo paso. El monto y el pagador salen del servidor:
   * nunca se envían.
   * @throws PaymentApiError
   */
  acceptAndPay(
    requestId: number,
    quotationId: number,
    body: AcceptAndPayRequest,
  ): Promise<AcceptAndPayResponse>;

  /** Historial de pagos del cliente, más recientes primero. */
  listClientPayments(params?: PaymentListParams): Promise<PagedClientPaymentsResponse>;

  /** Detalle de un pago propio; uno ajeno o inexistente responde 404. */
  getClientPaymentDetail(paymentId: number): Promise<ClientPaymentDetail>;

  /**
   * Descarga el comprobante PDF con petición autenticada (no hay URL pública).
   * `fallbackFilename` se usa si el navegador no puede leer `Content-Disposition`
   * (cabecera no expuesta por CORS en despliegues con dominios distintos).
   */
  downloadReceiptPdf(paymentId: number, fallbackFilename?: string): Promise<PaymentReceiptFile>;
}

const KNOWN_CODES: ReadonlySet<string> = new Set<PaymentErrorCode>(
  Object.keys(PAYMENT_ERROR_MESSAGES) as PaymentErrorCode[],
);

function codeFromStatus(statusCode: number | undefined): PaymentErrorCode {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'RESOURCE_NOT_FOUND';
    default:
      return statusCode !== undefined && statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

async function mapError(error: unknown): Promise<PaymentApiError> {
  if (error instanceof PaymentApiError) {
    return error;
  }

  const parsed = await parseApiError(error);
  if (parsed === null) {
    return new PaymentApiError(
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : PAYMENT_ERROR_MESSAGES.UNKNOWN,
      'UNKNOWN',
    );
  }

  if (parsed.isNetworkError) {
    return new PaymentApiError(PAYMENT_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR', undefined, true);
  }

  const code: PaymentErrorCode =
    parsed.code !== undefined && KNOWN_CODES.has(parsed.code)
      ? (parsed.code as PaymentErrorCode)
      : codeFromStatus(parsed.statusCode);

  // Para los códigos propios del pago se usa el texto de la interfaz; para
  // VALIDATION_ERROR se conserva el del backend si lo informó.
  const message =
    code === 'VALIDATION_ERROR' && parsed.message !== undefined
      ? parsed.message
      : PAYMENT_ERROR_MESSAGES[code];

  return new PaymentApiError(message, code, parsed.statusCode, false, parsed.fields);
}

function assertPositiveId(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new PaymentApiError(
      `El identificador de ${label} debe ser un entero positivo.`,
      'VALIDATION_ERROR',
      400,
    );
  }
}

function unexpectedResponse(): PaymentApiError {
  return new PaymentApiError(PAYMENT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

/** Extrae el nombre del archivo de `Content-Disposition`; null si no está disponible. */
export function parseContentDispositionFilename(header: unknown): string | null {
  if (typeof header !== 'string') {
    return null;
  }
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1].trim());
    } catch {
      return null;
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1].trim() : null;
}

export const paymentRealService: IPaymentService = {
  async acceptAndPay(requestId, quotationId, body) {
    assertPositiveId(requestId, 'la solicitud');
    assertPositiveId(quotationId, 'la cotización');
    if (
      body.idempotencyKey.trim().length === 0 ||
      body.idempotencyKey.length > MAX_IDEMPOTENCY_KEY_LENGTH
    ) {
      throw new PaymentApiError(
        'La clave de idempotencia es obligatoria y admite hasta 100 caracteres.',
        'VALIDATION_ERROR',
        400,
      );
    }

    try {
      const response = await apiClient.post<AcceptAndPayResponse>(
        `${CLIENT_SERVICE_REQUESTS_PATH}/${requestId}/quotations/${quotationId}/accept-and-pay`,
        { paymentMethodCode: body.paymentMethodCode, idempotencyKey: body.idempotencyKey },
      );
      if (!isAcceptAndPayResponse(response.data)) {
        throw unexpectedResponse();
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },

  async listClientPayments(params) {
    try {
      const response = await apiClient.get<PagedClientPaymentsResponse>(CLIENT_PAYMENTS_BASE_PATH, {
        params: { page: params?.page ?? 0, size: params?.size ?? 10 },
      });
      if (!isPagedClientPayments(response.data)) {
        throw unexpectedResponse();
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },

  async getClientPaymentDetail(paymentId) {
    assertPositiveId(paymentId, 'el pago');
    try {
      const response = await apiClient.get<ClientPaymentDetail>(
        `${CLIENT_PAYMENTS_BASE_PATH}/${paymentId}`,
      );
      if (!isClientPaymentDetail(response.data)) {
        throw unexpectedResponse();
      }
      return response.data;
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },

  async downloadReceiptPdf(paymentId, fallbackFilename) {
    assertPositiveId(paymentId, 'el pago');
    try {
      const response = await apiClient.get<Blob>(`${CLIENT_PAYMENTS_BASE_PATH}/${paymentId}/receipt`, {
        responseType: 'blob',
        headers: { Accept: 'application/pdf' },
      });
      const blob = response.data;
      if (!(blob instanceof Blob) || blob.size === 0) {
        // Evita entregar archivos vacíos o corruptos de 0 bytes.
        throw unexpectedResponse();
      }
      const filename =
        parseContentDispositionFilename(response.headers?.['content-disposition']) ??
        fallbackFilename ??
        `comprobante-${paymentId}.pdf`;
      return { blob, filename };
    } catch (error: unknown) {
      throw await mapError(error);
    }
  },
};

export const paymentService: IPaymentService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true' ? paymentMockService : paymentRealService;
