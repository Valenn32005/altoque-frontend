import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { portfolioServiceReal } from './portfolioService';
import { PortfolioApiError } from '../types/portfolio';
import type { PortfolioErrorCode, UpdatePortfolioWorkRequest } from '../types/portfolio';
import type { PortfolioWork } from '../types/professional';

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
const photoId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

const portfolioWork: PortfolioWork = {
  id: validId,
  title: 'Instalación de caldera',
  description: 'Trabajo realizado en una vivienda.',
  displayOrder: 0,
  photos: [
    {
      id: photoId,
      imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
      displayOrder: 0,
    },
  ],
};

const secondPortfolioWork: PortfolioWork = {
  id: secondValidId,
  title: null,
  description: null,
  displayOrder: 1,
  photos: [],
};

const updatePayload: UpdatePortfolioWorkRequest = {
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

  it('lista los trabajos desde el endpoint autenticado', async () => {
    mockedGet.mockResolvedValueOnce({ data: [portfolioWork] });

    await expect(portfolioServiceReal.list()).resolves.toEqual([portfolioWork]);
    expect(mockedGet).toHaveBeenCalledWith(BASE_PATH);
  });

  it('crea un trabajo con todas sus fotos en FormData, header multipart y timeout de 60 segundos', async () => {
    const firstFile = new File(['contenido-1'], 'foto-1.jpg', { type: 'image/jpeg' });
    const secondFile = new File(['contenido-2'], 'foto-2.jpg', { type: 'image/jpeg' });
    mockedPost.mockResolvedValueOnce({ data: portfolioWork });

    const result = await portfolioServiceReal.create({
      files: [firstFile, secondFile],
      title: 'Título del trabajo',
      description: 'Descripción del trabajo',
    });

    expect(result).toEqual(portfolioWork);
    expect(mockedPost).toHaveBeenCalledWith(BASE_PATH, expect.any(FormData), {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    });

    const formData = mockedPost.mock.calls[0]?.[1];

    expect(formData).toBeInstanceOf(FormData);
    if (formData instanceof FormData) {
      expect(formData.getAll('files')).toEqual([firstFile, secondFile]);
      expect(formData.get('title')).toBe('Título del trabajo');
      expect(formData.get('description')).toBe('Descripción del trabajo');
    }
  });

  it('omite title y description nulos al crear un trabajo', async () => {
    const file = new File(['contenido'], 'foto.png', { type: 'image/png' });
    mockedPost.mockResolvedValueOnce({ data: portfolioWork });

    await portfolioServiceReal.create({ files: [file], title: null, description: null });

    const formData = mockedPost.mock.calls[0]?.[1];

    expect(formData).toBeInstanceOf(FormData);
    if (formData instanceof FormData) {
      expect(formData.getAll('files')).toEqual([file]);
      expect(formData.get('title')).toBeNull();
      expect(formData.get('description')).toBeNull();
    }
  });

  it('agrega una foto a un trabajo con multipart', async () => {
    const file = new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' });
    mockedPost.mockResolvedValueOnce({ data: portfolioWork });

    await expect(portfolioServiceReal.addPhoto(validId, { file })).resolves.toEqual(
      portfolioWork,
    );
    expect(mockedPost).toHaveBeenCalledWith(
      `${BASE_PATH}/${validId}/photos`,
      expect.any(FormData),
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000,
      },
    );

    const formData = mockedPost.mock.calls[0]?.[1];
    if (formData instanceof FormData) {
      expect(formData.get('file')).toBe(file);
    }
  });

  it('actualiza un trabajo con el payload recibido', async () => {
    mockedPatch.mockResolvedValueOnce({ data: portfolioWork });

    await expect(portfolioServiceReal.update(validId, updatePayload)).resolves.toEqual(
      portfolioWork,
    );
    expect(mockedPatch).toHaveBeenCalledWith(`${BASE_PATH}/${validId}`, updatePayload);
  });

  it('elimina un trabajo por su ID', async () => {
    mockedDelete.mockResolvedValueOnce({ data: undefined });

    await expect(portfolioServiceReal.remove(validId)).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith(`${BASE_PATH}/${validId}`);
  });

  it('elimina una foto de un trabajo por sus IDs', async () => {
    mockedDelete.mockResolvedValueOnce({ data: undefined });

    await expect(portfolioServiceReal.removePhoto(validId, photoId)).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith(
      `${BASE_PATH}/${validId}/photos/${photoId}`,
    );
  });

  it('reordena los trabajos con el listado completo de IDs', async () => {
    const itemIds = [secondPortfolioWork.id, portfolioWork.id];
    mockedPut.mockResolvedValueOnce({ data: [secondPortfolioWork, portfolioWork] });

    await expect(portfolioServiceReal.reorder(itemIds)).resolves.toEqual([
      secondPortfolioWork,
      portfolioWork,
    ]);
    expect(mockedPut).toHaveBeenCalledWith(`${BASE_PATH}/order`, { itemIds });
  });

  it('reordena las fotos de un trabajo con el listado completo de IDs', async () => {
    const photoIds = [photoId];
    mockedPut.mockResolvedValueOnce({ data: portfolioWork });

    await expect(portfolioServiceReal.reorderPhotos(validId, photoIds)).resolves.toEqual(
      portfolioWork,
    );
    expect(mockedPut).toHaveBeenCalledWith(`${BASE_PATH}/${validId}/photos/order`, {
      photoIds,
    });
  });

  it('rechaza update, remove y addPhoto con un ID inválido sin llamar a la API', async () => {
    const updateError = await getRejectedError(
      portfolioServiceReal.update('no-es-un-uuid', updatePayload),
    );
    const removeError = await getRejectedError(portfolioServiceReal.remove('no-es-un-uuid'));
    const addPhotoError = await getRejectedError(
      portfolioServiceReal.addPhoto('no-es-un-uuid', {
        file: new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' }),
      }),
    );
    const removePhotoError = await getRejectedError(
      portfolioServiceReal.removePhoto('no-es-un-uuid', photoId),
    );

    expect(updateError).toMatchObject({ code: 'VALIDATION_ERROR', isNetworkError: false });
    expect(removeError).toMatchObject({ code: 'VALIDATION_ERROR', isNetworkError: false });
    expect(addPhotoError).toMatchObject({ code: 'VALIDATION_ERROR', isNetworkError: false });
    expect(removePhotoError).toMatchObject({ code: 'VALIDATION_ERROR', isNetworkError: false });
    expect(mockedPatch).not.toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('rechaza reorder con IDs inválidos o duplicados sin llamar a la API', async () => {
    const invalidIdError = await getRejectedError(portfolioServiceReal.reorder(['no-es-un-uuid']));
    const duplicateError = await getRejectedError(
      portfolioServiceReal.reorder([validId, validId]),
    );

    expect(invalidIdError).toMatchObject({ code: 'VALIDATION_ERROR', isNetworkError: false });
    expect(duplicateError).toMatchObject({ code: 'VALIDATION_ERROR', isNetworkError: false });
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
    [409, 'LIMIT_REACHED', 'Ya alcanzaste el límite de 4 trabajos o 5 fotos por trabajo.'],
    [413, 'FILE_TOO_LARGE', 'El archivo supera los 5 MB.'],
    [415, 'INVALID_FORMAT', 'Formato no válido. Solo JPG, JPEG, PNG o WEBP.'],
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
