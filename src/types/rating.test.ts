import { describe, expect, it } from 'vitest';
import {
  RATING_ERROR_MESSAGES,
  RatingApiError,
  toRatingApiError,
  toRatingUiError,
} from './rating';

describe('rating types (US 6/7/25)', () => {
  it('mapea los errores del backend con mensaje directo', () => {
    const axiosError = {
      response: {
        status: 409,
        data: {
          timestamp: '2026-01-01T00:00:00Z',
          status: 409,
          error: 'Conflict',
          message: 'Ya calificaste este servicio.',
          path: '/api/v1/clients/me/service-requests/1/review',
        },
      },
    };

    const error = toRatingApiError(axiosError);

    expect(error).toBeInstanceOf(RatingApiError);
    expect(error.code).toBe('DUPLICATE');
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe('Ya calificaste este servicio.');
  });

  it('mapea los errores de validación de jakarta al mensaje del campo', () => {
    const axiosError = {
      response: {
        status: 400,
        data: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          fields: [
            { field: 'rating', message: 'La calificación debe estar entre 1 y 5 estrellas.' },
          ],
        },
      },
    };

    const error = toRatingApiError(axiosError);

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('La calificación debe estar entre 1 y 5 estrellas.');
  });

  it('distingue el 409 de servicio no cerrado del 409 por duplicado', () => {
    const notClosed = toRatingApiError({
      response: {
        status: 409,
        data: {
          message:
            'El servicio todavía no puede calificarse: falta confirmar la finalización del trabajo.',
        },
      },
    });
    expect(notClosed.code).toBe('NOT_REVIEWABLE');
  });

  it('usa el mensaje genérico del código cuando el backend no informa detalle', () => {
    const error = toRatingApiError({ response: { status: 403, data: {} } });
    expect(error.message).toBe(RATING_ERROR_MESSAGES.FORBIDDEN);

    const network = toRatingApiError(new Error('Network Error'));
    expect(network.code).toBe('UNKNOWN');
  });

  it('toRatingUiError expone código, mensaje y statusCode', () => {
    const uiError = toRatingUiError({
      response: { status: 404, data: { message: 'La solicitud no existe.' } },
    });
    expect(uiError).toEqual({
      code: 'NOT_FOUND',
      message: 'La solicitud no existe.',
      statusCode: 404,
    });
  });
});
