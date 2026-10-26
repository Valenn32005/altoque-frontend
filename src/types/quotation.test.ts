import { describe, expect, it } from 'vitest';
import {
  isProfessionalQuotationPreview,
  isQuotationResponse,
  isQuotationStatus,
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

  it('valida el resumen del presupuesto propio del detalle', () => {
    const preview = {
      id: 42,
      amount: 15000,
      estimatedMinutes: 120,
      status: 'SENT',
      createdAt: '2026-10-26T18:00:00Z',
    };

    expect(isProfessionalQuotationPreview(preview)).toBe(true);
    expect(isProfessionalQuotationPreview({ ...preview, status: 'X' })).toBe(
      false,
    );
    expect(
      isProfessionalQuotationPreview({ ...preview, estimatedMinutes: 0 }),
    ).toBe(false);
  });

  it('expone mensajes de respaldo por cada código de error', () => {
    expect(Object.keys(QUOTATION_ERROR_MESSAGES)).toHaveLength(9);
    expect(QUOTATION_ERROR_MESSAGES.NOT_QUOTABLE).toBe(
      'Esta solicitud ya no acepta presupuestos.',
    );
    expect(QUOTATION_ERROR_MESSAGES.DUPLICATE).toBe(
      'Ya enviaste un presupuesto para esta solicitud.',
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
