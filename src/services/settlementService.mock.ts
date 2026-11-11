/**
 * Mock en memoria de ISettlementService para desarrollo local offline y tests (Principio V).
 */
import type { ISettlementService, SettlementListParams } from './settlementService';
import {
  SETTLEMENT_ERROR_MESSAGES,
  SettlementApiError,
  type DirectChargeResult,
  type PagedProfessionalSettlementsResponse,
  type ProfessionalSettlementItem,
} from '../types/settlement';

export interface ISettlementMockService extends ISettlementService {
  reset(): void;
  setSettlements(settlements: readonly ProfessionalSettlementItem[]): void;
}

export const INITIAL_MOCK_SETTLEMENTS: readonly ProfessionalSettlementItem[] = [
  {
    id: 301,
    paymentId: 9001,
    serviceRequestId: 12,
    serviceRequestTitle: 'Instalación de aire acondicionado split',
    grossAmount: 18500,
    commissionRate: 0.1,
    commissionAmount: 1850,
    netAmount: 16650,
    directChargeAmount: null,
    totalCollectedAmount: 16650,
    status: 'PENDING_TRANSFER',
    destinationAccountType: null,
    destinationAccountIdentifier: null,
    transferReference: null,
    transferredAt: null,
    createdAt: '2026-11-09T15:00:00Z',
  },
  {
    id: 300,
    paymentId: 9000,
    serviceRequestId: 11,
    serviceRequestTitle: 'Reparación de tablero eléctrico',
    grossAmount: 15000,
    commissionRate: 0.1,
    commissionAmount: 1500,
    netAmount: 13500,
    directChargeAmount: null,
    totalCollectedAmount: 13500,
    status: 'TRANSFERRED',
    destinationAccountType: 'CBU',
    destinationAccountIdentifier: '0170099220000067894512',
    transferReference: 'SIM-TRF-000300',
    transferredAt: '2026-11-05T12:00:00Z',
    createdAt: '2026-11-05T12:00:00Z',
  },
];

class SettlementMockServiceImpl implements ISettlementMockService {
  private settlements: ProfessionalSettlementItem[] = [...INITIAL_MOCK_SETTLEMENTS];

  reset(): void {
    this.settlements = [...INITIAL_MOCK_SETTLEMENTS];
  }

  setSettlements(settlements: readonly ProfessionalSettlementItem[]): void {
    this.settlements = [...settlements];
  }

  async listSettlements(params?: SettlementListParams): Promise<PagedProfessionalSettlementsResponse> {
    const page = params?.page ?? 0;
    const size = params?.size ?? 10;
    if (!Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > 50) {
      throw new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.VALIDATION_ERROR, 'VALIDATION_ERROR', 400);
    }

    const ordered = [...this.settlements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = page * size;
    return {
      content: ordered.slice(start, start + size),
      page,
      size,
      totalElements: ordered.length,
      totalPages: Math.ceil(ordered.length / size),
    };
  }

  async registerDirectCharge(serviceRequestId: number, amount: number): Promise<DirectChargeResult> {
    const index = this.settlements.findIndex((item) => item.serviceRequestId === serviceRequestId);
    if (index < 0) {
      throw new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.RESOURCE_NOT_FOUND, 'RESOURCE_NOT_FOUND', 404);
    }
    if (!Number.isFinite(amount) || amount < 0) {
      throw new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.INVALID_AMOUNT, 'INVALID_AMOUNT', 400);
    }
    const current = this.settlements[index];
    const totalCollectedAmount = Math.round((current.netAmount + amount) * 100) / 100;
    this.settlements[index] = { ...current, directChargeAmount: amount, totalCollectedAmount };
    return {
      serviceRequestId,
      directChargeAmount: amount,
      platformNetAmount: current.netAmount,
      totalCollectedAmount,
      updatedAt: new Date().toISOString(),
    };
  }
}

export const settlementMockService: ISettlementMockService = new SettlementMockServiceImpl();
