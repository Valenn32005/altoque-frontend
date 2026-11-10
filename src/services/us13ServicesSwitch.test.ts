import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('US 13: conmutación real/mock por VITE_ENABLE_MOCK_API', () => {
  it('usa los servicios mock cuando VITE_ENABLE_MOCK_API es "true"', async () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    vi.resetModules();

    const payment = await import('./paymentService');
    const bank = await import('./bankAccountService');
    const settlement = await import('./settlementService');
    const paymentMock = await import('./paymentService.mock');
    const bankMock = await import('./bankAccountService.mock');
    const settlementMock = await import('./settlementService.mock');

    expect(payment.paymentService).toBe(paymentMock.paymentMockService);
    expect(bank.bankAccountService).toBe(bankMock.bankAccountMockService);
    expect(settlement.settlementService).toBe(settlementMock.settlementMockService);
  });

  it('usa los servicios reales cuando VITE_ENABLE_MOCK_API no es "true"', async () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
    vi.resetModules();

    const payment = await import('./paymentService');
    const bank = await import('./bankAccountService');
    const settlement = await import('./settlementService');

    expect(payment.paymentService).toBe(payment.paymentRealService);
    expect(bank.bankAccountService).toBe(bank.bankAccountRealService);
    expect(settlement.settlementService).toBe(settlement.settlementRealService);
  });
});
