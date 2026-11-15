import { beforeEach, describe, expect, it } from 'vitest';
import {
  MOCK_FINANCIAL_SUMMARIES,
  MOCK_WORK_HISTORY_ITEMS,
  workHistoryMockService,
} from './workHistoryService.mock';
import { WorkHistoryApiError } from '../types/workHistory';

describe('workHistoryMockService', () => {
  beforeEach(() => {
    workHistoryMockService.reset();
  });

  it('devuelve todos los trabajos simulados sin filtros', async () => {
    const result = await workHistoryMockService.getWorkHistory();
    expect(result.content).toHaveLength(MOCK_WORK_HISTORY_ITEMS.length);
    expect(result.totalElements).toBe(MOCK_WORK_HISTORY_ITEMS.length);
  });

  it('contiene únicamente trabajos completados (enmienda 2026-11-15)', () => {
    expect(MOCK_WORK_HISTORY_ITEMS.length).toBeGreaterThan(0);
    expect(MOCK_WORK_HISTORY_ITEMS.every((item) => item.status === 'COMPLETED')).toBe(true);
  });

  it('filtra por estado COMPLETED (completados)', async () => {
    const result = await workHistoryMockService.getWorkHistory({ status: 'COMPLETED' });
    expect(result.content).toHaveLength(MOCK_WORK_HISTORY_ITEMS.length);
    expect(result.content.every((item) => item.status === 'COMPLETED')).toBe(true);
  });

  it('pagina los resultados con page y size', async () => {
    const result = await workHistoryMockService.getWorkHistory({ page: 1, size: 2 });
    expect(result.page).toBe(1);
    expect(result.size).toBe(2);
    expect(result.content).toHaveLength(2);
    expect(result.totalElements).toBe(MOCK_WORK_HISTORY_ITEMS.length);
    expect(result.totalPages).toBe(3);
  });

  it('filtra por rango de fechas (from y to)', async () => {
    const result = await workHistoryMockService.getWorkHistory({
      from: '2026-11-01',
      to: '2026-11-05',
    });
    // Solo #2029 (2026-11-03)
    expect(result.content).toHaveLength(1);
    expect(result.content[0].serviceRequestId).toBe(2029);
  });

  it('devuelve lista vacía cuando no hay coincidencias de rango', async () => {
    const result = await workHistoryMockService.getWorkHistory({
      from: '2026-10-01',
      to: '2026-10-31',
    });
    expect(result.content).toHaveLength(0);
    expect(result.totalElements).toBe(0);
  });

  it('obtiene el detalle financiero para un servicio existente', async () => {
    const summary = await workHistoryMockService.getFinancialSummary(2045);
    expect(summary).toEqual(MOCK_FINANCIAL_SUMMARIES[2045]);
  });

  it('devuelve detalle financiero completado para los trabajos convertidos', async () => {
    const summary = await workHistoryMockService.getFinancialSummary(2072);
    expect(summary.status).toBe('COMPLETED');
    expect(summary.totalCharged).not.toBeNull();
  });

  it('lanza RESOURCE_NOT_FOUND para un servicio inexistente', async () => {
    await expect(workHistoryMockService.getFinancialSummary(9999)).rejects.toThrow(
      WorkHistoryApiError,
    );
  });
});
