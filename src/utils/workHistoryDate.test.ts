import { describe, expect, it } from 'vitest';
import {
  formatCustomPeriodLabel,
  describePeriod,
  formatWorkDate,
  getAllPeriod,
  getCurrentMonthPeriod,
  getMonthAndYearLabel,
  validateDateRange,
} from './workHistoryDate';

describe('workHistoryDate utilities', () => {
  it('obtiene el período del mes en curso correctamente', () => {
    const fixedDate = new Date(2026, 10, 15); // Noviembre 2026
    const period = getCurrentMonthPeriod(fixedDate);

    expect(period.type).toBe('current_month');
    expect(period.from).toBe('2026-11-01');
    expect(period.to).toBe('2026-11-30');
    expect(period.label).toBe('1 nov – 30 nov 2026');
  });

  it('obtiene la etiqueta de mes y año capitalizado', () => {
    const fixedDate = new Date(2026, 10, 15);
    expect(getMonthAndYearLabel(fixedDate)).toBe('Noviembre 2026');
  });

  it('formatea fechas YYYY-MM-DD a formato amigable', () => {
    expect(formatWorkDate('2026-11-13')).toBe('13 nov 2026');
    expect(formatWorkDate('2026-10-01')).toBe('1 oct 2026');
  });

  it('formatea etiquetas de períodos personalizados', () => {
    expect(formatCustomPeriodLabel('2026-10-01', '2026-10-31')).toBe(
      '1 oct – 31 oct 2026',
    );
  });

  it('valida rangos de fecha de inicio y fin', () => {
    expect(validateDateRange('2026-10-01', '2026-10-31').isValid).toBe(true);
    expect(validateDateRange('2026-11-01', '2026-11-01').isValid).toBe(true);

    const inverted = validateDateRange('2026-11-30', '2026-11-01');
    expect(inverted.isValid).toBe(false);
    expect(inverted.error).toContain('no puede ser posterior');

    const missing = validateDateRange('', '2026-11-30');
    expect(missing.isValid).toBe(false);
  });

  it('el período "todos" no limita fechas y se describe sin rango', () => {
    const all = getAllPeriod();
    expect(all.type).toBe('all');
    expect(all.from).toBeUndefined();
    expect(all.to).toBeUndefined();
    expect(describePeriod(all)).toBe('Mostrando todos los trabajos finalizados.');
    expect(describePeriod(getCurrentMonthPeriod(new Date(2026, 10, 15)))).toContain(
      'Mostrando del 1 nov',
    );
  });
});
