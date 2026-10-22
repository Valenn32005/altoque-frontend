import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMyPortfolio } from './useMyPortfolio';
import { portfolioService } from '../services/portfolioService';
import { PortfolioApiError } from '../types/portfolio';
import type { PortfolioPhoto, PortfolioWork } from '../types/professional';

vi.mock('../services/portfolioService', () => ({
  portfolioService: {
    list: vi.fn(),
    create: vi.fn(),
    addPhoto: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    removePhoto: vi.fn(),
    reorder: vi.fn(),
    reorderPhotos: vi.fn(),
  },
}));

const mockedList = vi.mocked(portfolioService.list);
const mockedCreate = vi.mocked(portfolioService.create);
const mockedAddPhoto = vi.mocked(portfolioService.addPhoto);
const mockedUpdate = vi.mocked(portfolioService.update);
const mockedRemove = vi.mocked(portfolioService.remove);
const mockedRemovePhoto = vi.mocked(portfolioService.removePhoto);
const mockedReorder = vi.mocked(portfolioService.reorder);
const mockedReorderPhotos = vi.mocked(portfolioService.reorderPhotos);

function createPhoto(id: string, displayOrder = 0): PortfolioPhoto {
  return {
    id,
    imageUrl: `https://cdn.altoque.com/portfolio/${id}.jpg`,
    displayOrder,
  };
}

function createWork(
  id: string,
  title: string | null,
  displayOrder: number,
  photos: readonly PortfolioPhoto[] = [createPhoto(`${id}-photo`)],
): PortfolioWork {
  return { id, title, description: null, displayOrder, photos };
}

function withOrder(works: readonly PortfolioWork[]): PortfolioWork[] {
  return works.map((work, index) => ({ ...work, displayOrder: index }));
}

function createFile(): File {
  return new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' });
}

function createDeferred<T>() {
  let resolvePromise: (value: T | PromiseLike<T>) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    resolvePromise = resolve;
  });
  return { promise, resolve: resolvePromise };
}

const workA = createWork('11111111-1111-4111-8111-111111111111', 'Trabajo A', 0, [
  createPhoto('11111111-1111-4111-8111-aaaaaaaaaaaa', 0),
  createPhoto('11111111-1111-4111-8111-bbbbbbbbbbbb', 1),
]);
const workB = createWork('22222222-2222-4222-8222-222222222222', 'Trabajo B', 1);
const workC = createWork('33333333-3333-4333-8333-333333333333', null, 2);
const workD = createWork('44444444-4444-4444-8444-444444444444', 'Trabajo D', 3);

const initialWorks: readonly PortfolioWork[] = [workC, workA, workB];
const sortedInitialWorks = withOrder([workA, workB, workC]);

const createInput = {
  files: [createFile()],
  title: 'Nuevo trabajo',
  description: 'Descripción del nuevo trabajo',
};

