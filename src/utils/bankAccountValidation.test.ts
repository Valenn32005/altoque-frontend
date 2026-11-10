import { describe, expect, it } from 'vitest';
import {
  ensureMaskedCuit,
  maskCuit,
  sanitizeCuit,
  validateAlias,
  validateBankAccount,
  validateCbu,
  validateCuit,
} from './bankAccountValidation';

const CBU = '0170099220000067894512';

describe('sanitizeCuit', () => {
  it('quita guiones y espacios', () => {
    expect(sanitizeCuit('20-24567845-3')).toBe('20245678453');
    expect(sanitizeCuit(' 20245678453 ')).toBe('20245678453');
  });
});

describe('validateCuit (módulo 11 de AFIP, igual que CuitValidator del backend)', () => {
  it.each(['20245678453', '20-24567845-3', '20123456786', '20-12345678-6'])('acepta el CUIT válido %s', (cuit) => {
    expect(validateCuit(cuit)).toBe(true);
  });

  it('rechaza dígito verificador incorrecto', () => {
    expect(validateCuit('20345678453')).toBe(false);
    expect(validateCuit('20245678454')).toBe(false);
  });

  it('rechaza largos distintos de 11 y caracteres no numéricos', () => {
    expect(validateCuit('2024567845')).toBe(false);
    expect(validateCuit('202456784531')).toBe(false);
    expect(validateCuit('2024567845A')).toBe(false);
    expect(validateCuit('')).toBe(false);
    expect(validateCuit('   ')).toBe(false);
  });

  it('rechaza el caso en que el verificador calculado es 10', () => {
    // Se busca un prefijo de 10 dígitos cuyo verificador calculado sea 10: ningún dígito final lo satisface.
    const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    let found: string | null = null;
    for (let i = 0; i < 1000 && found === null; i += 1) {
      const candidate = `20${String(i).padStart(8, '0')}`;
      const sum = candidate.split('').reduce((acc, d, idx) => acc + Number(d) * weights[idx], 0);
      if (11 - (sum % 11) === 10) {
        found = candidate;
      }
    }
    expect(found).not.toBeNull();
    for (let dv = 0; dv <= 9; dv += 1) {
      expect(validateCuit(`${found}${dv}`)).toBe(false);
    }
  });
});

describe('maskCuit', () => {
  it('enmascara como el backend: 20-******45-3', () => {
    expect(maskCuit('20245678453')).toBe('20-******45-3');
    expect(maskCuit('20-24567845-3')).toBe('20-******45-3');
  });

  it('nunca devuelve el CUIT completo, ni siquiera con un largo inválido', () => {
    expect(maskCuit('123')).toBe('******');
    expect(maskCuit('')).toBe('******');
  });
});

describe('validateCbu', () => {
  it('acepta exactamente 22 dígitos', () => {
    expect(validateCbu(CBU)).toBe(true);
    expect(validateCbu(` ${CBU} `)).toBe(true);
  });

  it('rechaza otros largos y caracteres no numéricos', () => {
    expect(validateCbu(CBU.slice(1))).toBe(false);
    expect(validateCbu(`${CBU}1`)).toBe(false);
    expect(validateCbu('01700992200000678945A2')).toBe(false);
    expect(validateCbu('')).toBe(false);
  });
});

describe('validateAlias', () => {
  it('acepta de 6 a 20 caracteres alfanuméricos, punto o guion', () => {
    expect(validateAlias('mi.alias-01')).toBe(true);
    expect(validateAlias('abcdef')).toBe(true);
    expect(validateAlias('a'.repeat(20))).toBe(true);
  });

  it('rechaza largos fuera de rango y caracteres inválidos', () => {
    expect(validateAlias('abcde')).toBe(false);
    expect(validateAlias('a'.repeat(21))).toBe(false);
    expect(validateAlias('con espacio')).toBe(false);
    expect(validateAlias('ñandú.123')).toBe(false);
    expect(validateAlias('')).toBe(false);
  });
});

describe('validateBankAccount', () => {
  const valid = {
    accountType: 'CBU' as const,
    accountIdentifier: CBU,
    holderName: 'Carlos Gomez',
    holderCuit: '20245678453',
  };

  it('devuelve un objeto vacío cuando todo es válido', () => {
    expect(validateBankAccount(valid)).toEqual({});
    expect(validateBankAccount({ ...valid, accountType: 'ALIAS', accountIdentifier: 'mi.alias' })).toEqual({});
  });

  it('informa el error de cada campo por separado', () => {
    const errors = validateBankAccount({
      accountType: 'CBU',
      accountIdentifier: '123',
      holderName: 'A',
      holderCuit: '20345678453',
    });

    expect(Object.keys(errors).sort()).toEqual(['accountIdentifier', 'holderCuit', 'holderName']);
    expect(errors.accountIdentifier).toBe('El CBU debe tener exactamente 22 dígitos.');
    expect(errors.holderName).toBe('El titular debe tener entre 2 y 150 caracteres.');
    expect(errors.holderCuit).toBe('El CUIT ingresado no es válido.');
  });

  it('valida el identificador según el tipo elegido', () => {
    // Un CBU de 22 dígitos no es un alias válido (excede los 20 caracteres), igual que en el backend.
    expect(validateBankAccount({ ...valid, accountType: 'ALIAS', accountIdentifier: CBU }).accountIdentifier).toBeDefined();
    expect(validateBankAccount({ ...valid, accountType: 'CBU', accountIdentifier: 'mi.alias' }).accountIdentifier).toBe(
      'El CBU debe tener exactamente 22 dígitos.',
    );
    expect(validateBankAccount({ ...valid, accountType: 'ALIAS', accountIdentifier: 'ab' }).accountIdentifier).toBe(
      'El alias debe tener entre 6 y 20 caracteres alfanuméricos, punto o guion.',
    );
  });

  it('valida el titular con el largo ya recortado y un máximo de 150', () => {
    expect(validateBankAccount({ ...valid, holderName: '  A  ' }).holderName).toBeDefined();
    expect(validateBankAccount({ ...valid, holderName: 'x'.repeat(151) }).holderName).toBeDefined();
    expect(validateBankAccount({ ...valid, holderName: 'x'.repeat(150) }).holderName).toBeUndefined();
  });

  it('pide el CUIT cuando está vacío', () => {
    expect(validateBankAccount({ ...valid, holderCuit: '' }).holderCuit).toBe('Ingresá el CUIT del titular.');
  });
});

describe('ensureMaskedCuit', () => {
  it('respeta un CUIT que ya viene enmascarado', () => {
    expect(ensureMaskedCuit('20-******45-3')).toBe('20-******45-3');
  });

  it('enmascara un CUIT completo que llegara por error, con o sin guiones', () => {
    expect(ensureMaskedCuit('20245678453')).toBe('20-******45-3');
    expect(ensureMaskedCuit('20-24567845-3')).toBe('20-******45-3');
  });
});

