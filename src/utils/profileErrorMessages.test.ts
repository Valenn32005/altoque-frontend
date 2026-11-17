import { describe, expect, it } from 'vitest';
import {
  PROFILE_ERROR_MESSAGES,
  getProfileErrorMessage,
  getProfileErrorStatusCode,
  isSessionExpiredError,
  isUnauthorizedError,
} from './profileErrorMessages';

describe('isSessionExpiredError', () => {
  it('detecta 401 desde statusCode, status o response.status', () => {
    expect(isSessionExpiredError({ statusCode: 401 })).toBe(true);
    expect(isSessionExpiredError({ status: 401 })).toBe(true);
    expect(isSessionExpiredError({ response: { status: 401 } })).toBe(true);
    expect(isUnauthorizedError({ statusCode: 401 })).toBe(true);
  });

  it('retorna false para otros códigos o formas desconocidas', () => {
    expect(isSessionExpiredError({ statusCode: 400 })).toBe(false);
    expect(isSessionExpiredError({ statusCode: 403 })).toBe(false);
    expect(isSessionExpiredError({ statusCode: 404 })).toBe(false);
    expect(isSessionExpiredError({ statusCode: 500 })).toBe(false);
    expect(isSessionExpiredError(null)).toBe(false);
    expect(isSessionExpiredError('error')).toBe(false);
    expect(isSessionExpiredError(new Error('error'))).toBe(false);
  });
});

describe('getProfileErrorStatusCode', () => {
  it('extrae el código de estado numérico de diversas estructuras', () => {
    expect(getProfileErrorStatusCode({ statusCode: 404 })).toBe(404);
    expect(getProfileErrorStatusCode({ status: 403 })).toBe(403);
    expect(getProfileErrorStatusCode({ response: { status: 500 } })).toBe(500);
    expect(getProfileErrorStatusCode({})).toBeUndefined();
    expect(getProfileErrorStatusCode(null)).toBeUndefined();
  });
});

describe('getProfileErrorMessage · Código 400', () => {
  it('usa el mensaje del servidor cuando está disponible en apiError o response.data', () => {
    const errorWithApiError = {
      statusCode: 400,
      apiError: { message: 'El nombre no puede superar los 255 caracteres' },
    };
    expect(getProfileErrorMessage(errorWithApiError)).toBe(
      'El nombre no puede superar los 255 caracteres',
    );

    const errorWithResponseData = {
      response: {
        status: 400,
        data: { message: 'Formato de teléfono inválido' },
      },
    };
    expect(getProfileErrorMessage(errorWithResponseData)).toBe(
      'Formato de teléfono inválido',
    );

    const plainErrorWithMessage = {
      statusCode: 400,
      message: 'La URL no es válida',
    };
    expect(getProfileErrorMessage(plainErrorWithMessage)).toBe('La URL no es válida');
  });

  it('usa el mensaje de validación genérico si no hay mensaje específico', () => {
    expect(getProfileErrorMessage({ statusCode: 400 })).toBe(
      PROFILE_ERROR_MESSAGES.genericValidation,
    );
    expect(getProfileErrorMessage({ statusCode: 400, message: '' })).toBe(
      PROFILE_ERROR_MESSAGES.genericValidation,
    );
    expect(
      getProfileErrorMessage({
        statusCode: 400,
        message: 'Request failed with status code 400',
      }),
    ).toBe(PROFILE_ERROR_MESSAGES.genericValidation);
  });
});

describe('getProfileErrorMessage · Código 401', () => {
  it('devuelve mensaje de sesión expirada sin importar el contexto', () => {
    const error401 = { statusCode: 401, message: 'Token JWT expirado en backend' };

    expect(getProfileErrorMessage(error401, 'profile')).toBe(
      PROFILE_ERROR_MESSAGES.sessionExpired,
    );
    expect(getProfileErrorMessage(error401, 'document-view')).toBe(
      PROFILE_ERROR_MESSAGES.sessionExpired,
    );
    expect(getProfileErrorMessage(error401, 'document-upload')).toBe(
      PROFILE_ERROR_MESSAGES.sessionExpired,
    );
  });
});

