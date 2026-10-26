import { StrictMode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type {
  ProfessionalServiceRequestPage,
  ProfessionalServiceRequestSummary,
} from '../types/professionalSolicitud';
import { ProfessionalSolicitudApiError } from '../types/professionalSolicitud';
import { useProfessionalSolicitudes } from './useProfessionalSolicitudes';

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

const mockedList = vi.mocked(professionalSolicitudService.list);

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

function createRequest(
  id: number,
  overrides: Partial<ProfessionalServiceRequestSummary> = {},
): ProfessionalServiceRequestSummary {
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
    ...overrides,
  };
}

function createPage(
  page: number,
  content: readonly ProfessionalServiceRequestSummary[],
  overrides: Partial<ProfessionalServiceRequestPage> = {},
): ProfessionalServiceRequestPage {
  return {
    content,
    page,
    size: 20,
    totalElements: 25,
    totalPages: 2,
    hasNext: page === 0,
    ...overrides,
  };
}

const unauthorizedError = new ProfessionalSolicitudApiError(
  'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  'UNAUTHORIZED',
  401,
);

describe('useProfessionalSolicitudes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga la página 0 al montar y expone el estado loading', async () => {
    const deferred = createDeferred<ProfessionalServiceRequestPage>();
    mockedList.mockReturnValueOnce(deferred.promise);

    const { result } = renderHook(() => useProfessionalSolicitudes());

    expect(result.current.status).toBe('loading');
    expect(result.current.isLoading).toBe(true);
    expect(result.current.page).toBe(0);
    expect(mockedList).toHaveBeenCalledWith(0, 20);

    await act(async () => {
      deferred.resolve(createPage(0, [createRequest(1), createRequest(2)]));
      await deferred.promise;
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.requests.map((request) => request.id)).toEqual([1, 2]);
    expect(result.current.page).toBe(0);
    expect(result.current.totalElements).toBe(25);
    expect(result.current.totalPages).toBe(2);
    expect(result.current.hasNext).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('cambia de página y actualiza la página confirmada por la respuesta', async () => {
    mockedList
      .mockResolvedValueOnce(createPage(0, [createRequest(1)]))
      .mockResolvedValueOnce(createPage(1, [createRequest(21)]));

    const { result } = renderHook(() => useProfessionalSolicitudes());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.goToPage(1);
    });

    expect(result.current.isLoading).toBe(true);
    expect(mockedList).toHaveBeenLastCalledWith(1, 20);

    await waitFor(() => {
      expect(result.current.page).toBe(1);
      expect(result.current.requests.map((request) => request.id)).toEqual([21]);
    });

    expect(result.current.hasNext).toBe(false);
  });

  it('descarta las respuestas obsoletas aunque lleguen fuera de orden', async () => {
    const page0 = createDeferred<ProfessionalServiceRequestPage>();
    const page1 = createDeferred<ProfessionalServiceRequestPage>();
    mockedList
      .mockReturnValueOnce(page0.promise)
      .mockReturnValueOnce(page1.promise);

    const { result } = renderHook(() => useProfessionalSolicitudes());

    expect(mockedList).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.goToPage(1);
    });

    await waitFor(() => {
      expect(mockedList).toHaveBeenCalledTimes(2);
    });

    await act(async () => {
      page1.resolve(createPage(1, [createRequest(21)]));
      await page1.promise;
    });

    await waitFor(() => {
      expect(result.current.page).toBe(1);
    });

    await act(async () => {
      page0.resolve(createPage(0, [createRequest(1)]));
      await page0.promise;
    });

    expect(result.current.page).toBe(1);
    expect(result.current.requests.map((request) => request.id)).toEqual([21]);
  });

  it('goToFirstPage siempre solicita page 0 desde la página 1 y desde la 0', async () => {
    mockedList.mockImplementation(async (pageToFetch) =>
      createPage(
        pageToFetch,
        [createRequest(pageToFetch === 0 ? 1 : 21)],
      ),
    );

    const { result } = renderHook(() => useProfessionalSolicitudes());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.goToPage(1);
    });

    await waitFor(() => {
      expect(result.current.page).toBe(1);
    });

    const callsBefore = mockedList.mock.calls.length;

    act(() => {
      result.current.goToFirstPage();
    });

    expect(mockedList).toHaveBeenLastCalledWith(0, 20);
    expect(mockedList.mock.calls.length).toBeGreaterThan(callsBefore);

    await waitFor(() => {
      expect(result.current.page).toBe(0);
    });

    const callsBeforeSecond = mockedList.mock.calls.length;

    act(() => {
      result.current.goToFirstPage();
    });

    expect(mockedList).toHaveBeenLastCalledWith(0, 20);
    expect(mockedList.mock.calls.length).toBeGreaterThan(callsBeforeSecond);
  });

  it('ignora páginas inválidas o fuera del rango informado', async () => {
    mockedList.mockResolvedValue(createPage(0, [createRequest(1)]));

    const { result } = renderHook(() => useProfessionalSolicitudes());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    const callsBefore = mockedList.mock.calls.length;

    act(() => {
      result.current.goToPage(-1);
      result.current.goToPage(2);
      result.current.goToPage(1.5);
    });

    expect(mockedList).toHaveBeenCalledTimes(callsBefore);
  });

  it('retry y refetch vuelven a pedir la página vigente', async () => {
    mockedList
      .mockRejectedValueOnce(
        new ProfessionalSolicitudApiError('Falla de servidor', 'SERVER_ERROR', 500),
      )
      .mockResolvedValueOnce(createPage(0, [createRequest(1)]))
      .mockResolvedValueOnce(createPage(0, [createRequest(2)]));

    const { result } = renderHook(() => useProfessionalSolicitudes());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error?.code).toBe('SERVER_ERROR');
    expect(result.current.error?.message).toBe('Falla de servidor');

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(mockedList).toHaveBeenLastCalledWith(0, 20);

    act(() => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.requests.map((request) => request.id)).toEqual([2]);
    });
    expect(mockedList).toHaveBeenLastCalledWith(0, 20);
  });

  it('cierra la sesión una sola vez ante 401 y no permite reintentar', async () => {
    const first = createDeferred<ProfessionalServiceRequestPage>();
    const second = createDeferred<ProfessionalServiceRequestPage>();
    mockedList
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useProfessionalSolicitudes());

    act(() => {
      result.current.goToPage(1);
    });

    await waitFor(() => {
      expect(mockedList).toHaveBeenCalledTimes(2);
    });

    await act(async () => {
      second.reject(unauthorizedError);
      await second.promise.catch(() => undefined);
      first.reject(unauthorizedError);
      await first.promise.catch(() => undefined);
    });

    await waitFor(() => {
      expect(result.current.status).toBe('unauthorized');
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.requests).toEqual([]);
    expect(result.current.error).toBeNull();

    act(() => {
      result.current.retry();
      result.current.goToPage(0);
      result.current.refetch();
    });

    expect(mockedList).toHaveBeenCalledTimes(2);
  });

  it('no muta el array de solicitudes y conserva el orden del backend', async () => {
    const content = Object.freeze([
      createRequest(2, { title: 'Segunda' }),
      createRequest(1, { title: 'Primera' }),
    ]);
    mockedList.mockResolvedValueOnce(
      createPage(0, content, { totalElements: 2, totalPages: 1, hasNext: false }),
    );

    const { result } = renderHook(() => useProfessionalSolicitudes());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.requests).toBe(content);
    expect(result.current.requests.map((request) => request.title)).toEqual([
      'Segunda',
      'Primera',
    ]);
  });

  it('funciona al montarse dentro de React.StrictMode', async () => {
    mockedList.mockResolvedValue(createPage(0, [createRequest(1)]));

    const { result } = renderHook(() => useProfessionalSolicitudes(), {
      wrapper: StrictMode,
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.requests).toHaveLength(1);
    expect(result.current.page).toBe(0);
    expect(result.current.error).toBeNull();
  });
});
