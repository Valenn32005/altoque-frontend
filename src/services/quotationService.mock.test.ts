import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { quotationMockService } from './quotationService.mock';
import {
  getQuotationMockScenario,
  setQuotationMockScenario,
} from '../utils/quotationMockScenario';
import {
  QUOTATION_ERROR_MESSAGES,
  QuotationApiError,
} from '../types/quotation';

const payload = {
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
};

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

describe('quotationMockService (US 4B)', () => {
  beforeEach(() => {
    quotationMockService.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('devuelve una cotización SENT y la recuerda para detectar duplicados', async () => {
    setQuotationMockScenario('success');

    const created = await quotationMockService.submit(2003, payload);

    expect(created).toMatchObject({
      serviceRequestId: 2003,
      amount: 15000,
      estimatedMinutes: 120,
      note: 'Materiales incluidos',
      status: 'SENT',
    });
    expect(created.id).toBeGreaterThan(0);
    expect(created.createdAt).toMatch(/T.*Z$/);

    const duplicate = await getRejectedError(
      quotationMockService.submit(2003, payload)
    );
    expect(duplicate.code).toBe('DUPLICATE');
    expect(duplicate.statusCode).toBe(409);
  });

  it('omite la nota cuando viene vacía', async () => {
    setQuotationMockScenario('success');

    const created = await quotationMockService.submit(2003, {
      amount: 1000,
      estimatedMinutes: 30,
      note: '   ',
    });

    expect(created.note).toBeNull();
  });

  it('valida el identificador y el payload', async () => {
    setQuotationMockScenario('success');

    const invalidId = await getRejectedError(
      quotationMockService.submit(0, payload)
    );
    expect(invalidId.code).toBe('VALIDATION_ERROR');

    const invalidAmount = await getRejectedError(
      quotationMockService.submit(2003, { amount: 0, estimatedMinutes: 30 })
    );
    expect(invalidAmount.message).toBe('El costo debe ser mayor a cero');

    const invalidMinutes = await getRejectedError(
      quotationMockService.submit(2003, { amount: 100, estimatedMinutes: 0 })
    );
    expect(invalidMinutes.message).toBe(
      'El tiempo estimado debe ser mayor a cero'
    );
  });

  it.each([
    ['validation', 'VALIDATION_ERROR', 400, 'El costo debe ser mayor a cero'],
    [
      'not-quotable',
      'NOT_QUOTABLE',
      409,
      'La solicitud ya no acepta nuevas cotizaciones.',
    ],
    [
      'duplicate',
      'DUPLICATE',
      409,
      'Ya existe una cotización tuya para esta solicitud.',
    ],
    [
      'not-found',
      'NOT_FOUND',
      404,
      'La solicitud no existe o no está disponible para tu perfil.',
    ],
    [
      'server-error',
      'SERVER_ERROR',
      500,
      QUOTATION_ERROR_MESSAGES.SERVER_ERROR,
    ],
  ] as const)(
    'el escenario %s produce %s',
    async (scenario, code, statusCode, message) => {
      setQuotationMockScenario(scenario);

      const error = await getRejectedError(
        quotationMockService.submit(2003, payload)
      );

      expect(error.code).toBe(code);
      expect(error.statusCode).toBe(statusCode);
      expect(error.message).toBe(message);
    }
  );

  it('el escenario de red produce NETWORK_ERROR', async () => {
    setQuotationMockScenario('network-error');

    const error = await getRejectedError(
      quotationMockService.submit(2003, payload)
    );

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.isNetworkError).toBe(true);
  });

  it('el escenario de sesión vencida produce 401 y restaura el escenario', async () => {
    vi.useFakeTimers();
    setQuotationMockScenario('expired-session');

    const error = await getRejectedError(
      quotationMockService.submit(2003, payload)
    );

    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.statusCode).toBe(401);
    expect(getQuotationMockScenario()).toBe('expired-session');

    vi.runAllTimers();
    expect(getQuotationMockScenario()).toBe('success');
  });

  it('lista la cotización enviada con su distancia congelada', async () => {
    setQuotationMockScenario('success');
    await quotationMockService.submit(2003, payload);

    const summaries = await quotationMockService.listForRequest(2003);

    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({
      amount: 15000,
      estimatedMinutes: 120,
      distanceKm: 2.4,
      status: 'SENT',
    });
    expect(summaries[0]?.professionalName).toBe('Profesional de prueba');
  });

  it('devuelve una lista vacía si la solicitud no tiene cotizaciones', async () => {
    await expect(quotationMockService.listForRequest(2003)).resolves.toEqual(
      []
    );
  });

  describe('US 08: listForRequest y getServiceRequestQuotations para Cliente', () => {
    it('retorna las 3 cotizaciones para solicitud 1042 ordenadas por precio asc', async () => {
      const items = await quotationMockService.listForRequest(1042, {
        sortBy: 'PRICE_ASC',
      });
      expect(items).toHaveLength(3);
      expect(items[0].professionalName).toBe('Valeria Ortiz');
      expect(items[0].amount).toBe(178000);
      expect(items[1].amount).toBe(185000);
      expect(items[2].amount).toBe(210000);
    });

    it('ordena cotizaciones por mejor calificacion', async () => {
      const items = await quotationMockService.listForRequest(1042, {
        sortBy: 'RATING_DESC',
      });
      expect(items[0].averageRating).toBe(4.9);
      expect(items[1].averageRating).toBe(4.7);
      expect(items[2].averageRating).toBe(4.4);
    });

    it('retorna la solicitud contextual completa en getServiceRequestQuotations', async () => {
      const result =
        await quotationMockService.getServiceRequestQuotations(1042);
      expect(result.serviceRequest.id).toBe(1042);
      expect(result.serviceRequest.title).toBe(
        'Instalación de aire acondicionado split'
      );
      expect(result.quotations).toHaveLength(3);
    });

    it('retorna lista vacia para solicitud sin cotizaciones 9999', async () => {
      const items = await quotationMockService.listForRequest(9999);
      expect(items).toEqual([]);
    });
  });

  it('reset limpia las cotizaciones y el escenario', async () => {
    setQuotationMockScenario('success');
    await quotationMockService.submit(2003, payload);

    quotationMockService.reset();
    setQuotationMockScenario('success');

    const created = await quotationMockService.submit(2003, payload);
    expect(created.id).toBe(1);
  });

  describe('listMyQuotations y getMyQuotationDetail (US 23)', () => {
    it('retorna la lista paginada de cotizaciones mock ordenadas desc', async () => {
      const result = await quotationMockService.listMyQuotations();
      expect(result.content.length).toBeGreaterThanOrEqual(4);
      expect(result.totalElements).toBeGreaterThanOrEqual(4);
      expect(result.page).toBe(0);
      expect(result.content[0].client.fullName).toBeDefined();
    });

    it('filtra cotizaciones mock por estado', async () => {
      const accepted = await quotationMockService.listMyQuotations({
        status: 'ACCEPTED',
      });
      expect(accepted.content.every((q) => q.status === 'ACCEPTED')).toBe(true);
      expect(accepted.content.length).toBe(1);

      const sent = await quotationMockService.listMyQuotations({
        status: 'SENT',
      });
      expect(sent.content.every((q) => q.status === 'SENT')).toBe(true);
    });

    it('retorna el detalle completo de una cotización mock por id', async () => {
      const detail = await quotationMockService.getMyQuotationDetail(101);
      expect(detail.id).toBe(101);
      expect(detail.serviceRequest.title).toBeDefined();
      expect(detail.note).toBeDefined();
    });

    it('lanza NOT_FOUND si la cotización no existe', async () => {
      await expect(
        quotationMockService.getMyQuotationDetail(9999)
      ).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });
  });

  describe('getMyQuotationForRequest (anti-duplicado US-4B)', () => {
    it('encuentra la cotización SENT sembrada para su solicitud', async () => {
      const preview = await quotationMockService.getMyQuotationForRequest(201);

      expect(preview).toEqual({
        id: 101,
        amount: 18500,
        estimatedMinutes: 90,
        distanceKm: 3.2,
        status: 'SENT',
        createdAt: expect.any(String),
      });
    });

    it('encuentra la cotización recién enviada para esa solicitud', async () => {
      setQuotationMockScenario('success');
      await quotationMockService.submit(2003, payload);

      const preview = await quotationMockService.getMyQuotationForRequest(2003);

      expect(preview).toMatchObject({
        amount: 15000,
        estimatedMinutes: 120,
        status: 'SENT',
      });
      expect(preview?.id).toBeGreaterThan(0);
    });

    it('devuelve null si no hay cotización SENT para la solicitud', async () => {
      const preview = await quotationMockService.getMyQuotationForRequest(9999);
      expect(preview).toBeNull();
    });

    it('no devuelve cotizaciones REJECTED de la solicitud sembrada', async () => {
      const preview = await quotationMockService.getMyQuotationForRequest(203);
      expect(preview).toBeNull();
    });

    it('lanza VALIDATION_ERROR con id inválido', async () => {
      await expect(
        quotationMockService.getMyQuotationForRequest(0)
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });
  });
});
