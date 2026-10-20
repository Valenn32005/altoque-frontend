import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMyPortfolio } from './useMyPortfolio';
import { portfolioService } from '../services/portfolioService';
import { PortfolioApiError } from '../types/portfolio';
import type { PortfolioItem } from '../types/professional';

vi.mock('../services/portfolioService', () => ({
  portfolioService: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    reorder: vi.fn(),
  },
}));

const mockedList = vi.mocked(portfolioService.list);
const mockedCreate = vi.mocked(portfolioService.create);
const mockedUpdate = vi.mocked(portfolioService.update);
const mockedRemove = vi.mocked(portfolioService.remove);
const mockedReorder = vi.mocked(portfolioService.reorder);

function createItem(id: string, title: string | null, displayOrder: number): PortfolioItem {
  return {
    id,
    title,
    description: null,
    imageUrl: `https://cdn.altoque.com/portfolio/${id}.jpg`,
    displayOrder,
  };
}

function withOrder(items: readonly PortfolioItem[]): PortfolioItem[] {
  return items.map((item, index) => ({ ...item, displayOrder: index }));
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

const itemA = createItem('11111111-1111-4111-8111-111111111111', 'Trabajo A', 0);
const itemB = createItem('22222222-2222-4222-8222-222222222222', 'Trabajo B', 1);
const itemC = createItem('33333333-3333-4333-8333-333333333333', null, 2);
const itemD = createItem('44444444-4444-4444-8444-444444444444', 'Trabajo D', 3);
const itemE = createItem('55555555-5555-4555-8555-555555555555', 'Trabajo E', 4);

const initialItems: readonly PortfolioItem[] = [itemC, itemA, itemB];
const sortedInitialItems = withOrder([itemA, itemB, itemC]);

const createInput = {
  file: createFile(),
  title: 'Nueva foto',
  description: 'Descripción de la nueva foto',
};

describe('useMyPortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga y ordena el portfolio por displayOrder', async () => {
    mockedList.mockResolvedValueOnce(initialItems);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.items).toEqual(sortedInitialItems);
    expect(result.current.error).toBeNull();
    expect(mockedList).toHaveBeenCalledTimes(1);
  });

  it('expone el error cuando falla la carga inicial', async () => {
    mockedList.mockRejectedValueOnce(
      new PortfolioApiError('No se pudo conectar con el servidor.', 'NETWORK_ERROR'),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.items).toEqual([]);
    expect(result.current.error).toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'No se pudo conectar con el servidor.',
    });
  });

  it('agrega una foto usando la respuesta del servicio', async () => {
    const createdItem = createItem(
      '66666666-6666-4666-8666-666666666666',
      'Nueva foto',
      3,
    );
    mockedList.mockResolvedValueOnce(initialItems);
    mockedCreate.mockResolvedValueOnce(createdItem);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.addItem(createInput);
    });

    expect(success).toBe(true);
    expect(result.current.items.map((item) => item.id)).toEqual([
      itemA.id,
      itemB.id,
      itemC.id,
      createdItem.id,
    ]);
    expect(result.current.operation).toBeNull();
    expect(mockedCreate).toHaveBeenCalledWith(createInput);
  });

  it('bloquea el alta cuando el cupo ya está lleno', async () => {
    mockedList.mockResolvedValueOnce(withOrder([itemA, itemB, itemC, itemD, itemE]));

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.addItem(createInput);
    });

    expect(success).toBe(false);
    expect(result.current.error).toMatchObject({
      code: 'LIMIT_REACHED',
      message: 'Ya alcanzaste el límite de 5 fotos.',
      statusCode: 409,
    });
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('actualiza una foto usando la respuesta del servicio', async () => {
    const updatedItem = {
      ...itemB,
      title: 'Título actualizado',
      description: null,
    };
    mockedList.mockResolvedValueOnce(initialItems);
    mockedUpdate.mockResolvedValueOnce(updatedItem);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.updateItem(itemB.id, {
        title: 'Título actualizado',
        description: '',
      });
    });

    expect(success).toBe(true);
    expect(result.current.items.find((item) => item.id === itemB.id)).toEqual(updatedItem);
    expect(result.current.operation).toBeNull();
    expect(mockedUpdate).toHaveBeenCalledWith(itemB.id, {
      title: 'Título actualizado',
      description: '',
    });
  });

  it('elimina una foto y recompacta displayOrder', async () => {
    mockedList.mockResolvedValueOnce(initialItems);
    mockedRemove.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.deleteItem(itemB.id);
    });

    expect(success).toBe(true);
    expect(result.current.items.map((item) => item.id)).toEqual([itemA.id, itemC.id]);
    expect(result.current.items.map((item) => item.displayOrder)).toEqual([0, 1]);
    expect(result.current.operation).toBeNull();
    expect(mockedRemove).toHaveBeenCalledWith(itemB.id);
  });

  it('usa la lista devuelta por el servidor al reordenar', async () => {
    const serverItems = withOrder([itemC, itemB, itemA]);
    mockedList.mockResolvedValueOnce(initialItems);
    mockedReorder.mockResolvedValueOnce(serverItems);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = false;
    await act(async () => {
      success = await result.current.reorderItems([itemC.id, itemB.id, itemA.id]);
    });

    expect(success).toBe(true);
    expect(result.current.items).toEqual(serverItems);
    expect(mockedReorder).toHaveBeenCalledWith([itemC.id, itemB.id, itemA.id]);
  });

  it('restaura el orden anterior cuando falla el reorder', async () => {
    mockedList.mockResolvedValueOnce(initialItems);
    mockedReorder.mockRejectedValueOnce(
      new PortfolioApiError('No se pudo reordenar.', 'SERVER_ERROR', 500),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.reorderItems([itemC.id, itemB.id, itemA.id]);
    });

    expect(success).toBe(false);
    expect(result.current.items).toEqual(sortedInitialItems);
    expect(result.current.error).toMatchObject({
      code: 'SERVER_ERROR',
      message: 'No se pudo reordenar.',
      statusCode: 500,
    });
  });

  it('bloquea un segundo envío mientras hay una operación en curso', async () => {
    const deferred = createDeferred<PortfolioItem>();
    const createdItem = createItem(
      '77777777-7777-4777-8777-777777777777',
      'Nueva foto',
      3,
    );
    mockedList.mockResolvedValueOnce(initialItems);
    mockedCreate.mockReturnValueOnce(deferred.promise);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let firstPromise: Promise<boolean> | null = null;
    let secondPromise: Promise<boolean> | null = null;

    act(() => {
      firstPromise = result.current.addItem(createInput);
      secondPromise = result.current.addItem(createInput);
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
      deferred.resolve(createdItem);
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

    expect(result.current.items).toEqual([]);
    expect(result.current.error).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Sesión no válida. Iniciá sesión nuevamente.',
      statusCode: 401,
    });
  });

  it('ejecuta refetch cuando una operación devuelve 409', async () => {
    mockedList
      .mockResolvedValueOnce(initialItems)
      .mockResolvedValueOnce(sortedInitialItems);
    mockedCreate.mockRejectedValueOnce(
      new PortfolioApiError('Ya alcanzaste el límite de 5 fotos.', 'LIMIT_REACHED', 409),
    );

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let success = true;
    await act(async () => {
      success = await result.current.addItem(createInput);
    });

    expect(success).toBe(false);
    expect(mockedList).toHaveBeenCalledTimes(2);
    expect(result.current.error).toMatchObject({
      code: 'LIMIT_REACHED',
      message: 'Ya alcanzaste el límite de 5 fotos.',
      statusCode: 409,
    });
  });

  it('permite limpiar el error y reintentar con refetch', async () => {
    mockedList
      .mockRejectedValueOnce(new PortfolioApiError('Fallo temporal.', 'SERVER_ERROR', 500))
      .mockResolvedValueOnce(initialItems);

    const { result } = renderHook(() => useMyPortfolio());

    await waitFor(() => expect(result.current.error?.code).toBe('SERVER_ERROR'));

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.items).toEqual(sortedInitialItems);
    expect(result.current.error).toBeNull();
  });
});
