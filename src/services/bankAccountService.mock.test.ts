import { beforeEach, describe, expect, it } from 'vitest';
import { bankAccountMockService } from './bankAccountService.mock';
import { BankAccountApiError, type SaveBankAccountRequest } from '../types/bankAccount';

const valid: SaveBankAccountRequest = {
  accountType: 'CBU',
  accountIdentifier: '0170099220000067894512',
  holderName: 'Carlos Gomez',
  holderCuit: '20245678453',
};

async function rejection(promise: Promise<unknown>): Promise<BankAccountApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(BankAccountApiError);
    return error as BankAccountApiError;
  }
  throw new Error('La operación debía rechazar.');
}

beforeEach(() => {
  bankAccountMockService.reset();
});

describe('bankAccountMockService', () => {
  it('parte sin cuenta (equivale al 204 del backend)', async () => {
    expect(await bankAccountMockService.getBankAccount()).toBeNull();
  });

  it('guarda la cuenta, enmascara el CUIT y transfiere las liquidaciones pendientes una sola vez', async () => {
    const first = await bankAccountMockService.updateBankAccount(valid);
    const second = await bankAccountMockService.updateBankAccount({ ...valid, holderName: 'Carlos G.' });

    expect(first.holderCuit).toBe('20-******45-3');
    expect(first.transferredPendingCount).toBe(2);
    expect(second.transferredPendingCount).toBe(0);
    expect((await bankAccountMockService.getBankAccount())?.holderName).toBe('Carlos G.');
  });

  it('acepta el CUIT con guiones y un alias válido', async () => {
    const result = await bankAccountMockService.updateBankAccount({
      accountType: 'ALIAS',
      accountIdentifier: 'mi.alias-01',
      holderName: 'Ana',
      holderCuit: '20-24567845-3',
    });

    expect(result.holderCuit).toBe('20-******45-3');
    expect(result.accountType).toBe('ALIAS');
  });

  it('rechaza un CUIT mal formado con INVALID_CUIT_FORMAT y su campo', async () => {
    const error = await rejection(bankAccountMockService.updateBankAccount({ ...valid, holderCuit: '123' }));

    expect(error.code).toBe('INVALID_CUIT_FORMAT');
    expect(error.fields.map((f) => f.field)).toEqual(['holderCuit']);
    expect(error.statusCode).toBe(400);
  });

  it('rechaza un CBU de otro largo con INVALID_BANK_ACCOUNT_FORMAT', async () => {
    const error = await rejection(bankAccountMockService.updateBankAccount({ ...valid, accountIdentifier: '123' }));

    expect(error.code).toBe('INVALID_BANK_ACCOUNT_FORMAT');
    expect(error.fields.map((f) => f.field)).toEqual(['accountIdentifier']);
  });

  it('rechaza varios errores a la vez con VALIDATION_ERROR y todos los campos', async () => {
    const error = await rejection(
      bankAccountMockService.updateBankAccount({ ...valid, holderName: 'A', holderCuit: '1' }),
    );

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fields.map((f) => f.field).sort()).toEqual(['holderCuit', 'holderName']);
  });

  it('permite fijar el estado para los tests', async () => {
    bankAccountMockService.setState(null, 5);
    expect((await bankAccountMockService.updateBankAccount(valid)).transferredPendingCount).toBe(5);
  });
});
