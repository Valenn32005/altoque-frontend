import { beforeEach, describe, expect, it } from 'vitest';
import { settlementMockService } from './settlementService.mock';
import { SettlementApiError } from '../types/settlement';

beforeEach(() => {
  settlementMockService.reset();
});

describe('settlementMockService', () => {
  it('lista liquidaciones transferidas y sin transferir, la más reciente primero', async () => {
    const result = await settlementMockService.listSettlements();

    expect(result.content.map((s) => s.status)).toEqual(['PENDING_TRANSFER', 'TRANSFERRED']);
    expect(result.totalElements).toBe(2);
    expect(result.content[0].transferredAt).toBeNull();
    expect(result.content[1].transferReference).toBeTruthy();
  });

  it('muestra neto igual a bruto menos comisión', async () => {
    const { content } = await settlementMockService.listSettlements();

    for (const item of content) {
      expect(item.netAmount).toBeCloseTo(item.grossAmount - item.commissionAmount, 2);
    }
  });

  it('pagina y soporta lista vacía', async () => {
    const first = await settlementMockService.listSettlements({ page: 0, size: 1 });
    expect(first.content).toHaveLength(1);
    expect(first.totalPages).toBe(2);

    settlementMockService.setSettlements([]);
    const empty = await settlementMockService.listSettlements();
    expect(empty.content).toEqual([]);
    expect(empty.totalPages).toBe(0);
  });

  it('valida la paginación como el backend', async () => {
    await expect(settlementMockService.listSettlements({ size: 51 })).rejects.toBeInstanceOf(SettlementApiError);
    await expect(settlementMockService.listSettlements({ page: -1 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
