import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { solicitudServiceReal } from './solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { CreateServiceRequestRequest, UpdateServiceRequestRequest } from '../types/solicitud';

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
  preferredDaysOfWeek: ['MONDAY', 'SATURDAY'],
  preferredHours: [9, 10],
  preferredTimeSlots: ['MORNING'],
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
    // US 4B (V116): disponibilidad semanal estructurada como CSV.
    expect(sentFormData.get('preferred_days_of_week')).toBe('MONDAY,SATURDAY');
    expect(sentFormData.get('preferred_time_slot')).toBe('MORNING');
    expect(sentFormData.get('preferred_hours')).toBe('9,10');
    expect(sentFormData.has('preferred_date')).toBe(false); // la fecha legada ya no viaja
    expect(sentFormData.getAll('photos')).toHaveLength(1);

    expect(result).toEqual(createdRequest);
  });

  it('envía is_urgent=true solo en solicitudes urgentes y tipa notifiedProfessionalsCount', async () => {
    mockedPost.mockResolvedValueOnce({
      data: { ...createdRequest, isUrgent: true, notifiedProfessionalsCount: 3 },
      status: 201,
    });

    const result = await solicitudServiceReal.create({
      ...validInput,
      isUrgent: true,
      availability: 'Lo antes posible',
      preferredDaysOfWeek: [],
      preferredHours: undefined,
      preferredTimeSlots: undefined,
    });

    const formData = mockedPost.mock.calls[0][1] as FormData;
    expect(formData.get('is_urgent')).toBe('true');
    expect(formData.get('availability')).toBe('Lo antes posible');
    expect(formData.has('preferred_days_of_week')).toBe(false);
    expect(formData.has('preferred_time_slot')).toBe(false);
    expect(formData.has('preferred_hours')).toBe(false);
    expect(result.notifiedProfessionalsCount).toBe(3);
  });

  it('no envía is_urgent en una solicitud convencional', async () => {
    mockedPost.mockResolvedValueOnce({ data: createdRequest, status: 201 });

    await solicitudServiceReal.create(validInput);

    const formData = mockedPost.mock.calls[0][1] as FormData;
    expect(formData.has('is_urgent')).toBe(false);
  });

  it('omite preferred_hours cuando la franja va completa', async () => {
    mockedPost.mockResolvedValueOnce({ data: createdRequest, status: 201 });

    await solicitudServiceReal.create({ ...validInput, preferredHours: undefined });

    const formData = mockedPost.mock.calls[0][1] as FormData;
    expect(formData.get('preferred_days_of_week')).toBe('MONDAY,SATURDAY');
    expect(formData.get('preferred_time_slot')).toBe('MORNING');
    expect(formData.get('preferred_hours')).toBeNull();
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

describe('solicitudServiceReal.listMy / getMy / update (US 17)', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPatch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('listMy pide el endpoint propio y devuelve el listado', async () => {
    mockedGet.mockResolvedValueOnce({ data: [createdRequest], status: 200 });

    const result = await solicitudServiceReal.listMy();

    expect(mockedGet).toHaveBeenCalledWith(BASE_PATH);
    expect(result).toEqual([createdRequest]);
  });

  it('getMy pide el detalle por id', async () => {
    mockedGet.mockResolvedValueOnce({ data: createdRequest, status: 200 });

    const result = await solicitudServiceReal.getMy(5001);

    expect(mockedGet).toHaveBeenCalledWith(`${BASE_PATH}/5001`);
    expect(result).toEqual(createdRequest);
  });

  it('US 37 (FR-015): update no envía is_urgent y conserva la urgencia existente', async () => {
    mockedPatch.mockResolvedValueOnce({ data: { ...createdRequest, isUrgent: true }, status: 200 });

    await solicitudServiceReal.update(5001, {
      title: 'Título editado',
      description: 'Descripción editada',
      tradeCode: null,
      serviceLocation: 'Palermo, CABA',
      availability: 'Lo antes posible',
      photos: null,
    });

    const formData = mockedPatch.mock.calls[0][1] as FormData;
    expect(formData.has('is_urgent')).toBe(false);
  });

  it('update con photos null conserva: no agrega el campo photos al multipart', async () => {
    const input: UpdateServiceRequestRequest = {
      title: 'Nuevo título',
      description: 'Nueva descripción',
      tradeCode: null,
      serviceLocation: 'Nueva ubicación',
      availability: 'Nueva disponibilidad',
      photos: null,
    };
    mockedPatch.mockResolvedValueOnce({ data: createdRequest, status: 200 });

    const result = await solicitudServiceReal.update(5001, input);

    expect(mockedPatch).toHaveBeenCalledTimes(1);
    const [path, formData, config] = mockedPatch.mock.calls[0];
    expect(path).toBe(`${BASE_PATH}/5001`);
    expect(formData).toBeInstanceOf(FormData);
    expect(config).toMatchObject({
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    });

    const sentFormData = formData as FormData;
    expect(sentFormData.get('title')).toBe('Nuevo título');
    expect(sentFormData.get('description')).toBe('Nueva descripción');
    expect(sentFormData.get('service_location')).toBe('Nueva ubicación');
    expect(sentFormData.get('availability')).toBe('Nueva disponibilidad');
    expect(sentFormData.has('photos')).toBe(false);
    expect(sentFormData.has('trade_code')).toBe(false);
    expect(result).toEqual(createdRequest);
  });

  it('update con lista de fotos reemplaza: agrega cada archivo al multipart', async () => {
    const files = [
      new File([new Blob(['a'])], 'foto-1.jpg', { type: 'image/jpeg' }),
      new File([new Blob(['b'])], 'foto-2.png', { type: 'image/png' }),
    ];
    mockedPatch.mockResolvedValueOnce({ data: createdRequest, status: 200 });

    await solicitudServiceReal.update(5001, {
      title: 'Nuevo título',
      description: 'Nueva descripción',
      tradeCode: 'plomeria',
      serviceLocation: 'Nueva ubicación',
      availability: 'Nueva disponibilidad',
      photos: files,
    });

    const formData = mockedPatch.mock.calls[0][1] as FormData;
    expect(formData.getAll('photos')).toHaveLength(2);
    expect(formData.get('trade_code')).toBe('plomeria');
  });

  it('update mapea 409 a CONFLICT con el mensaje del backend', async () => {
    mockedPatch.mockRejectedValueOnce(
      buildAxiosError(409, {
        message: 'La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede editarse.',
      }),
    );

    const error = await solicitudServiceReal
      .update(5001, {
        title: 'T',
        description: 'D',
        tradeCode: null,
        serviceLocation: 'U',
        availability: 'A',
        photos: null,
      })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ServiceRequestApiError);
    expect((error as ServiceRequestApiError).code).toBe('CONFLICT');
    expect((error as ServiceRequestApiError).statusCode).toBe(409);
    expect((error as ServiceRequestApiError).message).toContain('cotización aceptada');
  });

  it('US 13: getMy conserva paymentId del detalle (número o null) y no lo pierde', async () => {
    mockedGet.mockResolvedValueOnce({ data: { ...createdRequest, status: 'HIRED', paymentId: 101 } });
    expect((await solicitudServiceReal.getMy(5001)).paymentId).toBe(101);

    mockedGet.mockResolvedValueOnce({ data: { ...createdRequest, paymentId: null } });
    expect((await solicitudServiceReal.getMy(5001)).paymentId).toBeNull();

    mockedGet.mockResolvedValueOnce({ data: createdRequest });
    expect((await solicitudServiceReal.getMy(5001)).paymentId).toBeUndefined();
  });

  it('getMy mapea 404 a NOT_FOUND', async () => {
    mockedGet.mockRejectedValueOnce(buildAxiosError(404, {}));

    const error = await solicitudServiceReal.getMy(9999).catch((caught: unknown) => caught);

    expect((error as ServiceRequestApiError).code).toBe('NOT_FOUND');
  });

  describe('US 12 - confirmation code and claims', () => {
    it('getConfirmationCode obtiene el código de confirmación exitosamente', async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          requestId: 12,
          confirmationCode: '739124',
          status: 'HIRED',
        },
      });

      const response = await solicitudServiceReal.getConfirmationCode(12);

      expect(mockedGet).toHaveBeenCalledWith('/api/v1/clients/me/service-requests/12/confirmation-code');
      expect(response.confirmationCode).toBe('739124');
      expect(response.status).toBe('HIRED');
    });

    it('initiateClaim despacha la disconformidad con motivo y devuelve respuesta exitosa', async () => {
      mockedPost.mockResolvedValueOnce({
        data: {
          requestId: 12,
          claimInitiated: true,
          message: 'Reclamo registrado',
        },
      });

      const response = await solicitudServiceReal.initiateClaim(12, 'No estoy conforme con el trabajo');

      expect(mockedPost).toHaveBeenCalledWith(
        '/api/v1/clients/me/service-requests/12/initiate-claim',
        { reason: 'No estoy conforme con el trabajo' },
        { headers: { 'Content-Type': 'application/json' } },
      );
      expect(response.claimInitiated).toBe(true);
    });
  });
});
