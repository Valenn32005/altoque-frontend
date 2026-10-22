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

  it('inicia con 2 trabajos y sus galerías, con displayOrder desde 0', async () => {
    const works = await portfolioMockService.list();

    expect(works).toHaveLength(2);
    expect(works.map((work) => work.displayOrder)).toEqual([0, 1]);
    expect(works.some((work) => work.title === null)).toBe(true);
    expect(works.map((work) => work.photos.length)).toEqual([2, 1]);
  });

  it('devuelve una copia nueva en cada listado', async () => {
    const firstList = await portfolioMockService.list();
    const secondList = await portfolioMockService.list();

    expect(firstList).not.toBe(secondList);
    expect(firstList).toEqual(secondList);
    expect(firstList[0].photos).not.toBe(secondList[0].photos);
  });

  it('expone los stubs de object URLs en jsdom', () => {
    expect(typeof URL.createObjectURL).toBe('function');
    expect(typeof URL.revokeObjectURL).toBe('function');

    const url = URL.createObjectURL(makeFile());
    expect(url).toMatch(/^blob:mock-url-/);
    URL.revokeObjectURL(url);
  });

  it('crea un trabajo con su primera foto al final', async () => {
    const created = await portfolioMockService.create({
      files: [makeFile('foto.png', 'image/png')],
      title: '  Trabajo nuevo  ',
      description: '  Descripción nueva  ',
    });

    expect(created).toMatchObject({
      title: 'Trabajo nuevo',
      description: 'Descripción nueva',
      displayOrder: 2,
    });
    expect(created.photos).toHaveLength(1);
    expect(created.photos[0].imageUrl).toMatch(/^blob:mock-url-/);
    expect(created.photos[0].displayOrder).toBe(0);
    expect(isValidUuid(created.id)).toBe(true);

    const works = await portfolioMockService.list();
    expect(works).toHaveLength(3);
    expect(works[2]).toEqual(created);
  });

  it('crea un trabajo con varias fotos en un solo paso', async () => {
    const created = await portfolioMockService.create({
      files: [
        makeFile('foto-1.jpg'),
        makeFile('foto-2.jpg'),
        makeFile('foto-3.jpg'),
      ],
      title: 'Trabajo múltiple',
    });

    expect(created.photos).toHaveLength(3);
    expect(created.photos.map((photo) => photo.displayOrder)).toEqual([0, 1, 2]);
    expect(created.photos.every((photo) => /^blob:mock-url-/.test(photo.imageUrl))).toBe(true);
  });

  it('rechaza más de 5 fotos al crear un trabajo', async () => {
    const error = await getRejectedError(
      portfolioMockService.create({
        files: Array.from({ length: 6 }, (_, index) => makeFile(`foto-${index}.jpg`)),
      }),
    );

    expect(error).toMatchObject({
      code: 'LIMIT_REACHED',
      statusCode: 409,
      isNetworkError: false,
    });
  });

  it('normaliza textos vacíos a null al crear un trabajo', async () => {
    const created = await portfolioMockService.create({
      files: [makeFile()],
      title: '   ',
      description: '',
    });

    expect(created.title).toBeNull();
    expect(created.description).toBeNull();
  });

  it('rechaza un quinto trabajo con LIMIT_REACHED', async () => {
    await portfolioMockService.create({ files: [makeFile()], title: 'Trabajo 3' });
    await portfolioMockService.create({ files: [makeFile()], title: 'Trabajo 4' });

    const error = await getRejectedError(
      portfolioMockService.create({ files: [makeFile()], title: 'Trabajo 5' }),
    );

    expect(error).toMatchObject({
      code: 'LIMIT_REACHED',
      statusCode: 409,
      isNetworkError: false,
    });
  });

  it('agrega fotos a un trabajo y rechaza la sexta', async () => {
    const [work] = await portfolioMockService.list();

    await portfolioMockService.addPhoto(work.id, { file: makeFile() });
    await portfolioMockService.addPhoto(work.id, { file: makeFile() });
    await portfolioMockService.addPhoto(work.id, { file: makeFile() });

    const updated = (await portfolioMockService.list()).find(
      (candidate) => candidate.id === work.id,
    );

    expect(updated?.photos).toHaveLength(5);
    expect(updated?.photos.map((photo) => photo.displayOrder)).toEqual([0, 1, 2, 3, 4]);

    const error = await getRejectedError(
      portfolioMockService.addPhoto(work.id, { file: makeFile() }),
    );

    expect(error).toMatchObject({
      code: 'LIMIT_REACHED',
      statusCode: 409,
      isNetworkError: false,
    });
  });

  it('rechaza un formato inválido con INVALID_FORMAT', async () => {
    const error = await getRejectedError(
      portfolioMockService.create({ files: [makeFile('foto.gif', 'image/gif')] }),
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
        files: [makeFile('foto.png', 'image/png', MAX_FILE_SIZE_BYTES + 1)],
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
        files: [makeFile('foto.jpg', 'image/jpeg', 0)],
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
        files: [makeFile()],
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
    const initialWorks = await portfolioMockService.list();
    const target = initialWorks[1];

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

    const works = await portfolioMockService.list();
    expect(works[1]).toEqual(updated);
  });

  it('mantiene los campos cuando el payload recibe null', async () => {
    const initialWorks = await portfolioMockService.list();
    const target = initialWorks[0];

    const updated = await portfolioMockService.update(target.id, {
      title: null,
      description: null,
    });

    expect(updated.title).toBe(target.title);
    expect(updated.description).toBe(target.description);
  });

  it('rechaza textos de más de 200 caracteres al actualizar', async () => {
    const works = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.update(works[0].id, {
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

  it('rechaza actualizar un trabajo inexistente con NOT_FOUND', async () => {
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
      portfolioMockService.update('no-es-un-uuid', {
        title: 'Título',
        description: null,
      }),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('elimina un trabajo y recompacta displayOrder desde 0', async () => {
    const initialWorks = await portfolioMockService.list();
    const removedId = initialWorks[1].id;

    await portfolioMockService.remove(removedId);

    const works = await portfolioMockService.list();
    expect(works).toHaveLength(1);
    expect(works.map((work) => work.id)).toEqual([initialWorks[0].id]);
    expect(works.map((work) => work.displayOrder)).toEqual([0]);
  });

  it('rechaza eliminar un trabajo inexistente con NOT_FOUND', async () => {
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

  it('elimina una foto y recompacta su orden dentro del trabajo', async () => {
    const initialWorks = await portfolioMockService.list();
    const target = initialWorks[0];
    const removedPhotoId = target.photos[0].id;

    await portfolioMockService.removePhoto(target.id, removedPhotoId);

    const updated = (await portfolioMockService.list()).find(
      (work) => work.id === target.id,
    );
    expect(updated?.photos).toHaveLength(1);
    expect(updated?.photos[0].id).toBe(target.photos[1].id);
    expect(updated?.photos[0].displayOrder).toBe(0);
  });

  it('rechaza eliminar una foto inexistente con NOT_FOUND', async () => {
    const [work] = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.removePhoto(work.id, foreignId),
    );

    expect(error).toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      isNetworkError: false,
    });
  });

  it('reordena trabajos y actualiza displayOrder desde 0', async () => {
    const initialWorks = await portfolioMockService.list();
    const reversedIds = [...initialWorks].reverse().map((work) => work.id);

    const reordered = await portfolioMockService.reorder(reversedIds);

    expect(reordered.map((work) => work.id)).toEqual(reversedIds);
    expect(reordered.map((work) => work.displayOrder)).toEqual([0, 1]);

    const works = await portfolioMockService.list();
    expect(works.map((work) => work.id)).toEqual(reversedIds);
  });

  it('reordena fotos dentro de un trabajo', async () => {
    const [work] = await portfolioMockService.list();
    const reversedIds = [...work.photos].reverse().map((photo) => photo.id);

    const updated = await portfolioMockService.reorderPhotos(work.id, reversedIds);

    expect(updated.photos.map((photo) => photo.id)).toEqual(reversedIds);
    expect(updated.photos.map((photo) => photo.displayOrder)).toEqual([0, 1]);
  });

  it('rechaza reorder de trabajos con IDs faltantes', async () => {
    const works = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder(works.slice(0, 1).map((work) => work.id)),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder con IDs duplicados', async () => {
    const works = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder([works[0].id, works[0].id]),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder con IDs ajenos o inexistentes', async () => {
    const works = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder([works[0].id, foreignId]),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder con un ID mal formado', async () => {
    const works = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorder([works[0].id, 'no-es-un-uuid']),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('rechaza reorder de fotos con IDs faltantes', async () => {
    const [work] = await portfolioMockService.list();

    const error = await getRejectedError(
      portfolioMockService.reorderPhotos(work.id, [work.photos[0].id]),
    );

    expect(error).toMatchObject({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isNetworkError: false,
    });
  });

  it('reset vuelve al estado inicial', async () => {
    const initialWorks = await portfolioMockService.list();
    await portfolioMockService.create({ files: [makeFile()], title: 'Extra' });
    await portfolioMockService.remove(initialWorks[0].id);

    portfolioMockService.reset();

    const works = await portfolioMockService.list();
    expect(works).toHaveLength(2);
    expect(works.map((work) => work.id)).toEqual(initialWorks.map((work) => work.id));
    expect(works.map((work) => work.displayOrder)).toEqual([0, 1]);
  });
});
