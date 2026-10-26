import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { professionalSolicitudMockService } from './professionalSolicitudService.mock';
import {
  getProfessionalSolicitudMockScenario,
  setProfessionalSolicitudMockScenario,
} from '../utils/professionalSolicitudMockScenario';
import type { ProfessionalSolicitudErrorCode } from '../types/professionalSolicitud';
import { ProfessionalSolicitudApiError } from '../types/professionalSolicitud';

async function getRejectedError(
  promise: Promise<unknown>,
): Promise<ProfessionalSolicitudApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(ProfessionalSolicitudApiError);
    return error as ProfessionalSolicitudApiError;
  }

  throw new Error('La operación debía rechazar.');
}

async function expectApiError(
  promise: Promise<unknown>,
  code: ProfessionalSolicitudErrorCode,
  statusCode?: number,
): Promise<ProfessionalSolicitudApiError> {
  const error = await getRejectedError(promise);
  expect(error.code).toBe(code);
  if (statusCode !== undefined) {
    expect(error.statusCode).toBe(statusCode);
  }
  return error;
}

describe('professionalSolicitudMockService', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    professionalSolicitudMockService.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.sessionStorage.clear();
    professionalSolicitudMockService.reset();
  });

  describe('paginación', () => {
    it('devuelve 20 elementos en la página 0 y 5 en la página 1', async () => {
      const firstPage = await professionalSolicitudMockService.list(0, 20);

      expect(firstPage.page).toBe(0);
      expect(firstPage.size).toBe(20);
      expect(firstPage.content).toHaveLength(20);
      expect(firstPage.content[0].id).toBe(1);
      expect(firstPage.content[19].id).toBe(20);
      expect(firstPage.totalElements).toBe(25);
      expect(firstPage.totalPages).toBe(2);
      expect(firstPage.hasNext).toBe(true);

      const secondPage = await professionalSolicitudMockService.list(1, 20);

      expect(secondPage.page).toBe(1);
      expect(secondPage.content).toHaveLength(5);
      expect(secondPage.content.map((item) => item.id)).toEqual([
        21, 22, 23, 24, 25,
      ]);
      expect(secondPage.hasNext).toBe(false);

      const mixed = await professionalSolicitudMockService.list(0, 20);
      expect(mixed.content.some((item) => item.status === 'OPEN')).toBe(true);
      expect(
        mixed.content.some((item) => item.status === 'IN_QUOTATION'),
      ).toBe(true);
    });

    it('devuelve una página vacía natural fuera de rango conservando el total', async () => {
      const page = await professionalSolicitudMockService.list(2, 20);

      expect(page.content).toEqual([]);
      expect(page.page).toBe(2);
      expect(page.totalElements).toBe(25);
      expect(page.totalPages).toBe(2);
      expect(page.hasNext).toBe(false);
    });

    it.each([-1, 1.5])(
      'rechaza page inválido %s con VALIDATION_ERROR',
      async (page) => {
        await expectApiError(
          professionalSolicitudMockService.list(page, 20),
          'VALIDATION_ERROR',
          400,
        );
      },
    );

    it.each([0, 51, 10.5])(
      'rechaza size inválido %s con VALIDATION_ERROR',
      async (size) => {
        await expectApiError(
          professionalSolicitudMockService.list(0, size),
          'VALIDATION_ERROR',
          400,
        );
      },
    );
  });

  describe('escenarios', () => {
    it('multi-page devuelve datos en listado y detalle', async () => {
      setProfessionalSolicitudMockScenario('multi-page');

      const page = await professionalSolicitudMockService.list(0, 20);
      const detail = await professionalSolicitudMockService.getById(1);

      expect(page.content).toHaveLength(20);
      expect(detail.id).toBe(1);
      expect(detail.photos).toHaveLength(3);
    });

    it('empty devuelve una página vacía pero mantiene el detalle', async () => {
      setProfessionalSolicitudMockScenario('empty');

      const page = await professionalSolicitudMockService.list(0, 20);
      const detail = await professionalSolicitudMockService.getById(1);

      expect(page).toMatchObject({
        content: [],
        page: 0,
        size: 20,
        totalElements: 0,
        totalPages: 0,
        hasNext: false,
      });
      expect(detail.id).toBe(1);
    });

    it('network-error responde con NETWORK_ERROR en listado y detalle', async () => {
      setProfessionalSolicitudMockScenario('network-error');

      const listError = await expectApiError(
        professionalSolicitudMockService.list(0, 20),
        'NETWORK_ERROR',
      );
      const detailError = await expectApiError(
        professionalSolicitudMockService.getById(1),
        'NETWORK_ERROR',
      );

      expect(listError.isNetworkError).toBe(true);
      expect(detailError.isNetworkError).toBe(true);
      expect(listError.statusCode).toBeUndefined();
    });

    it('forbidden responde 403 en listado y detalle', async () => {
      setProfessionalSolicitudMockScenario('forbidden');

      await expectApiError(
        professionalSolicitudMockService.list(0, 20),
        'FORBIDDEN',
        403,
      );
      await expectApiError(
        professionalSolicitudMockService.getById(1),
        'FORBIDDEN',
        403,
      );
    });

    it('coverage responde 409 en listado y detalle', async () => {
      setProfessionalSolicitudMockScenario('coverage');

      await expectApiError(
        professionalSolicitudMockService.list(0, 20),
        'COVERAGE_NOT_CONFIGURED',
        409,
      );
      await expectApiError(
        professionalSolicitudMockService.getById(1),
        'COVERAGE_NOT_CONFIGURED',
        409,
      );
    });

    it('detail-not-found mantiene el listado y responde 404 en el detalle', async () => {
      setProfessionalSolicitudMockScenario('detail-not-found');

      const page = await professionalSolicitudMockService.list(0, 20);
      const error = await expectApiError(
        professionalSolicitudMockService.getById(1),
        'NOT_FOUND',
        404,
      );

      expect(page.content).toHaveLength(20);
      expect(error.message).toBe(
        'La solicitud no existe o no está disponible para tu perfil.',
      );
    });
  });

  describe('out-of-range determinista', () => {
    it('página 0 con datos y páginas 1 y 2 vacías con 25/2 sin contadores', async () => {
      setProfessionalSolicitudMockScenario('out-of-range');

      const firstPage = await professionalSolicitudMockService.list(0, 20);
      expect(firstPage.content).toHaveLength(20);

      const secondPage = await professionalSolicitudMockService.list(1, 20);
      expect(secondPage).toMatchObject({
        content: [],
        totalElements: 25,
        totalPages: 2,
        hasNext: false,
      });

      const thirdPage = await professionalSolicitudMockService.list(2, 20);
      expect(thirdPage).toMatchObject({
        content: [],
        totalElements: 25,
        totalPages: 2,
        hasNext: false,
      });

      await professionalSolicitudMockService.list(0, 20);
      await professionalSolicitudMockService.list(0, 20);

      const afterRepeatedCalls = await professionalSolicitudMockService.list(
        1,
        20,
      );
      expect(afterRepeatedCalls.content).toEqual([]);
      expect(afterRepeatedCalls.totalElements).toBe(25);
      expect(afterRepeatedCalls.totalPages).toBe(2);
      expect(afterRepeatedCalls.hasNext).toBe(false);
    });

    it('mantiene el detalle disponible', async () => {
      setProfessionalSolicitudMockScenario('out-of-range');

      await expect(
        professionalSolicitudMockService.getById(1),
      ).resolves.toMatchObject({ id: 1 });
    });
  });

  describe('expired-session de un solo uso', () => {
    it('mantiene el 401 para dos llamadas al listado y luego vuelve a multi-page', async () => {
      setProfessionalSolicitudMockScenario('expired-session');
      vi.useFakeTimers();

      const firstError = await expectApiError(
        professionalSolicitudMockService.list(0, 20),
        'UNAUTHORIZED',
        401,
      );
      const secondError = await expectApiError(
        professionalSolicitudMockService.list(0, 20),
        'UNAUTHORIZED',
        401,
      );

      expect(firstError.message).not.toHaveLength(0);
      expect(secondError.message).not.toHaveLength(0);
      expect(getProfessionalSolicitudMockScenario()).toBe('expired-session');

      vi.runAllTimers();
      expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');

      await expect(
        professionalSolicitudMockService.list(0, 20),
      ).resolves.toMatchObject({ totalElements: 25 });
    });

    it('mantiene el 401 para dos detalles y luego vuelve a multi-page', async () => {
      setProfessionalSolicitudMockScenario('expired-session');
      vi.useFakeTimers();

      await expectApiError(
        professionalSolicitudMockService.getById(1),
        'UNAUTHORIZED',
        401,
      );
      await expectApiError(
        professionalSolicitudMockService.getById(1),
        'UNAUTHORIZED',
        401,
      );

      expect(getProfessionalSolicitudMockScenario()).toBe('expired-session');

      vi.runAllTimers();
      expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');

      await expect(
        professionalSolicitudMockService.getById(1),
      ).resolves.toMatchObject({ id: 1 });
    });

    it('no altera el escenario ante otros errores', async () => {
      setProfessionalSolicitudMockScenario('forbidden');
      await expectApiError(
        professionalSolicitudMockService.list(0, 20),
        'FORBIDDEN',
        403,
      );
      expect(getProfessionalSolicitudMockScenario()).toBe('forbidden');
    });
  });

  describe('datos sembrados', () => {
    it('id 1 tiene tres fotos ordenadas y id 2 no tiene fotos', async () => {
      const first = await professionalSolicitudMockService.getById(1);
      const second = await professionalSolicitudMockService.getById(2);

      expect(first.photos).toHaveLength(3);
      expect(first.photos.map((photo) => photo.displayOrder)).toEqual([0, 1, 2]);
      expect(second.photos).toEqual([]);
    });

    it('id 3 incluye una URL inválida y una válida', async () => {
      const third = await professionalSolicitudMockService.getById(3);

      expect(third.photos).toHaveLength(2);
      expect(third.photos.some((photo) => photo.imageUrl === 'url-invalida')).toBe(
        true,
      );
      expect(
        third.photos.some((photo) =>
          photo.imageUrl.startsWith('https://cdn.altoque.com/'),
        ),
      ).toBe(true);
    });

    it('id 4 e id 5 exponen los casos de fallback', async () => {
      const fourth = await professionalSolicitudMockService.getById(4);
      const fifth = await professionalSolicitudMockService.getById(5);

      expect(fourth.title).toBe('');
      expect(fourth.description).toBe('');
      expect(fifth.tradeName).toBeNull();
      expect(fifth.serviceLocation).toBe('');
    });

    it('incluye las distancias y fechas del contrato', async () => {
      const page = await professionalSolicitudMockService.list(0, 20);
      const distances = page.content.map((item) => item.distanceKm);

      expect(distances).toEqual(expect.arrayContaining([2.4, 3, 7.25, 0.5]));
      for (const item of page.content) {
        expect(item.createdAt).toMatch(/T12:00:00Z$/);
      }
    });

    it('no comparte referencias entre llamadas', async () => {
      const first = await professionalSolicitudMockService.getById(1);
      const second = await professionalSolicitudMockService.getById(1);

      expect(first).not.toBe(second);
      expect(first.photos).not.toBe(second.photos);
      expect(first.photos[0]).not.toBe(second.photos[0]);
    });
  });

  describe('reset', () => {
    it('restaura los datos y vuelve al escenario multi-page', async () => {
      setProfessionalSolicitudMockScenario('empty');
      const emptyPage = await professionalSolicitudMockService.list(0, 20);
      expect(emptyPage.totalElements).toBe(0);

      professionalSolicitudMockService.reset();

      expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');
      const restored = await professionalSolicitudMockService.list(0, 20);
      expect(restored.totalElements).toBe(25);
      expect(restored.content).toHaveLength(20);
    });
  });
});
