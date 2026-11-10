/** Tests del parseo de importes en pesos (recarga de billetera y costo de visita, US 13). */
import { describe, expect, it } from 'vitest';
import { isValidMoneyAmount, parseMoneyAmount } from './moneyAmount';

describe('parseMoneyAmount', () => {
  it.each([
    ['5000', 5000],
    ['100.10', 100.1],
    ['100,10', 100.1],
    ['1.1', 1.1],
    ['0.07', 0.07],
    ['1234.56', 1234.56],
    ['  250 ', 250],
  ])('acepta "%s" como %s', (raw, expected) => {
    expect(parseMoneyAmount(raw)).toBe(expected);
  });

  it.each(['', ' ', '0', '0.00', '-5', 'abc', '100.001', '1e3', '1,2,3', '10.'])(
    'rechaza "%s"',
    (raw) => {
      expect(parseMoneyAmount(raw)).toBeNull();
    },
  );
});

describe('isValidMoneyAmount', () => {
  it('acepta positivos con hasta 2 decimales, incluso los que fallan con aritmética flotante', () => {
    for (const amount of [1, 1.1, 100.1, 0.07, 1234.56, 50000000]) {
      expect(isValidMoneyAmount(amount)).toBe(true);
    }
  });

  it('rechaza cero, negativos, más de 2 decimales y no finitos', () => {
    for (const amount of [0, -1, 0.001, 100.001, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isValidMoneyAmount(amount)).toBe(false);
    }
  });
});