describe('getProfileErrorMessage · Código 403', () => {
  it('devuelve mensaje de permisos en contexto profile y document-view', () => {
    const error403 = { statusCode: 403, message: 'Internal security access denied' };

    expect(getProfileErrorMessage(error403, 'profile')).toBe(
      PROFILE_ERROR_MESSAGES.forbidden,
    );
    expect(getProfileErrorMessage(error403, 'document-view')).toBe(
      PROFILE_ERROR_MESSAGES.forbidden,
    );
  });

  it('devuelve credencial no disponible o no encontrada en contexto document-upload (FR-019 / Escenario 3)', () => {
    const error403 = {
      statusCode: 403,
      message: 'Professional does not own credential',
    };

    expect(getProfileErrorMessage(error403, 'document-upload')).toBe(
      PROFILE_ERROR_MESSAGES.credentialUnavailableOrNotFound,
    );
    // Verifica que no se filtre el detalle del servidor
    expect(getProfileErrorMessage(error403, 'document-upload')).not.toContain(
      'Professional does not own credential',
    );
  });
});

describe('getProfileErrorMessage · Código 404', () => {
  it('devuelve Perfil no encontrado en contexto profile', () => {
    const error404 = { statusCode: 404, message: 'Client profile not found in database' };

    expect(getProfileErrorMessage(error404, 'profile')).toBe(
      PROFILE_ERROR_MESSAGES.profileNotFound,
    );
    // Verifica no filtración de detalles internos
    expect(getProfileErrorMessage(error404, 'profile')).not.toContain('database');
  });

  it('devuelve El documento no está disponible en contexto document-view', () => {
    const error404 = { statusCode: 404, message: 'S3 blob key missing' };

    expect(getProfileErrorMessage(error404, 'document-view')).toBe(
      PROFILE_ERROR_MESSAGES.documentNotFound,
    );
    expect(getProfileErrorMessage(error404, 'document-view')).not.toContain('S3');
  });

  it('devuelve Credencial no disponible o no encontrada en contexto document-upload', () => {
    const error404 = { statusCode: 404, message: 'Credential ID not found' };

    expect(getProfileErrorMessage(error404, 'document-upload')).toBe(
      PROFILE_ERROR_MESSAGES.credentialUnavailableOrNotFound,
    );
    expect(getProfileErrorMessage(error404, 'document-upload')).not.toContain('ID');
  });
});

describe('getProfileErrorMessage · Códigos 413 y 415', () => {
  it('mapea 413 a límite de 5 MB excedido', () => {
    expect(getProfileErrorMessage({ statusCode: 413 })).toBe(
      PROFILE_ERROR_MESSAGES.fileTooLarge,
    );
  });

  it('mapea 415 a formato no permitido', () => {
    expect(getProfileErrorMessage({ statusCode: 415 })).toBe(
      PROFILE_ERROR_MESSAGES.unsupportedMediaType,
    );
  });
});

describe('getProfileErrorMessage · Fallos de red, 5xx y errores desconocidos', () => {
  it('mapea fallos de red con flag isNetworkError, código ERR_NETWORK o error Axios sin respuesta', () => {
    expect(getProfileErrorMessage({ isNetworkError: true })).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage({ code: 'ERR_NETWORK' })).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(
      getProfileErrorMessage({
        isAxiosError: true,
        request: {},
        response: undefined,
      }),
    ).toBe(PROFILE_ERROR_MESSAGES.networkOrServerError);
  });

  it('mapea errores 5xx (500, 502, 503) al mensaje de contingencia', () => {
    expect(getProfileErrorMessage({ statusCode: 500 })).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage({ statusCode: 502 })).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage({ statusCode: 503 })).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
  });

  it('mapea formas no reconocidas (string, null, Error común) al mensaje de contingencia', () => {
    expect(getProfileErrorMessage('Error inesperado')).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage(null)).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage(undefined)).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage(new Error('Fallo general'))).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
    expect(getProfileErrorMessage({})).toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
  });
});

describe('getProfileErrorMessage — 409 de límite de plan (US 30)', () => {
  it('devuelve el message del backend tal cual', () => {
    const message = 'El Plan Pro permite un máximo de 4 oficios activos.';
    expect(getProfileErrorMessage({ status: 409, message })).toBe(message);
  });

  it('no cae al mensaje de red aunque falte el message', () => {
    expect(getProfileErrorMessage({ status: 409 })).not.toBe(
      PROFILE_ERROR_MESSAGES.networkOrServerError,
    );
  });
});
