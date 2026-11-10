import { describe, expect, it } from 'vitest';
import {
  EMPTY_VALUE,
  formatCurrency,
  formatDateTime,
  formatPercent,
  formatRemainingReleaseTime,
  getRemainingRelease,
} from './paymentFormat';

describe('formatCurrency (es-AR, dos decimales)', () => {
  it('formatea con separador de miles, coma decimal y dos decimales', () => {
    expect(formatCurrency(15000)).toBe('$ 15.000,00');
    expect(formatCurrency(12500)).toBe('$ 12.500,00');
    expect(formatCurrency(13500.5)).toBe('$ 13.500,50');
    expect(formatCurrency(0)).toBe('$ 0,00');
    expect(formatCurrency(1234567.891)).toBe('$ 1.234.567,89');
  });

  it('usa un espacio común (no el espacio de no separación de Intl)', () => {
    expect(formatCurrency(15000)).not.toContain(' ');
  });

  it('devuelve el valor vacío para números no finitos', () => {
    expect(formatCurrency(Number.NaN)).toBe(EMPTY_VALUE);
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe(EMPTY_VALUE);
  });
});

describe('formatDateTime (dd/MM/yyyy HH:mm en America/Argentina/Buenos_Aires)', () => {
  it('convierte UTC a hora de Buenos Aires (UTC-3)', () => {
    expect(formatDateTime('2026-11-08T13:00:00Z')).toBe('08/11/2026 10:00');
    expect(formatDateTime('2026-11-08T02:30:00Z')).toBe('07/11/2026 23:30');
  });

  it('usa 24 horas y rellena con ceros', () => {
    expect(formatDateTime('2026-01-05T12:05:00Z')).toBe('05/01/2026 09:05');
    expect(formatDateTime('2026-11-08T03:00:00Z')).toBe('08/11/2026 00:00');
  });

  it('usa siempre la zona de Buenos Aires: el mismo instante da la misma hora y el cambio de día es correcto', () => {
    // 2026-11-09T02:59:59Z todavía es 08/11 en Buenos Aires (UTC-3); un segundo después ya es 09/11.
    expect(formatDateTime('2026-11-09T02:59:59Z')).toBe('08/11/2026 23:59');
    expect(formatDateTime('2026-11-09T03:00:00Z')).toBe('09/11/2026 00:00');
  });

  it('devuelve el valor vacío para fechas inválidas o ausentes', () => {
    expect(formatDateTime('no-es-fecha')).toBe(EMPTY_VALUE);
    expect(formatDateTime(null)).toBe(EMPTY_VALUE);
    expect(formatDateTime(undefined)).toBe(EMPTY_VALUE);
  });
});

describe('getRemainingRelease / formatRemainingReleaseTime', () => {
  const due = '2026-11-11T13:00:00Z';
  const at = (iso: string) => new Date(iso);

  it('calcula horas y minutos restantes hasta releaseDueAt', () => {
    expect(getRemainingRelease(due, at('2026-11-10T01:00:00Z'))).toEqual({
      expired: false,
      hours: 36,
      minutes: 0,
      totalMinutes: 2160,
    });
    expect(getRemainingRelease(due, at('2026-11-11T10:45:00Z'))).toMatchObject({
      expired: false,
      hours: 2,
      minutes: 15,
    });
  });

  it('describe el tiempo restante en español con singular y plural', () => {
    expect(formatRemainingReleaseTime(due, at('2026-11-10T01:00:00Z'))).toBe('Quedan 36 horas');
    expect(formatRemainingReleaseTime(due, at('2026-11-11T10:45:00Z'))).toBe('Quedan 2 horas y 15 minutos');
    expect(formatRemainingReleaseTime(due, at('2026-11-11T11:45:00Z'))).toBe('Queda 1 hora y 15 minutos');
    expect(formatRemainingReleaseTime(due, at('2026-11-11T12:15:00Z'))).toBe('Quedan 45 minutos');
    expect(formatRemainingReleaseTime(due, at('2026-11-11T12:59:00Z'))).toBe('Queda 1 minuto');
  });

  it('indica menos de un minuto cuando faltan segundos', () => {
    expect(formatRemainingReleaseTime(due, at('2026-11-11T12:59:30Z'))).toBe('Queda menos de 1 minuto');
  });

  it('marca la ventana como vencida en el instante exacto y después', () => {
    expect(getRemainingRelease(due, at(due))?.expired).toBe(true);
    expect(formatRemainingReleaseTime(due, at('2026-11-12T00:00:00Z'))).toBe(
      'La ventana de revisión ya venció',
    );
  });

  it('devuelve null o vacío ante una fecha ausente o inválida, sin inventar plazos', () => {
    expect(getRemainingRelease(null, at(due))).toBeNull();
    expect(getRemainingRelease('xx', at(due))).toBeNull();
    expect(formatRemainingReleaseTime(null, at(due))).toBe('');
  });
});

describe('formatPercent', () => {
  it('convierte la fracción decimal de la comisión en porcentaje es-AR', () => {
    expect(formatPercent(0.1)).toBe('10 %');
    expect(formatPercent(0.1)).not.toBe('10%');
    expect(formatPercent(0.125)).toBe('12,5 %');
    expect(formatPercent(0)).toBe('0 %');
  });

  it('devuelve el valor vacío para números no finitos', () => {
    expect(formatPercent(Number.NaN)).toBe(EMPTY_VALUE);
  });
});

