import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { portfolioServiceReal } from './portfolioService';
import { PortfolioApiError } from '../types/portfolio';
import type { PortfolioErrorCode, UpdatePortfolioItemRequest } from '../types/portfolio';
import type { PortfolioItem } from '../types/professional';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    put: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);
const mockedPatch = vi.mocked(apiClient.patch);
const mockedDelete = vi.mocked(apiClient.delete);
const mockedPut = vi.mocked(apiClient.put);

const BASE_PATH = '/api/v1/professionals/me/portfolio';
const validId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const secondValidId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

const portfolioItem: PortfolioItem = {
  id: validId,
  title: 'Instalación de caldera',
  description: 'Trabajo realizado en una vivienda.',
  imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
  displayOrder: 0,
};

const secondPortfolioItem: PortfolioItem = {
  id: secondValidId,
  title: null,
  description: null,
  imageUrl: 'https://cdn.altoque.com/portfolio/bano.jpg',
  displayOrder: 1,
};

const updatePayload: UpdatePortfolioItemRequest = {
  title: 'Título actualizado',
  description: null,
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: {
    status: number;
    data: unknown;
  };
  request?: unknown;
}

function createAxiosError(status?: number, data?: unknown, isNetwork = false): MockAxiosError {
  const error = new Error('Axios error') as MockAxiosError;
  error.isAxiosError = true;

  if (status !== undefined) {
    error.response = { status, data };
  } else if (isNetwork) {
    error.request = {};
  }

  return error;
}

async function getRejectedError(promise: Promise<unknown>): Promise<PortfolioApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(PortfolioApiError);
    return error as PortfolioApiError;
  }

  throw new Error('La operación debía rechazar.');
}

