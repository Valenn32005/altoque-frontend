import { StrictMode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import { quotationService } from '../services/quotationService';
import type { ProfessionalServiceRequestDetail } from '../types/professionalSolicitud';
import { ProfessionalSolicitudApiError } from '../types/professionalSolicitud';
import type {
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationSummary,
} from '../types/quotation';
import {
  SOLICITUD_NOT_AVAILABLE_MESSAGE,
  useProfessionalSolicitudDetail,
} from './useProfessionalSolicitudDetail';

const mockLogout = vi.fn();

vi.mock('./useAuth', () => ({
  useAuth: () => ({ logout: mockLogout }),
}));

vi.mock('../services/professionalSolicitudService', () => ({
  PROFESSIONAL_REQUESTS_PAGE_SIZE: 20,
  professionalSolicitudService: {
    list: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listMyQuotations: vi.fn(),
    getMyQuotationForRequest: vi.fn(),
  },
}));

const mockedGetById = vi.mocked(professionalSolicitudService.getById);
const mockedListMyQuotations = vi.mocked(quotationService.listMyQuotations);
const mockedGetMyQuotationForRequest = vi.mocked(
  quotationService.getMyQuotationForRequest
);

function quotationPage(
  content: readonly ProfessionalQuotationSummary[]
): PagedProfessionalQuotationSummary {
  return {
    content,
    page: 0,
    size: 100,
    totalElements: content.length,
    totalPages: content.length > 0 ? 1 : 0,
    isLast: true,
    hasNext: false,
  };
}

function acceptedQuotation(
  serviceRequestId: number,
  serviceRequestStatus: string
): ProfessionalQuotationSummary {
  return {
    id: 900 + serviceRequestId,
    amount: 22000,
    estimatedMinutes: 90,
    status: 'ACCEPTED',
    createdAt: '2026-10-24T12:00:00Z',
    serviceRequest: {
      id: serviceRequestId,
      title: `Solicitud ${serviceRequestId}`,
      status: serviceRequestStatus,
    },
    client: {
      id: 99,
      fullName: 'Cliente',
      profilePhotoUrl: null,
    },
  };
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, resolve, reject };
}

function createDetail(
  id: number,
  overrides: Partial<ProfessionalServiceRequestDetail> = {}
): ProfessionalServiceRequestDetail {
  return {
    id,
    title: `Solicitud ${id}`,
    description: `Descripción ${id}`,
    tradeCode: 'PLOMERIA',
    tradeName: 'Plomería',
    serviceLocation: 'Caballito',
    distanceKm: 2.4,
    status: 'OPEN',
    createdAt: '2026-10-24T12:00:00Z',
    clientId: 99,
    availability: 'Mañanas',
    photos: [],
    ...overrides,
  };
}

function apiError(
  message: string,
  code:
    | 'VALIDATION_ERROR'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'COVERAGE_NOT_CONFIGURED'
    | 'NETWORK_ERROR'
    | 'SERVER_ERROR'
    | 'UNKNOWN',
  statusCode?: number
): ProfessionalSolicitudApiError {
  return new ProfessionalSolicitudApiError(message, code, statusCode);
}

