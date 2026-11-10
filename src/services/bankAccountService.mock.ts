/**
 * Mock en memoria de IBankAccountService para desarrollo local offline y tests (Principio V).
 * Replica las validaciones de formato del backend y el enmascarado del CUIT.
 */
import type { IBankAccountService } from './bankAccountService';
import {
  BANK_ACCOUNT_ERROR_MESSAGES,
  BankAccountApiError,
  type BankAccountFieldError,
  type ProfessionalBankAccount,
  type SaveBankAccountRequest,
  type SaveBankAccountResponse,
} from '../types/bankAccount';

export interface IBankAccountMockService extends IBankAccountService {
  /** Quita la cuenta y restaura las liquidaciones pendientes simuladas. */
  reset(): void;
  /** Define la cuenta existente (null = sin cuenta) y cuántas liquidaciones pendientes hay. */
  setState(account: ProfessionalBankAccount | null, pendingCount?: number): void;
}

const INITIAL_PENDING_COUNT = 2;

/** Enmascara como el backend: `20245678453` → `20-******45-3`. */
function maskCuit(digits: string): string {
  return `${digits.slice(0, 2)}-******${digits.slice(8, 10)}-${digits.slice(10)}`;
}

function validate(request: SaveBankAccountRequest): readonly BankAccountFieldError[] {
  const errors: BankAccountFieldError[] = [];
  const cuitDigits = request.holderCuit.replace(/-/g, '');

  if (request.accountType === 'CBU' && !/^\d{22}$/.test(request.accountIdentifier)) {
    errors.push({ field: 'accountIdentifier', message: 'El CBU debe tener 22 dígitos.' });
  }
  if (request.accountType === 'ALIAS' && !/^[A-Za-z0-9.-]{6,20}$/.test(request.accountIdentifier)) {
    errors.push({
      field: 'accountIdentifier',
      message: 'El alias debe tener entre 6 y 20 caracteres alfanuméricos, punto o guion.',
    });
  }
  if (request.holderName.trim().length < 2 || request.holderName.length > 150) {
    errors.push({ field: 'holderName', message: 'El titular debe tener entre 2 y 150 caracteres.' });
  }
  if (!/^\d{11}$/.test(cuitDigits)) {
    errors.push({ field: 'holderCuit', message: 'El CUIT debe tener 11 dígitos.' });
  }
  return errors;
}

class BankAccountMockServiceImpl implements IBankAccountMockService {
  private account: ProfessionalBankAccount | null = null;
  private pendingCount = INITIAL_PENDING_COUNT;

  reset(): void {
    this.account = null;
    this.pendingCount = INITIAL_PENDING_COUNT;
  }

  setState(account: ProfessionalBankAccount | null, pendingCount = 0): void {
    this.account = account;
    this.pendingCount = pendingCount;
  }

  async getBankAccount(): Promise<ProfessionalBankAccount | null> {
    return this.account;
  }

  async updateBankAccount(request: SaveBankAccountRequest): Promise<SaveBankAccountResponse> {
    const errors = validate(request);
    if (errors.length > 0) {
      const onlyCuit = errors.length === 1 && errors[0].field === 'holderCuit';
      const onlyAccount = errors.length === 1 && errors[0].field === 'accountIdentifier';
      const code = onlyCuit
        ? 'INVALID_CUIT_FORMAT'
        : onlyAccount
          ? 'INVALID_BANK_ACCOUNT_FORMAT'
          : 'VALIDATION_ERROR';
      throw new BankAccountApiError(BANK_ACCOUNT_ERROR_MESSAGES[code], code, 400, false, errors);
    }

    const transferredPendingCount = this.pendingCount;
    this.pendingCount = 0;
    this.account = {
      accountType: request.accountType,
      accountIdentifier: request.accountIdentifier,
      holderName: request.holderName.trim(),
      holderCuit: maskCuit(request.holderCuit.replace(/-/g, '')),
      isVerified: true,
      updatedAt: new Date().toISOString(),
    };
    return { ...this.account, transferredPendingCount };
  }
}

export const bankAccountMockService: IBankAccountMockService = new BankAccountMockServiceImpl();
