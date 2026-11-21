import { describe, expect, it } from 'vitest';
import {
  customRange,
  longPeriodLabel,
  monthToRange,
  shortPeriodLabel,
  yearToRange,
} from './volumePeriod';

describe('volumePeriod', () => {
  it('convierte un mes en su rango por día, con el último día correcto', () => {
    expect(monthToRange('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30', granularity: 'DAY' });
    expect(monthToRange('2024-02')).toEqual({ from: '2024-02-01', to: '2024-02-29', granularity: 'DAY' });
    expect(monthToRange('2026-13')).toBeNull();
    expect(monthToRange('')).toBeNull();
  });

  it('convierte un año en su rango por mes', () => {
    expect(yearToRange(2026)).toEqual({ from: '2026-01-01', to: '2026-12-31', granularity: 'MONTH' });
    expect(yearToRange(1990)).toBeNull();
    expect(yearToRange(Number.NaN)).toBeNull();
  });

  it('valida el rango libre', () => {
    expect(customRange('2026-01-10', '2026-03-20')).toEqual({ from: '2026-01-10', to: '2026-03-20' });
    expect(customRange('2026-03-20', '2026-01-10')).toBeNull();
    expect(customRange('', '2026-01-10')).toBeNull();
    expect(customRange('2000-01-01', '2026-01-10')).toBeNull();
  });

  it('arma las etiquetas del eje y del tooltip', () => {
    expect(shortPeriodLabel('2026-11-05')).toBe('5');
    expect(shortPeriodLabel('2026-03')).toBe('mar');
    expect(longPeriodLabel('2026-11-05')).toBe('5 nov 2026');
    expect(longPeriodLabel('2026-03')).toBe('mar 2026');
  });
});
