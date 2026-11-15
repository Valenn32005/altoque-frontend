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

  it('filtra por estado HIRED (en curso)', async () => {
    const result = await workHistoryMockService.getWorkHistory({ status: 'HIRED' });
    expect(result.content).toHaveLength(2);
    expect(result.content.every((item) => item.status === 'HIRED')).toBe(true);
  });

  it('filtra por estado COMPLETED (completados)', async () => {
    const result = await workHistoryMockService.getWorkHistory({ status: 'COMPLETED' });
    expect(result.content).toHaveLength(3);
    expect(result.content.every((item) => item.status === 'COMPLETED')).toBe(true);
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

  it('lanza RESOURCE_NOT_FOUND para un servicio inexistente', async () => {
    await expect(workHistoryMockService.getFinancialSummary(9999)).rejects.toThrow(
      WorkHistoryApiError,
    );
  });
});
