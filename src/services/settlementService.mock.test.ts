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

  it('registra el monto cobrado por fuera y devuelve la suma con el neto de la plataforma', async () => {
    const result = await settlementMockService.registerDirectCharge(12, 2500.25);

    expect(result).toMatchObject({ serviceRequestId: 12, directChargeAmount: 2500.25, platformNetAmount: 16650 });
    expect(result.totalCollectedAmount).toBe(19150.25);

    const listed = (await settlementMockService.listSettlements()).content.find((item) => item.serviceRequestId === 12);
    expect(listed?.directChargeAmount).toBe(2500.25);
    expect(listed?.totalCollectedAmount).toBe(19150.25);
  });

  it('rechaza un monto negativo y un trabajo inexistente', async () => {
    await expect(settlementMockService.registerDirectCharge(12, -1)).rejects.toMatchObject({ code: 'INVALID_AMOUNT' });
    await expect(settlementMockService.registerDirectCharge(999, 10)).rejects.toMatchObject({
      code: 'RESOURCE_NOT_FOUND',
    });
    expect(SettlementApiError).toBeDefined();
  });
});
