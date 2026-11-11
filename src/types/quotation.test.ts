import { describe, expect, it } from 'vitest';
import {
  isPagedProfessionalQuotationSummary,
  isProfessionalQuotationDetail,
  isProfessionalQuotationPreview,
  isProfessionalQuotationSummary,
  isQuotationResponse,
  isQuotationStatus,
  isQuotationSummary,
  isQuotationSummaryList,
  isServiceRequestQuotationsResponse,
  QUOTATION_ERROR_MESSAGES,
  QuotationApiError,
  toQuotationUiError,
} from './quotation';

const response = {
  id: 42,
  serviceRequestId: 2003,
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
} as const;

describe('tipos de cotización (US 4B)', () => {
  it('reconoce los estados válidos y rechaza otros valores', () => {
    expect(isQuotationStatus('SENT')).toBe(true);
    expect(isQuotationStatus('ACCEPTED')).toBe(true);
    expect(isQuotationStatus('REJECTED')).toBe(true);
    expect(isQuotationStatus('CANCELLED')).toBe(true);
    expect(isQuotationStatus('PENDING')).toBe(false);
    expect(isQuotationStatus(null)).toBe(false);
    expect(isQuotationStatus(1)).toBe(false);
  });

  it('valida una respuesta de cotización completa', () => {
    expect(isQuotationResponse(response)).toBe(true);
    expect(isQuotationResponse({ ...response, distanceKm: null })).toBe(true);
    expect(isQuotationResponse({ ...response, note: null })).toBe(true);
    expect(isQuotationResponse({ ...response, note: undefined })).toBe(true);
  });

  it('rechaza respuestas incompletas o con tipos inválidos', () => {
    expect(isQuotationResponse(null)).toBe(false);
    expect(isQuotationResponse({ ...response, id: '42' })).toBe(false);
    expect(
      isQuotationResponse({ ...response, estimatedMinutes: 120.5 }),
    ).toBe(false);
    expect(isQuotationResponse({ ...response, status: 'OTHER' })).toBe(false);
    expect(isQuotationResponse({ ...response, distanceKm: '2.4' })).toBe(false);
    expect(isQuotationResponse({ ...response, amount: Number.NaN })).toBe(false);
  });

  describe('tipos de mis cotizaciones (US 23)', () => {
    const summary = {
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
    } as const;

    const detail = {
      ...summary,
      note: 'Incluye mano de obra',
      distanceKm: 4.5,
      updatedAt: '2026-10-31T12:30:00Z',
      serviceRequest: {
        id: 45,
        title: 'Reparación cocina',
        description: 'Pérdida de agua bajo mesada',
        status: 'IN_QUOTATION',
        serviceLocation: 'Palermo, CABA',
        serviceAddressNormalized: 'Av. Corrientes 1234, CABA',
        createdAt: '2026-10-31T10:00:00Z',
      },
      client: {
        id: 12,
        fullName: 'Juan Pérez',
        email: 'juan@example.com',
        phone: '+5491112345678',
        profilePhotoUrl: null,
        locationZone: 'Palermo, CABA',
      },
    } as const;

    it('valida un ProfessionalQuotationSummary válido', () => {
      expect(isProfessionalQuotationSummary(summary)).toBe(true);
      expect(isProfessionalQuotationSummary({ ...summary, amount: '15000' })).toBe(false);
      expect(isProfessionalQuotationSummary({ ...summary, serviceRequest: null })).toBe(false);
      // El backend informa COMPLETED para una cotización aceptada cuyo trabajo ya terminó.
      expect(isProfessionalQuotationSummary({ ...summary, status: 'COMPLETED' })).toBe(true);
      expect(isProfessionalQuotationSummary({ ...summary, status: 'FINALIZADA' })).toBe(false);
    });

    it('valida una lista paginada PagedProfessionalQuotationSummary', () => {
      const paged = {
        content: [summary],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
        hasNext: false,
      };
      expect(isPagedProfessionalQuotationSummary(paged)).toBe(true);
      expect(isPagedProfessionalQuotationSummary({ ...paged, content: [{ invalid: true }] })).toBe(false);
    });

    it('valida un ProfessionalQuotationDetail válido', () => {
      expect(isProfessionalQuotationDetail(detail)).toBe(true);
      expect(isProfessionalQuotationDetail({ ...detail, note: null, distanceKm: null })).toBe(true);
      expect(isProfessionalQuotationDetail({ ...detail, serviceRequest: { id: 45 } })).toBe(false);
      for (const status of ['ACCEPTED', 'REJECTED', 'CANCELLED'] as const) {
        expect(isProfessionalQuotationDetail({ ...detail, status })).toBe(true);
      }
    });

    it('acepta un cliente sin zona, teléfono ni foto (por ejemplo, registrado con Google)', () => {
      const clientWithoutProfile = {
        ...detail.client,
        phone: null,
        profilePhotoUrl: null,
        locationZone: null,
      };
      expect(isProfessionalQuotationDetail({ ...detail, client: clientWithoutProfile })).toBe(true);

      const clientWithoutZoneField: Record<string, unknown> = { ...clientWithoutProfile };
      delete clientWithoutZoneField.locationZone;
      expect(isProfessionalQuotationDetail({ ...detail, client: clientWithoutZoneField })).toBe(true);
    });
  });

  it('valida el resumen de la cotización propia del detalle', () => {
    const preview = {
      id: 42,
      amount: 15000,
      estimatedMinutes: 120,
      status: 'SENT',
      createdAt: '2026-10-26T18:00:00Z',
    };

    expect(isProfessionalQuotationPreview(preview)).toBe(true);
    expect(
      isProfessionalQuotationPreview({ ...preview, distanceKm: 2.4 }),
    ).toBe(true);
    expect(
      isProfessionalQuotationPreview({ ...preview, distanceKm: null }),
    ).toBe(true);
    expect(
      isProfessionalQuotationPreview({ ...preview, distanceKm: '2.4' }),
    ).toBe(false);
    expect(isProfessionalQuotationPreview({ ...preview, status: 'X' })).toBe(
      false,
    );
    expect(
      isProfessionalQuotationPreview({ ...preview, estimatedMinutes: 0 }),
    ).toBe(false);
  });

  it('valida el resumen de cotización recibida por el cliente', () => {
    const summary = {
      id: 101,
      professionalId: '00000000-0000-0000-0000-000000000042',
      professionalName: 'Juan García',
      professionalImageUrl: null,
      amount: 45000,
      estimatedMinutes: 180,
      note: 'Materiales incluidos',
      distanceKm: 3.2,
      status: 'SENT',
      createdAt: '2026-10-26T18:00:00Z',
    };

    expect(isQuotationSummary(summary)).toBe(true);
    expect(isQuotationSummary({ ...summary, distanceKm: null })).toBe(true);
    expect(
      isQuotationSummary({ ...summary, averageRating: 4.8, totalReviews: 12 }),
    ).toBe(true);
    expect(isQuotationSummaryList([summary])).toBe(true);
    expect(isQuotationSummaryList([])).toBe(true);
    expect(isQuotationSummaryList([{ ...summary, distanceKm: '3.2' }])).toBe(
      false,
    );
    expect(isQuotationSummary({ ...summary, professionalId: '' })).toBe(false);

    const fullResponse = {
      serviceRequest: {
        id: 1042,
        title: 'Instalación de aire acondicionado split',
        description: 'Split 3000 frigorías',
        status: 'OPEN',
        serviceLocation: 'Palermo, CABA',
        createdAt: '2026-11-01T14:30:00Z',
      },
      quotations: [
        {
          ...summary,
          averageRating: 4.9,
          totalReviews: 62,
        },
      ],
    };
    expect(isServiceRequestQuotationsResponse(fullResponse)).toBe(true);
    expect(isServiceRequestQuotationsResponse({ ...fullResponse, serviceRequest: null })).toBe(false);
    expect(isServiceRequestQuotationsResponse({ ...fullResponse, quotations: 'not-an-array' })).toBe(false);
  });

  it('expone mensajes de respaldo por cada código de error', () => {
    expect(Object.keys(QUOTATION_ERROR_MESSAGES)).toHaveLength(11);
    expect(QUOTATION_ERROR_MESSAGES.NOT_QUOTABLE).toBe(
      'Esta solicitud ya no acepta cotizaciones.',
    );
    expect(QUOTATION_ERROR_MESSAGES.DUPLICATE).toBe(
      'Ya enviaste una cotización para esta solicitud.',
    );
  });

  it('convierte errores de API y errores desconocidos al modelo de UI', () => {
    expect(
      toQuotationUiError(
        new QuotationApiError('Duplicado', 'DUPLICATE', 409),
      ),
    ).toEqual({ code: 'DUPLICATE', message: 'Duplicado', statusCode: 409 });

    expect(toQuotationUiError(new Error('Falla inesperada'))).toEqual({
      code: 'UNKNOWN',
      message: 'Falla inesperada',
    });

    expect(toQuotationUiError('texto')).toEqual({
      code: 'UNKNOWN',
      message: QUOTATION_ERROR_MESSAGES.UNKNOWN,
    });
  });
});
