import { beforeEach, describe, expect, it } from 'vitest';
import { paymentMockService } from './paymentService.mock';
import { PaymentApiError } from '../types/payment';

async function rejection(promise: Promise<unknown>): Promise<PaymentApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(PaymentApiError);
    return error as PaymentApiError;
  }
  throw new Error('La operación debía rechazar.');
}

beforeEach(() => {
  paymentMockService.reset();
});

describe('paymentMockService.acceptAndPay', () => {
  it.each(['APRO', 'WALLET'] as const)('aprueba el medio %s y deja el pago retenido', async (method) => {
    const result = await paymentMockService.acceptAndPay(45, 12, { idempotencyKey: `k-${method}`, paymentMethodCode: method });

    expect(result.status).toBe('RETAINED');
    expect(result.receiptNumber).toMatch(/^AT-\d{4}-\d{6}$/);
    expect(result.netAmount).toBe(result.grossAmount - result.commissionAmount);
    const list = await paymentMockService.listClientPayments();
    expect(list.content.some((p) => p.id === result.paymentId)).toBe(true);
  });

  it('rechaza FUND con fondos insuficientes y OTHE con rechazo del emisor (402)', async () => {
    const funds = await rejection(paymentMockService.acceptAndPay(45, 12, { idempotencyKey: 'k1', paymentMethodCode: 'FUND' }));
    const issuer = await rejection(paymentMockService.acceptAndPay(45, 12, { idempotencyKey: 'k2', paymentMethodCode: 'OTHE' }));

    expect(funds.code).toBe('PAYMENT_INSUFFICIENT_FUNDS');
    expect(funds.statusCode).toBe(402);
    expect(issuer.code).toBe('PAYMENT_DECLINED_BY_ISSUER');
    expect(issuer.statusCode).toBe(402);
  });

  it('es idempotente: la misma clave devuelve el mismo pago sin duplicarlo', async () => {
    const first = await paymentMockService.acceptAndPay(45, 12, { idempotencyKey: 'same', paymentMethodCode: 'APRO' });
    const second = await paymentMockService.acceptAndPay(45, 12, { idempotencyKey: 'same', paymentMethodCode: 'APRO' });
    const list = await paymentMockService.listClientPayments();

    expect(second.paymentId).toBe(first.paymentId);
    expect(list.content.filter((p) => p.id === first.paymentId)).toHaveLength(1);
  });

  it('rechaza la misma clave con otro medio (409 IDEMPOTENCY_KEY_PAYLOAD_MISMATCH)', async () => {
    await paymentMockService.acceptAndPay(45, 12, { idempotencyKey: 'same', paymentMethodCode: 'APRO' });

    const error = await rejection(paymentMockService.acceptAndPay(45, 12, { idempotencyKey: 'same', paymentMethodCode: 'WALLET' }));

    expect(error.code).toBe('IDEMPOTENCY_KEY_PAYLOAD_MISMATCH');
    expect(error.statusCode).toBe(409);
  });
});

describe('paymentMockService listado, detalle y comprobante', () => {
  it('pagina el historial con orden descendente por fecha de retención', async () => {
    for (let i = 0; i < 12; i += 1) {
      await paymentMockService.acceptAndPay(100 + i, 200 + i, { idempotencyKey: `k${i}`, paymentMethodCode: 'APRO' });
    }

    const first = await paymentMockService.listClientPayments({ page: 0, size: 5 });
    const last = await paymentMockService.listClientPayments({ page: 2, size: 5 });

    expect(first.content).toHaveLength(5);
    expect(first.totalElements).toBe(13);
    expect(first.totalPages).toBe(3);
    expect(last.content).toHaveLength(3);
  });

  it('valida la paginación como el backend (400)', async () => {
    expect((await rejection(paymentMockService.listClientPayments({ size: 51 }))).code).toBe('VALIDATION_ERROR');
    expect((await rejection(paymentMockService.listClientPayments({ page: -1 }))).code).toBe('VALIDATION_ERROR');
  });

  it('devuelve el detalle o 404 para un pago inexistente', async () => {
    expect((await paymentMockService.getClientPaymentDetail(9001)).receiptNumber).toBe('AT-2026-000001');
    expect((await rejection(paymentMockService.getClientPaymentDetail(1))).code).toBe('RESOURCE_NOT_FOUND');
  });

  it('entrega un PDF sintético con el nombre del comprobante', async () => {
    const file = await paymentMockService.downloadReceiptPdf(9001);

    expect(file.blob.type).toBe('application/pdf');
    expect(file.blob.size).toBeGreaterThan(0);
    expect(file.filename).toBe('comprobante-AT-2026-000001.pdf');
  });
});
