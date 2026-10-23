import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { solicitudServiceReal } from './solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { CreateServiceRequestRequest } from '../types/solicitud';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    put: vi.fn(),
  },
}));

const mockedPost = vi.mocked(apiClient.post);

const BASE_PATH = '/api/v1/clients/me/service-requests';

const createdRequest = {
  id: 5001,
  title: 'Reparación canilla',
  description: 'Pérdida de agua continua',
  tradeCode: 'plomeria',
  tradeName: 'Plomería',
  serviceLocation: 'Palermo, CABA',
  availability: 'Lunes a viernes 9 a 18',
  status: 'OPEN',
  photos: [
    {
      id: 'b1111111-1111-1111-1111-111111111111',
      imageUrl: 'http://localhost:8080/media/foto.jpg',
      displayOrder: 0,
    },
  ],
  createdAt: '2026-10-23T12:00:00Z',
};

const validInput: CreateServiceRequestRequest = {
  title: 'Reparación canilla',
  description: 'Pérdida de agua continua',
  tradeCode: 'plomeria',
  serviceLocation: 'Palermo, CABA',
  availability: 'Lunes a viernes 9 a 18',
  photos: [new File([new Blob(['data'])], 'foto.jpg', { type: 'image/jpeg' })],
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: {
    status: number;
    data: unknown;
  };
  request?: unknown;
}

function buildAxiosError(
  statusCode: number | undefined,
  data?: unknown,
): MockAxiosError {
  const error = new Error('Request failed') as MockAxiosError;
  error.isAxiosError = true;
  if (statusCode !== undefined) {
    error.response = { status: statusCode, data };
  }
  return error;
}

describe('solicitudServiceReal.create', () => {
  beforeEach(() => {
    mockedPost.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('envía los campos y las fotos por multipart y devuelve la solicitud creada', async () => {
    mockedPost.mockResolvedValueOnce({ data: createdRequest, status: 201 });

    const result = await solicitudServiceReal.create(validInput);

    expect(mockedPost).toHaveBeenCalledTimes(1);
    const [path, formData, config] = mockedPost.mock.calls[0];
    expect(path).toBe(BASE_PATH);
    expect(formData).toBeInstanceOf(FormData);
    expect(config).toMatchObject({
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    });

    const sentFormData = formData as FormData;
    expect(sentFormData.get('title')).toBe(validInput.title);
    expect(sentFormData.get('description')).toBe(validInput.description);
    expect(sentFormData.get('service_location')).toBe(validInput.serviceLocation);
    expect(sentFormData.get('availability')).toBe(validInput.availability);
    expect(sentFormData.get('trade_code')).toBe('plomeria');
    expect(sentFormData.getAll('photos')).toHaveLength(1);

    expect(result).toEqual(createdRequest);
  });

  it('omite trade_code cuando no hay oficio seleccionado', async () => {
    mockedPost.mockResolvedValueOnce({ data: { ...createdRequest, tradeCode: null, tradeName: null } });

    await solicitudServiceReal.create({ ...validInput, tradeCode: null });

    const formData = mockedPost.mock.calls[0][1] as FormData;
    expect(formData.get('trade_code')).toBeNull();
  });

  it('traduce un 400 con mensaje del backend', async () => {
    mockedPost.mockRejectedValueOnce(buildAxiosError(400, { message: 'El título es obligatorio' }));

    const error = await solicitudServiceReal.create(validInput).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ServiceRequestApiError);
    expect((error as ServiceRequestApiError).code).toBe('VALIDATION_ERROR');
    expect((error as ServiceRequestApiError).statusCode).toBe(400);
    expect((error as ServiceRequestApiError).message).toBe('El título es obligatorio');
  });

  it.each([
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [413, 'FILE_TOO_LARGE'],
    [415, 'INVALID_FORMAT'],
    [500, 'SERVER_ERROR'],
  ] as const)('mapea %i a %s', async (statusCode, expectedCode) => {
    mockedPost.mockRejectedValueOnce(buildAxiosError(statusCode, { message: 'Error' }));

    const error = await solicitudServiceReal.create(validInput).catch((caught: unknown) => caught);

    expect((error as ServiceRequestApiError).code).toBe(expectedCode);
  });

  it('usa el mensaje de la tabla por defecto cuando el body no trae message', async () => {
    mockedPost.mockRejectedValueOnce(buildAxiosError(403, {}));

    const error = await solicitudServiceReal.create(validInput).catch((caught: unknown) => caught);

    expect((error as ServiceRequestApiError).message).toBe('Esta sección es exclusiva para clientes.');
  });

  it('traduce un error de red a NETWORK_ERROR', async () => {
    const networkError = buildAxiosError(undefined) as MockAxiosError;
    networkError.request = {};
    mockedPost.mockRejectedValueOnce(networkError);

    const error = await solicitudServiceReal.create(validInput).catch((caught: unknown) => caught);

    expect((error as ServiceRequestApiError).code).toBe('NETWORK_ERROR');
    expect((error as ServiceRequestApiError).isNetworkError).toBe(true);
  });
});
