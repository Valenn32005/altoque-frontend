/**
 * Mock en memoria de IPaymentService para desarrollo local offline y tests (Principio V).
 * Simula la pasarela por código de medio: APRO y WALLET aprueban, FUND y OTHE rechazan.
 * Replica la idempotencia del backend: la misma clave devuelve el mismo resultado.
 */
import type { IPaymentService, PaymentListParams } from './paymentService';
import {
  PAYMENT_ERROR_MESSAGES,
  PaymentApiError,
  type AcceptAndPayRequest,
  type AcceptAndPayResponse,
  type ClientPaymentDetail,
  type ClientPaymentSummary,
  type PagedClientPaymentsResponse,
  type PaymentErrorCode,
} from '../types/payment';

export interface IPaymentMockService extends IPaymentService {
  /** Restaura los pagos y las claves de idempotencia en memoria. */
  reset(): void;
  /** Reemplaza los pagos en memoria (útil para tests). */
  setPayments(payments: readonly ClientPaymentDetail[]): void;
}

/** Monto de la cotización simulada (en el backend sale de la cotización, nunca del cliente). */
const MOCK_QUOTATION_AMOUNT = 15000;
const MOCK_COMMISSION_RATE = 0.1;

export const INITIAL_MOCK_PAYMENTS: readonly ClientPaymentDetail[] = [
  {
    id: 9001,
    serviceRequestId: 12,
    serviceRequestTitle: 'Instalación de aire acondicionado split',
    quotationId: 101,
    professionalId: 7,
    professionalName: 'Carlos Electricista',
    grossAmount: 18500,
    commissionAmount: 1850,
    netAmount: 16650,
    status: 'RETAINED',
    paymentMethodCode: 'APRO',
    receiptNumber: 'AT-2026-000001',
    hasOpenDispute: false,
    retainedAt: '2026-11-08T13:00:00Z',
    serviceCompletedAt: null,
    releaseDueAt: null,
    creditedAt: null,
  },
];

function reject(code: PaymentErrorCode, statusCode: number): never {
  throw new PaymentApiError(PAYMENT_ERROR_MESSAGES[code], code, statusCode);
}

function toSummary(detail: ClientPaymentDetail): ClientPaymentSummary {
  return {
    id: detail.id,
    serviceRequestId: detail.serviceRequestId,
    serviceRequestTitle: detail.serviceRequestTitle,
    professionalId: detail.professionalId,
    professionalName: detail.professionalName,
    grossAmount: detail.grossAmount,
    status: detail.status,
    receiptNumber: detail.receiptNumber,
    retainedAt: detail.retainedAt,
  };
}

class PaymentMockServiceImpl implements IPaymentMockService {
  private payments: ClientPaymentDetail[] = [...INITIAL_MOCK_PAYMENTS];
  private readonly attempts = new Map<string, { methodCode: string; response: AcceptAndPayResponse }>();
  private nextId = 9002;

  reset(): void {
    this.payments = [...INITIAL_MOCK_PAYMENTS];
    this.attempts.clear();
    this.nextId = 9002;
  }

  setPayments(payments: readonly ClientPaymentDetail[]): void {
    this.payments = [...payments];
  }

  async acceptAndPay(
    requestId: number,
    quotationId: number,
    body: AcceptAndPayRequest,
  ): Promise<AcceptAndPayResponse> {
    const previous = this.attempts.get(body.idempotencyKey);
    if (previous) {
      if (previous.methodCode !== body.paymentMethodCode) {
        reject('IDEMPOTENCY_KEY_PAYLOAD_MISMATCH', 409);
      }
      return previous.response;
    }

    if (body.paymentMethodCode === 'FUND') {
      reject('PAYMENT_INSUFFICIENT_FUNDS', 402);
    }
    if (body.paymentMethodCode === 'OTHE') {
      reject('PAYMENT_DECLINED_BY_ISSUER', 402);
    }

    const id = this.nextId++;
    const commissionAmount = Math.round(MOCK_QUOTATION_AMOUNT * MOCK_COMMISSION_RATE * 100) / 100;
    const response: AcceptAndPayResponse = {
      paymentId: id,
      serviceRequestId: requestId,
      quotationId,
      status: 'RETAINED',
      grossAmount: MOCK_QUOTATION_AMOUNT,
      commissionAmount,
      netAmount: MOCK_QUOTATION_AMOUNT - commissionAmount,
      receiptNumber: `AT-2026-${String(id).padStart(6, '0')}`,
      conversationId: id,
      retainedAt: new Date().toISOString(),
    };

    this.payments = [
      {
        id,
        serviceRequestId: requestId,
        serviceRequestTitle: `Solicitud #${requestId}`,
        quotationId,
        professionalId: 7,
        professionalName: 'Profesional simulado',
        grossAmount: response.grossAmount,
        commissionAmount: response.commissionAmount,
        netAmount: response.netAmount,
        status: 'RETAINED',
        paymentMethodCode: body.paymentMethodCode,
        receiptNumber: response.receiptNumber,
        hasOpenDispute: false,
        retainedAt: response.retainedAt,
        serviceCompletedAt: null,
        releaseDueAt: null,
        creditedAt: null,
      },
      ...this.payments,
    ];
    this.attempts.set(body.idempotencyKey, { methodCode: body.paymentMethodCode, response });
    return response;
  }

  async listClientPayments(params?: PaymentListParams): Promise<PagedClientPaymentsResponse> {
    const page = params?.page ?? 0;
    const size = params?.size ?? 10;
    if (!Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > 50) {
      reject('VALIDATION_ERROR', 400);
    }

    const ordered = [...this.payments].sort((a, b) => b.retainedAt.localeCompare(a.retainedAt));
    const start = page * size;
    return {
      content: ordered.slice(start, start + size).map(toSummary),
      page,
      size,
      totalElements: ordered.length,
      totalPages: Math.ceil(ordered.length / size),
    };
  }

  async getClientPaymentDetail(paymentId: number): Promise<ClientPaymentDetail> {
    const found = this.payments.find((payment) => payment.id === paymentId);
    if (!found) {
      reject('RESOURCE_NOT_FOUND', 404);
    }
    return found;
  }

  async downloadReceiptPdf(paymentId: number, fallbackFilename?: string) {
    const found = await this.getClientPaymentDetail(paymentId);
    return {
      blob: new Blob([`%PDF-1.4 comprobante simulado ${found.receiptNumber}`], {
        type: 'application/pdf',
      }),
      filename: fallbackFilename ?? `comprobante-${found.receiptNumber}.pdf`,
    };
  }
}

export const paymentMockService: IPaymentMockService = new PaymentMockServiceImpl();