describe('useMyPortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga y ordena el portfolio por displayOrder', async () => {
    mockedList.mockResolvedValueOnce(initialWorks);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.works).toEqual(sortedInitialWorks);
    expect(result.current.error).toBeNull();
    expect(mockedList).toHaveBeenCalledTimes(1);
  });

  it('expone el error cuando falla la carga inicial', async () => {
    mockedList.mockRejectedValueOnce(
      new PortfolioApiError('No se pudo conectar con el servidor.', 'NETWORK_ERROR'),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.works).toEqual([]);
    expect(result.current.error).toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'No se pudo conectar con el servidor.',
    });
  });

  it('crea un trabajo usando la respuesta del servicio', async () => {
    const createdWork = createWork(
      '66666666-6666-4666-8666-666666666666',
      'Nuevo trabajo',
      3,
    );
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedCreate.mockResolvedValueOnce(createdWork);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.addWork(createInput);
    });

    expect(success).toBe(true);
    expect(result.current.works.map((work) => work.id)).toEqual([
      workA.id,
      workB.id,
      workC.id,
      createdWork.id,
    ]);
    expect(result.current.operation).toBeNull();
    expect(mockedCreate).toHaveBeenCalledWith(createInput);
  });

  it('bloquea la creación cuando ya hay 4 trabajos', async () => {
    mockedList.mockResolvedValueOnce(withOrder([workA, workB, workC, workD]));

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.addWork(createInput);
    });

    expect(success).toBe(false);
    expect(result.current.error).toMatchObject({
      code: 'LIMIT_REACHED',
      message: 'Ya alcanzaste el límite de 4 trabajos.',
      statusCode: 409,
    });
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('agrega una foto a un trabajo usando la respuesta del servicio', async () => {
    const updatedWork: PortfolioWork = {
      ...workA,
      photos: [...workA.photos, createPhoto('nueva-foto', 2)],
    };
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedAddPhoto.mockResolvedValueOnce(updatedWork);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.addPhoto(workA.id, { file: createFile() });
    });

    expect(success).toBe(true);
    expect(
      result.current.works.find((work) => work.id === workA.id)?.photos,
    ).toHaveLength(3);
    expect(mockedAddPhoto).toHaveBeenCalledWith(workA.id, {
      file: expect.any(File),
    });
  });

  it('bloquea una foto cuando el trabajo ya tiene 5', async () => {
    const fullWork = createWork('99999999-9999-4999-8999-999999999999', 'Lleno', 0, [
      createPhoto('p1', 0),
      createPhoto('p2', 1),
      createPhoto('p3', 2),
      createPhoto('p4', 3),
      createPhoto('p5', 4),
    ]);
    mockedList.mockResolvedValueOnce([fullWork]);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.addPhoto(fullWork.id, { file: createFile() });
    });

    expect(success).toBe(false);
    expect(result.current.error).toMatchObject({
      code: 'LIMIT_REACHED',
      message: 'Ya alcanzaste el límite de 5 fotos en este trabajo.',
      statusCode: 409,
    });
    expect(mockedAddPhoto).not.toHaveBeenCalled();
  });

  it('actualiza los textos de un trabajo usando la respuesta del servicio', async () => {
    const updatedWork = {
      ...workB,
      title: 'Título actualizado',
      description: null,
    };
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedUpdate.mockResolvedValueOnce(updatedWork);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.updateWork(workB.id, {
        title: 'Título actualizado',
        description: '',
      });
    });

    expect(success).toBe(true);
    expect(result.current.works.find((work) => work.id === workB.id)).toEqual(
      updatedWork,
    );
    expect(mockedUpdate).toHaveBeenCalledWith(workB.id, {
      title: 'Título actualizado',
      description: '',
    });
  });

  it('elimina un trabajo y recompacta displayOrder', async () => {
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedRemove.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.deleteWork(workB.id);
    });

    expect(success).toBe(true);
    expect(result.current.works.map((work) => work.id)).toEqual([workA.id, workC.id]);
    expect(result.current.works.map((work) => work.displayOrder)).toEqual([0, 1]);
    expect(mockedRemove).toHaveBeenCalledWith(workB.id);
  });

  it('elimina una foto y recompacta su orden dentro del trabajo', async () => {
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedRemovePhoto.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.deletePhoto(workA.id, workA.photos[0].id);
    });

    expect(success).toBe(true);
    expect(
      result.current.works.find((work) => work.id === workA.id)?.photos,
    ).toEqual([{ ...workA.photos[1], displayOrder: 0 }]);
    expect(mockedRemovePhoto).toHaveBeenCalledWith(workA.id, workA.photos[0].id);
  });

  it('usa la lista devuelta por el servidor al reordenar trabajos', async () => {
    const serverWorks = withOrder([workC, workB, workA]);
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedReorder.mockResolvedValueOnce(serverWorks);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.reorderWorks([workC.id, workB.id, workA.id]);
    });

    expect(success).toBe(true);
    expect(result.current.works).toEqual(serverWorks);
    expect(mockedReorder).toHaveBeenCalledWith([workC.id, workB.id, workA.id]);
  });

  it('restaura el orden anterior cuando falla el reorder de trabajos', async () => {
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedReorder.mockRejectedValueOnce(
      new PortfolioApiError('No se pudo reordenar.', 'SERVER_ERROR', 500),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.reorderWorks([workC.id, workB.id, workA.id]);
    });

    expect(success).toBe(false);
    expect(result.current.works).toEqual(sortedInitialWorks);
    expect(result.current.error).toMatchObject({
      code: 'SERVER_ERROR',
      message: 'No se pudo reordenar.',
      statusCode: 500,
    });
  });

  it('reordena las fotos de un trabajo con la respuesta del servidor', async () => {
    const reorderedWork: PortfolioWork = {
      ...workA,
      photos: [
        { ...workA.photos[1], displayOrder: 0 },
        { ...workA.photos[0], displayOrder: 1 },
      ],
    };
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedReorderPhotos.mockResolvedValueOnce(reorderedWork);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.reorderPhotos(workA.id, [
        workA.photos[1].id,
        workA.photos[0].id,
      ]);
    });

    expect(success).toBe(true);
    expect(result.current.works.find((work) => work.id === workA.id)?.photos).toEqual(
      reorderedWork.photos,
    );
    expect(mockedReorderPhotos).toHaveBeenCalledWith(workA.id, [
      workA.photos[1].id,
      workA.photos[0].id,
    ]);
  });

  it('bloquea una segunda operación mientras hay una en curso', async () => {
    const deferred = createDeferred<PortfolioWork>();
    const createdWork = createWork(
      '77777777-7777-4777-8777-777777777777',
      'Nuevo trabajo',
      3,
    );
    mockedList.mockResolvedValueOnce(initialWorks);
    mockedCreate.mockReturnValueOnce(deferred.promise);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let firstPromise: Promise<boolean> | null = null;
    let secondPromise: Promise<boolean> | null = null;

    act(() => {
      firstPromise = result.current.addWork(createInput);
      secondPromise = result.current.addWork(createInput);
    });

    await waitFor(() => expect(mockedCreate).toHaveBeenCalledTimes(1));
    expect(result.current.operation).toEqual({ type: 'upload' });

    const first = firstPromise;
    const second = secondPromise;

    if (!first || !second) {
      throw new Error('No se iniciaron las operaciones esperadas.');
    }

    await expect(second).resolves.toBe(false);

    await act(async () => {
      deferred.resolve(createdWork);
      await first;
    });

    await expect(first).resolves.toBe(true);
    expect(result.current.operation).toBeNull();
  });

  it('muestra el mensaje de sesión no válida ante un 401 sin navegar', async () => {
    mockedList.mockRejectedValueOnce(
      new PortfolioApiError(
        'Sesión no válida. Iniciá sesión nuevamente.',
        'UNAUTHORIZED',
        401,
      ),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.works).toEqual([]);
    expect(result.current.error).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Sesión no válida. Iniciá sesión nuevamente.',
      statusCode: 401,
    });
  });

  it('ejecuta refetch cuando una operación devuelve 409', async () => {
    mockedList
      .mockResolvedValueOnce(initialWorks)
      .mockResolvedValueOnce(sortedInitialWorks);
    mockedCreate.mockRejectedValueOnce(
      new PortfolioApiError(
        'Ya alcanzaste el límite de 4 trabajos.',
        'LIMIT_REACHED',
        409,
      ),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.addWork(createInput);
    });

    expect(success).toBe(false);
    expect(mockedList).toHaveBeenCalledTimes(2);
    expect(result.current.error).toMatchObject({
      code: 'LIMIT_REACHED',
      message: 'Ya alcanzaste el límite de 4 trabajos.',
      statusCode: 409,
    });
  });

  it('permite limpiar el error y reintentar con refetch', async () => {
    mockedList
      .mockRejectedValueOnce(new PortfolioApiError('Fallo temporal.', 'SERVER_ERROR', 500))
      .mockResolvedValueOnce(initialWorks);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.error?.code).toBe('SERVER_ERROR'));

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.works).toEqual(sortedInitialWorks);
    expect(result.current.error).toBeNull();
  });
});
