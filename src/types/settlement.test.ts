import { describe, expect, it } from 'vitest';
import { isDirectChargeResult, isPagedProfessionalSettlements } from './settlement';

const base = {
  id: 1,
  paymentId: 101,
  serviceRequestId: 45,
  serviceRequestTitle: 'Instalación de luminarias LED',
  grossAmount: 15000,
  commissionRate: 0.1,
  commissionAmount: 1500,
  netAmount: 13500,
  directChargeAmount: null,
  totalCollectedAmount: 13500,
  status: 'TRANSFERRED',
  destinationAccountType: null,
  destinationAccountIdentifier: null,
  transferReference: null,
  transferredAt: null,
  createdAt: '2026-11-10T15:00:00Z',
};

function pageOf(item: Record<string, unknown>) {
  return { content: [item], page: 0, size: 10, totalElements: 1, totalPages: 1 };
}

describe('isPagedProfessionalSettlements', () => {
  it('acepta una liquidación común', () => {
    expect(isPagedProfessionalSettlements(pageOf(base))).toBe(true);
  });

  it('acepta un pago PENDING (todavía sin liquidación): su id es null', () => {
    expect(isPagedProfessionalSettlements(pageOf({ ...base, id: null, status: 'PENDING' }))).toBe(true);
  });

  it('solo admite id null cuando el estado es PENDING', () => {
    expect(isPagedProfessionalSettlements(pageOf({ ...base, id: null, status: 'TRANSFERRED' }))).toBe(false);
    expect(isPagedProfessionalSettlements(pageOf({ ...base, id: null, status: 'PENDING_TRANSFER' }))).toBe(false);
  });

  it('rechaza un estado desconocido', () => {
    expect(isPagedProfessionalSettlements(pageOf({ ...base, status: 'RETAINED' }))).toBe(false);
  });

  it('acepta un monto cobrado por fuera y rechaza valores que no son números', () => {
    expect(
      isPagedProfessionalSettlements(pageOf({ ...base, directChargeAmount: 4500, totalCollectedAmount: 18000 })),
    ).toBe(true);
    expect(isPagedProfessionalSettlements(pageOf({ ...base, directChargeAmount: '4500' }))).toBe(false);
    expect(isPagedProfessionalSettlements(pageOf({ ...base, totalCollectedAmount: '18000' }))).toBe(false);
  });

  it('tolera un listado sin los campos de cobro por fuera (backend aún sin actualizar)', () => {
    const { directChargeAmount, totalCollectedAmount, ...legacy } = base;
    expect(directChargeAmount).toBeNull();
    expect(totalCollectedAmount).toBe(13500);
    expect(isPagedProfessionalSettlements(pageOf(legacy))).toBe(true);
  });
});

describe('isDirectChargeResult', () => {
  const result = {
    serviceRequestId: 45,
    directChargeAmount: 4500,
    platformNetAmount: 13500,
    totalCollectedAmount: 18000,
    updatedAt: '2026-11-10T12:00:00Z',
  };

  it('valida la respuesta de registrar el cobro por fuera', () => {
    expect(isDirectChargeResult(result)).toBe(true);
    expect(isDirectChargeResult({ ...result, totalCollectedAmount: null })).toBe(false);
    expect(isDirectChargeResult(null)).toBe(false);
  });
});