describe('portfolioServiceReal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista el portfolio desde el endpoint autenticado', async () => {
    mockedGet.mockResolvedValueOnce({ data: [portfolioItem] });

    await expect(portfolioServiceReal.list()).resolves.toEqual([portfolioItem]);
    expect(mockedGet).toHaveBeenCalledWith(BASE_PATH);
  });

  it('crea una foto con FormData, header multipart y timeout de 60 segundos', async () => {
    const file = new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' });
    mockedPost.mockResolvedValueOnce({ data: portfolioItem });

    const result = await portfolioServiceReal.create({
      file,
      title: 'Título de la foto',
      description: 'Descripción de la foto',
    });

    expect(result).toEqual(portfolioItem);
    expect(mockedPost).toHaveBeenCalledWith(BASE_PATH, expect.any(FormData), {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    });

    const formData = mockedPost.mock.calls[0]?.[1];

    expect(formData).toBeInstanceOf(FormData);
    if (formData instanceof FormData) {
      expect(formData.get('file')).toBe(file);
      expect(formData.get('title')).toBe('Título de la foto');
      expect(formData.get('description')).toBe('Descripción de la foto');
    }
  });

  it('omite title y description nulos al crear una foto', async () => {
    const file = new File(['contenido'], 'foto.png', { type: 'image/png' });
    mockedPost.mockResolvedValueOnce({ data: portfolioItem });

    await portfolioServiceReal.create({ file, title: null, description: null });

    const formData = mockedPost.mock.calls[0]?.[1];

    expect(formData).toBeInstanceOf(FormData);
    if (formData instanceof FormData) {
      expect(formData.get('file')).toBe(file);
      expect(formData.get('title')).toBeNull();
      expect(formData.get('description')).toBeNull();
    }
  });

  it('actualiza una foto con el payload recibido', async () => {
    mockedPatch.mockResolvedValueOnce({ data: portfolioItem });

    await expect(portfolioServiceReal.update(validId, updatePayload)).resolves.toEqual(
      portfolioItem,
    );
    expect(mockedPatch).toHaveBeenCalledWith(`${BASE_PATH}/${validId}`, updatePayload);
  });

  it('elimina una foto por su ID', async () => {
    mockedDelete.mockResolvedValueOnce({ data: undefined });

    await expect(portfolioServiceReal.remove(validId)).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith(`${BASE_PATH}/${validId}`);
  });

  it('reordena las fotos con el listado completo de IDs', async () => {
    const itemIds = [secondPortfolioItem.id, portfolioItem.id];
    mockedPut.mockResolvedValueOnce({ data: [secondPortfolioItem, portfolioItem] });

    await expect(portfolioServiceReal.reorder(itemIds)).resolves.toEqual([
      secondPortfolioItem,
      portfolioItem,
    ]);
    expect(mockedPut).toHaveBeenCalledWith(`${BASE_PATH}/order`, { itemIds });
  });

  it('rechaza update y remove con un ID inválido sin llamar a la API', async () => {
    const updateError = await getRejectedError(
      portfolioServiceReal.update('no-es-un-uuid', updatePayload),
    );
    const removeError = await getRejectedError(portfolioServiceReal.remove('no-es-un-uuid'));

    expect(updateError).toMatchObject({
      code: 'VALIDATION_ERROR',
      isNetworkError: false,
    });
    expect(removeError).toMatchObject({
      code: 'VALIDATION_ERROR',
      isNetworkError: false,
    });
    expect(mockedPatch).not.toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('rechaza reorder con IDs inválidos o duplicados sin llamar a la API', async () => {
    const invalidIdError = await getRejectedError(portfolioServiceReal.reorder(['no-es-un-uuid']));
    const duplicateError = await getRejectedError(
      portfolioServiceReal.reorder([validId, validId]),
    );

    expect(invalidIdError).toMatchObject({
      code: 'VALIDATION_ERROR',
      isNetworkError: false,
    });
    expect(duplicateError).toMatchObject({
      code: 'VALIDATION_ERROR',
      isNetworkError: false,
    });
    expect(mockedPut).not.toHaveBeenCalled();
  });

  const httpErrorCases: ReadonlyArray<readonly [number, PortfolioErrorCode]> = [
    [400, 'VALIDATION_ERROR'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'LIMIT_REACHED'],
    [413, 'FILE_TOO_LARGE'],
    [415, 'INVALID_FORMAT'],
    [500, 'SERVER_ERROR'],
  ];

  for (const [status, code] of httpErrorCases) {
    it(`mapea HTTP ${status} a ${code} priorizando el mensaje del body`, async () => {
      mockedGet.mockRejectedValueOnce(
        createAxiosError(status, { message: `Mensaje del backend ${status}` }),
      );

      const error = await getRejectedError(portfolioServiceReal.list());

      expect(error).toMatchObject({
        code,
        statusCode: status,
        isNetworkError: false,
        message: `Mensaje del backend ${status}`,
      });
    });
  }

  const fallbackCases: ReadonlyArray<readonly [number, PortfolioErrorCode, string]> = [
    [400, 'VALIDATION_ERROR', 'Error en la solicitud.'],
    [401, 'UNAUTHORIZED', 'Sesión no válida. Iniciá sesión nuevamente.'],
    [403, 'FORBIDDEN', 'Esta sección es exclusiva para profesionales.'],
    [404, 'NOT_FOUND', 'El recurso solicitado no existe.'],
    [409, 'LIMIT_REACHED', 'Ya alcanzaste el límite de 5 fotos.'],
    [413, 'FILE_TOO_LARGE', 'El archivo supera los 5 MB.'],
    [415, 'INVALID_FORMAT', 'Formato no válido. Solo JPG, JPEG o PNG.'],
    [500, 'SERVER_ERROR', 'Ocurrió un error en el servidor.'],
    [418, 'UNKNOWN', 'Ocurrió un error inesperado.'],
  ];

  for (const [status, code, message] of fallbackCases) {
    it(`usa el mensaje por defecto para HTTP ${status} sin body`, async () => {
      mockedGet.mockRejectedValueOnce(createAxiosError(status, {}));

      const error = await getRejectedError(portfolioServiceReal.list());

      expect(error).toMatchObject({
        code,
        statusCode: status,
        isNetworkError: false,
        message,
      });
    });
  }

  it('mapea un error sin response a NETWORK_ERROR', async () => {
    mockedGet.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));

    const error = await getRejectedError(portfolioServiceReal.list());

    expect(error).toMatchObject({
      code: 'NETWORK_ERROR',
      statusCode: undefined,
      isNetworkError: true,
      message: 'No se pudo conectar con el servidor.',
    });
  });

  it('mapea un error inesperado a UNKNOWN', async () => {
    mockedGet.mockRejectedValueOnce(new Error('Fallo inesperado'));

    const error = await getRejectedError(portfolioServiceReal.list());

    expect(error).toMatchObject({
      code: 'UNKNOWN',
      isNetworkError: false,
      message: 'Fallo inesperado',
    });
  });
});

describe('selección de portfolioService', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('usa el mock cuando VITE_ENABLE_MOCK_API es true', async () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    vi.resetModules();

    const [{ portfolioService }, { portfolioMockService }] = await Promise.all([
      import('./portfolioService'),
      import('./portfolioService.mock'),
    ]);

    expect(portfolioService).toBe(portfolioMockService);
  });

  it('usa el servicio real cuando VITE_ENABLE_MOCK_API no es true', async () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
    vi.resetModules();

    const { portfolioService, portfolioServiceReal: selectedRealService } = await import(
      './portfolioService'
    );

    expect(portfolioService).toBe(selectedRealService);
  });
});