describe('useProfessionalSolicitudDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedListMyQuotations.mockResolvedValue(quotationPage([]));
    mockedGetMyQuotationForRequest.mockResolvedValue(null);
  });

  it('carga la solicitud y expone el estado loading', async () => {
    const deferred = createDeferred<ProfessionalServiceRequestDetail>();
    mockedGetById.mockReturnValueOnce(deferred.promise);

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    expect(result.current.status).toBe('loading');
    expect(result.current.solicitud).toBeNull();
    expect(mockedGetById).toHaveBeenCalledWith(7);

    await act(async () => {
      deferred.resolve(createDetail(7));
      await deferred.promise;
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.solicitud?.id).toBe(7);
    expect(result.current.error).toBeNull();
  });

  it('con id null queda en idle, no llama al servicio y retry es no-op', async () => {
    const { result } = renderHook(() => useProfessionalSolicitudDetail(null));

    expect(result.current.status).toBe('idle');
    expect(result.current.solicitud).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mockedGetById).not.toHaveBeenCalled();

    act(() => {
      result.current.retry();
    });

    expect(mockedGetById).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('un 404 pasa a not-found con el mensaje fijo y sin reintento', async () => {
    mockedGetById.mockRejectedValueOnce(
      apiError('No existe', 'NOT_FOUND', 404)
    );

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('not-found');
    });

    expect(result.current.error?.message).toBe(SOLICITUD_NOT_AVAILABLE_MESSAGE);
    expect(result.current.error?.code).toBe('NOT_FOUND');
    expect(result.current.solicitud).toBeNull();

    act(() => {
      result.current.retry();
    });

    expect(mockedGetById).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('not-found');
  });

  it('un 404 con cotización aceptada de un trabajo HIRED pasa a active-work', async () => {
    mockedGetById.mockRejectedValueOnce(
      apiError('No disponible', 'NOT_FOUND', 404)
    );
    mockedListMyQuotations.mockResolvedValueOnce(
      quotationPage([acceptedQuotation(7, 'HIRED')])
    );

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('active-work');
    });

    expect(mockedListMyQuotations).toHaveBeenCalledWith({
      status: 'ACCEPTED',
      page: 0,
      size: 100,
    });
    expect(result.current.solicitud).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('un 403 con trabajo IN_PROGRESS también pasa a active-work', async () => {
    mockedGetById.mockRejectedValueOnce(
      apiError('Prohibido', 'FORBIDDEN', 403)
    );
    mockedListMyQuotations.mockResolvedValueOnce(
      quotationPage([acceptedQuotation(7, 'IN_PROGRESS')])
    );

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('active-work');
    });

    expect(result.current.solicitud).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('un 404 sin trabajo activo asociado se mantiene en not-found', async () => {
    mockedGetById.mockRejectedValueOnce(
      apiError('No existe', 'NOT_FOUND', 404)
    );
    mockedListMyQuotations.mockResolvedValueOnce(
      quotationPage([acceptedQuotation(99, 'HIRED')])
    );

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('not-found');
    });

    expect(result.current.error?.code).toBe('NOT_FOUND');
  });

  it('un 401 cierra sesión una sola vez y queda terminal', async () => {
    const deferred = createDeferred<ProfessionalServiceRequestDetail>();
    mockedGetById.mockReturnValueOnce(deferred.promise);

    const { result, rerender } = renderHook(
      ({ id }: { id: number | null }) => useProfessionalSolicitudDetail(id),
      { initialProps: { id: 7 } }
    );

    await act(async () => {
      deferred.reject(apiError('Sesión vencida', 'UNAUTHORIZED', 401));
      await deferred.promise.catch(() => undefined);
    });

    await waitFor(() => {
      expect(result.current.status).toBe('unauthorized');
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
    expect(result.current.solicitud).toBeNull();

    act(() => {
      result.current.retry();
    });

    rerender({ id: 8 });

    expect(mockedGetById).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('unauthorized');
  });

  it('un 500 pasa a error con el mensaje del backend y permite reintentar', async () => {
    mockedGetById
      .mockRejectedValueOnce(apiError('Falla interna', 'SERVER_ERROR', 500))
      .mockResolvedValueOnce(createDetail(7));

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.error?.message).toBe('Falla interna');
    expect(result.current.error?.code).toBe('SERVER_ERROR');

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(mockedGetById).toHaveBeenCalledTimes(2);
    expect(result.current.solicitud?.id).toBe(7);
  });

  it('un error de red pasa a error y permite reintentar', async () => {
    mockedGetById
      .mockRejectedValueOnce(
        new ProfessionalSolicitudApiError(
          'No se pudo conectar con el servidor.',
          'NETWORK_ERROR',
          undefined,
          true
        )
      )
      .mockResolvedValueOnce(createDetail(7));

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error?.code).toBe('NETWORK_ERROR');

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
  });

  it.each([
    ['VALIDATION_ERROR', 400],
    ['FORBIDDEN', 403],
    ['COVERAGE_NOT_CONFIGURED', 409],
  ] as const)(
    '%s (%i) pasa a error con su mensaje',
    async (code, statusCode) => {
      mockedGetById.mockRejectedValueOnce(
        apiError(`Mensaje ${code}`, code, statusCode)
      );

      const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

      await waitFor(() => {
        expect(result.current.status).toBe('error');
      });

      expect(result.current.error?.code).toBe(code);
      expect(result.current.error?.message).toBe(`Mensaje ${code}`);
      expect(result.current.solicitud).toBeNull();
    }
  );

  it('retry no hace nada en success', async () => {
    mockedGetById.mockResolvedValue(createDetail(7));

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.retry();
    });

    expect(mockedGetById).toHaveBeenCalledTimes(1);
  });

  it('refresh vuelve a pedir el detalle sin pasar por loading aunque esté en success', async () => {
    mockedGetById.mockResolvedValue(createDetail(7, { hasQuotation: true }));

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.refresh();
    });

    expect(result.current.status).toBe('success');
    await waitFor(() => {
      expect(mockedGetById).toHaveBeenCalledTimes(2);
    });
    expect(result.current.solicitud?.hasQuotation).toBe(true);
  });

  it('al cambiar de id gana la última respuesta y descarta la anterior', async () => {
    const first = createDeferred<ProfessionalServiceRequestDetail>();
    const second = createDeferred<ProfessionalServiceRequestDetail>();
    mockedGetById
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook(
      ({ id }: { id: number | null }) => useProfessionalSolicitudDetail(id),
      { initialProps: { id: 7 } }
    );

    rerender({ id: 8 });

    expect(mockedGetById).toHaveBeenLastCalledWith(8);

    await act(async () => {
      second.resolve(createDetail(8));
      await second.promise;
    });

    await waitFor(() => {
      expect(result.current.solicitud?.id).toBe(8);
    });

    await act(async () => {
      first.resolve(createDetail(7));
      await first.promise;
    });

    expect(result.current.solicitud?.id).toBe(8);
    expect(result.current.status).toBe('success');
  });

  it('pasar de id válido a null reinicia el estado y descarta la respuesta en vuelo', async () => {
    const deferred = createDeferred<ProfessionalServiceRequestDetail>();
    mockedGetById.mockReturnValueOnce(deferred.promise);

    const { result, rerender } = renderHook(
      ({ id }: { id: number | null }) => useProfessionalSolicitudDetail(id),
      { initialProps: { id: 7 } as { id: number | null } }
    );

    rerender({ id: null });

    expect(result.current.status).toBe('idle');

    await act(async () => {
      deferred.resolve(createDetail(7));
      await deferred.promise;
    });

    expect(result.current.status).toBe('idle');
    expect(result.current.solicitud).toBeNull();
  });

  it('no actualiza estado después de desmontarse', async () => {
    const deferred = createDeferred<ProfessionalServiceRequestDetail>();
    mockedGetById.mockReturnValueOnce(deferred.promise);
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const { unmount } = renderHook(() => useProfessionalSolicitudDetail(7));

    unmount();

    await act(async () => {
      deferred.resolve(createDetail(7));
      await deferred.promise;
    });

    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it('funciona al montarse dentro de React.StrictMode', async () => {
    mockedGetById.mockResolvedValue(createDetail(7));

    const { result } = renderHook(() => useProfessionalSolicitudDetail(7), {
      wrapper: StrictMode,
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.solicitud?.id).toBe(7);
    expect(result.current.error).toBeNull();
  });

  describe('anti-duplicado: cotización propia previa (US-4B)', () => {
    it('enriquece el detalle con la cotización SENT propia cuando el backend no la informa', async () => {
      mockedGetById.mockResolvedValue(createDetail(7));
      mockedGetMyQuotationForRequest.mockResolvedValue({
        id: 901,
        amount: 23500,
        estimatedMinutes: 75,
        distanceKm: 3.1,
        status: 'SENT',
        createdAt: '2026-11-01T12:00:00Z',
      });

      const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

      await waitFor(() => {
        expect(result.current.status).toBe('success');
      });

      expect(mockedGetMyQuotationForRequest).toHaveBeenCalledWith(7);
      expect(result.current.solicitud?.hasQuotation).toBe(true);
      expect(result.current.solicitud?.myQuotation?.id).toBe(901);
      expect(result.current.solicitud?.myQuotation?.amount).toBe(23500);
    });

    it('mantiene el detalle original cuando no hay cotización SENT propia', async () => {
      mockedGetById.mockResolvedValue(createDetail(7));
      mockedGetMyQuotationForRequest.mockResolvedValue(null);

      const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

      await waitFor(() => {
        expect(result.current.status).toBe('success');
      });

      expect(result.current.solicitud).toEqual(createDetail(7));
    });

    it('no consulta el fallback cuando el backend ya informa hasQuotation', async () => {
      mockedGetById.mockResolvedValue(createDetail(7, { hasQuotation: true }));

      const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

      await waitFor(() => {
        expect(result.current.status).toBe('success');
      });

      expect(mockedGetMyQuotationForRequest).not.toHaveBeenCalled();
      expect(result.current.solicitud?.hasQuotation).toBe(true);
    });

    it('no consulta el fallback cuando el backend ya informa myQuotation', async () => {
      mockedGetById.mockResolvedValue(
        createDetail(7, {
          myQuotation: {
            id: 901,
            amount: 23500,
            estimatedMinutes: 75,
            status: 'ACCEPTED',
            createdAt: '2026-11-01T12:00:00Z',
          },
        })
      );

      const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

      await waitFor(() => {
        expect(result.current.status).toBe('success');
      });

      expect(mockedGetMyQuotationForRequest).not.toHaveBeenCalled();
      expect(result.current.solicitud?.myQuotation?.status).toBe('ACCEPTED');
    });

    it('tolera errores del fallback anti-duplicado', async () => {
      mockedGetById.mockResolvedValue(createDetail(7));
      mockedGetMyQuotationForRequest.mockRejectedValue(
        new Error('No se pudo conectar con el servidor.')
      );

      const { result } = renderHook(() => useProfessionalSolicitudDetail(7));

      await waitFor(() => {
        expect(result.current.status).toBe('success');
      });

      expect(result.current.solicitud?.hasQuotation).toBeUndefined();
      expect(result.current.solicitud?.id).toBe(7);
    });
  });
});
