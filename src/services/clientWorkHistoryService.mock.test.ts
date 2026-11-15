import { beforeEach, describe, expect, it } from 'vitest';
import {
  MOCK_CLIENT_WORK_HISTORY_ITEMS,
  clientWorkHistoryMockService,
} from './clientWorkHistoryService.mock';

describe('clientWorkHistoryMockService', () => {
  beforeEach(() => {
    clientWorkHistoryMockService.reset();
  });

  it('devuelve todos los trabajos simulados sin filtros', async () => {
    const result = await clientWorkHistoryMockService.getWorkHistory();
    expect(result.content).toHaveLength(MOCK_CLIENT_WORK_HISTORY_ITEMS.length);
    expect(result.totalElements).toBe(MOCK_CLIENT_WORK_HISTORY_ITEMS.length);
  });

  it('devuelve solo trabajos terminados (COMPLETED o CLOSED, sin HIRED) con professionalName y paymentId — Enmienda 2, 2026-11-15', async () => {
    const result = await clientWorkHistoryMockService.getWorkHistory();
    expect(
      result.content.every(
        (item) => item.status === 'COMPLETED' || item.status === 'CLOSED',
      ),
    ).toBe(true);
    expect(result.content.some((item) => item.status === 'CLOSED')).toBe(true);
    expect(result.content.every((item) => typeof item.professionalName === 'string')).toBe(true);
    expect(
      result.content.some((item) => item.paymentId === null) &&
        result.content.some((item) => item.paymentId !== null),
    ).toBe(true);
  });

  it('filtra por rango de fechas (from y to)', async () => {
    const result = await clientWorkHistoryMockService.getWorkHistory({
      from: '2026-11-01',
      to: '2026-11-01',
    });
    // Solo #2048 (2026-11-01) dentro de ese rango
    expect(result.content).toHaveLength(1);
    expect(result.content[0].serviceRequestId).toBe(2048);
  });

  it('devuelve lista vacía cuando no hay coincidencias de rango', async () => {
    const result = await clientWorkHistoryMockService.getWorkHistory({
      from: '2026-06-01',
      to: '2026-06-30',
    });
    expect(result.content).toHaveLength(0);
    expect(result.totalElements).toBe(0);
  });

  it('pagina respetando page y size', async () => {
    const result = await clientWorkHistoryMockService.getWorkHistory({
      page: 1,
      size: 2,
    });
    expect(result.page).toBe(1);
    expect(result.size).toBe(2);
    expect(result.content).toHaveLength(2);
    expect(result.totalPages).toBeGreaterThan(1);
  });
});
