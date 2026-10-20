import { beforeEach, describe, expect, it } from 'vitest';
import { portfolioMockService } from './portfolioService.mock';
import { PortfolioApiError } from '../types/portfolio';
import {
  MAX_FILE_SIZE_BYTES,
  MAX_TEXT_LENGTH,
} from '../utils/portfolioValidation';
import { isValidUuid } from '../utils/uuid';

const foreignId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

function makeFile(name = 'foto.jpg', type = 'image/jpeg', size = 1): File {
  return new File([new Uint8Array(size)], name, { type });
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

describe('portfolioMockService', () => {
  beforeEach(() => {
    portfolioMockService.reset();
  });

  it('inicia con 3 fotos, una sin título y displayOrder desde 0', async () => {
    const items = await portfolioMockService.list();

    expect(items).toHaveLength(3);
    expect(items.map((item) => item.displayOrder)).toEqual([0, 1, 2]);
    expect(items.some((item) => item.title === null)).toBe(true);
  });

  it('devuelve una copia nueva en cada listado', async () => {
    const firstList = await portfolioMockService.list();
    const secondList = await portfolioMockService.list();

    expect(firstList).not.toBe(secondList);
    expect(firstList).toEqual(secondList);
  });

  it('expone los stubs de object URLs en jsdom', () => {
    expect(typeof URL.createObjectURL).toBe('function');
    expect(typeof URL.revokeObjectURL).toBe('function');

    const url = URL.createObjectURL(makeFile());
    expect(url).toMatch(/^blob:mock-url-/);
    URL.revokeObjectURL(url);
  });

  it('crea una foto válida al final con imageUrl de object URL', async () => {
    const created = await portfolioMockService.create({
      file: makeFile('foto.png', 'image/png'),
      title: '  Trabajo nuevo  ',
      description: '  Descripción nueva  ',
    });

    expect(created).toMatchObject({
      title: 'Trabajo nuevo',
      description: 'Descripción nueva',
      displayOrder: 3,
    });
    expect(created.imageUrl).toMatch(/^blob:mock-url-/);
    expect(isValidUuid(created.id)).toBe(true);

    const items = await portfolioMockService.list();
    expect(items).toHaveLength(4);
    expect(items[3]).toEqual(created);
  });

  it('normaliza textos vacíos a null al crear una foto', async () => {
    const created = await portfolioMockService.create({
      file: makeFile(),
      title: '   ',
      description: '',
    });

    expect(created.title).toBeNull();
    expect(created.description).toBeNull();
  });

  it('rechaza una sexta foto con LIMIT_REACHED', async () => {
    await portfolioMockService.create({ file: makeFile(), title: 'Foto 4' });
    await portfolioMockService.create({ file: makeFile(), title: 'Foto 5' });

    const error = await getRejectedError(
      portfolioMockService.create({ file: makeFile(), title: 'Foto 6' }),
    );

    expect(error).toMatchObject({
      code: 'LIMIT_REACHED',
      statusCode: 409,
      isNetworkError: false,
    });
  });

  it('rechaza un formato inválido con INVALID_FORMAT', async () => {
    const error = await getRejectedError(
      portfolioMockService.create({ file: makeFile('foto.gif', 'image/gif') }),
    );

    expect(error).toMatchObject({
      code: 'INVALID_FORMAT',
      statusCode: 415,
      isNetworkError: false,
    });
  });

  it('rechaza un archivo mayor a 5 MB con FILE_TOO_LARGE', async () => {
    const error = await getRejectedError(
      portfolioMockService.create({
        file: makeFile('foto.png', 'image/png', MAX_FILE_SIZE_BYTES + 1),
      }),
    );

    expect(error).toMatchObject({
      code: 'FILE_TOO_LARGE',
      statusCode: 413,
      isNetworkError: false,
    });
  });

  it('rechaza un archivo vacío con VALIDATION_ERROR', async () => {
    const error = await getRejectedError(
      portfolioMockService.create({
        file: makeFile('foto.jpg', 'image/jpeg', 0),
      }),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza textos de más de 200 caracteres con VALIDATION_ERROR', async () => {
    const error = await getRejectedError(
      portfolioMockService.create({
        file: makeFile(),
        title: 'a'.repeat(MAX_TEXT_LENGTH + 1),
      }),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('actualiza textos normalizados y borra con cadena vacía', async () => {
    const initialItems = await portfolioMockService.list();
    const target = initialItems[1];

    const updated = await portfolioMockService.update(target.id, {
      title: '  Título actualizado  ',
      description: '',
    });

    expect(updated).toMatchObject({
      id: target.id,
      title: 'Título actualizado',
      description: null,
      displayOrder: target.displayOrder,
    });

    const items = await portfolioMockService.list();
    expect(items[1]).toEqual(updated);
  });

  it('mantiene los campos cuando el payload recibe null', async () => {
    const initialItems = await portfolioMockService.list();
    const target = initialItems[0];

    const updated = await portfolioMockService.update(target.id, {
      title: null,
      description: null,
    });

    expect(updated.title).toBe(target.title);
    expect(updated.description).toBe(target.description);
  });

  it('rechaza textos de más de 200 caracteres al actualizar', async () => {
    const items = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.update(items[0].id, {
        title: 'a'.repeat(MAX_TEXT_LENGTH + 1),
        description: null,
      }),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza actualizar una foto inexistente con NOT_FOUND', async () => {
    const error = await getRejectedError(
      portfolioMockService.update(foreignId, { title: 'Título', description: null }),
    );

    expect(error).toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      isNetworkError: false,
    });
  });

  it('rechaza actualizar con un ID inválido', async () => {
    const error = await getRejectedError(
      portfolioMockService.update('no-es-un-uuid', { title: 'Título', description: null }),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('elimina una foto y recompacta displayOrder desde 0', async () => {
    const initialItems = await portfolioMockService.list();
    const removedId = initialItems[1].id;

    await portfolioMockService.remove(removedId);

    const items = await portfolioMockService.list();
    expect(items).toHaveLength(2);
    expect(items.map((item) => item.id)).toEqual([
      initialItems[0].id,
      initialItems[2].id,
    ]);
    expect(items.map((item) => item.displayOrder)).toEqual([0, 1]);
  });

  it('rechaza eliminar una foto inexistente con NOT_FOUND', async () => {
    const error = await getRejectedError(portfolioMockService.remove(foreignId));

    expect(error).toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      isNetworkError: false,
    });
  });

  it('rechaza eliminar con un ID inválido', async () => {
    const error = await getRejectedError(portfolioMockService.remove('no-es-un-uuid'));

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('reordena una lista completa y actualiza displayOrder desde 0', async () => {
    const initialItems = await portfolioMockService.list();
    const reversedItems = [...initialItems].reverse();
    const reorderedIds = reversedItems.map((item) => item.id);

    const reordered = await portfolioMockService.reorder(reorderedIds);

    expect(reordered.map((item) => item.id)).toEqual(reorderedIds);
    expect(reordered.map((item) => item.displayOrder)).toEqual([0, 1, 2]);

    const items = await portfolioMockService.list();
    expect(items.map((item) => item.id)).toEqual(reorderedIds);
  });

  it('rechaza reorder con IDs faltantes', async () => {
    const items = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder(items.slice(0, 2).map((item) => item.id)),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder con IDs duplicados', async () => {
    const items = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder([items[0].id, items[0].id, items[2].id]),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder con IDs ajenos o inexistentes', async () => {
    const items = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder([items[0].id, items[1].id, foreignId]),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder con un ID mal formado', async () => {
    const items = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder([items[0].id, items[1].id, 'no-es-un-uuid']),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('acepta reorder vacío cuando no quedan fotos', async () => {
    const items = await portfolioMockService.list();

    for (const item of items) {
      await portfolioMockService.remove(item.id);
    }

    await expect(portfolioMockService.reorder([])).resolves.toEqual([]);
  });

  it('reset vuelve al estado inicial', async () => {
    const initialItems = await portfolioMockService.list();
    await portfolioMockService.create({ file: makeFile(), title: 'Extra' });
    await portfolioMockService.remove(initialItems[0].id);

    portfolioMockService.reset();

    const items = await portfolioMockService.list();
    expect(items).toHaveLength(3);
    expect(items.map((item) => item.id)).toEqual(initialItems.map((item) => item.id));
    expect(items.map((item) => item.displayOrder)).toEqual([0, 1, 2]);
  });
});
