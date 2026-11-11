import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSearchFilters, validateSearchFilters } from './useSearchFilters';

describe('useSearchFilters', () => {
  it('inicializa con valores por defecto y sin errores', () => {
    const { result } = renderHook(() => useSearchFilters());

    expect(result.current.draftFilters.tradeCode).toBe('');
    // Sin orden elegido por defecto: el selector muestra "Ordenar por".
    expect(result.current.draftFilters.sortBy).toBeUndefined();
    expect(result.current.draftFilters.sortOrder).toBeUndefined();
    expect(result.current.appliedFilters.sortBy).toBeUndefined();
    expect(result.current.appliedFilters.tradeCode).toBe('');
    expect(result.current.errors).toEqual({});
    expect(result.current.isValid).toBe(true);
  });

  it('permite actualizar campos del borrador (updateDraft)', () => {
    const { result } = renderHook(() => useSearchFilters());

    act(() => {
      result.current.updateDraft('minVisitCost', 10000);
      result.current.updateDraft('hasDocument', true);
    });

    expect(result.current.draftFilters.minVisitCost).toBe(10000);
    expect(result.current.draftFilters.hasDocument).toBe(true);
    // appliedFilters no debe modificarse todavía
    expect(result.current.appliedFilters.minVisitCost).toBeUndefined();
    expect(result.current.appliedFilters.hasDocument).toBeUndefined();
  });

  it('valida costo mínimo y máximo negativos', () => {
    const errorsMin = validateSearchFilters({
      tradeCode: 'PLOMERIA',
      minVisitCost: -500,
      maxVisitCost: undefined,
      hasDocument: undefined,
      isVerified: undefined,
      sortBy: 'rating',
      sortOrder: 'desc',
    });
    expect(errorsMin.minVisitCost).toBe('El costo mínimo no puede ser negativo.');

    const errorsMax = validateSearchFilters({
      tradeCode: 'PLOMERIA',
      minVisitCost: undefined,
      maxVisitCost: -100,
      hasDocument: undefined,
      isVerified: undefined,
      sortBy: 'rating',
      sortOrder: 'desc',
    });
    expect(errorsMax.maxVisitCost).toBe('El costo máximo no puede ser negativo.');
  });

  it('valida que costo mínimo no supere costo máximo', () => {
    const { result } = renderHook(() => useSearchFilters());

    act(() => {
      result.current.updateDraft('minVisitCost', 20000);
      result.current.updateDraft('maxVisitCost', 10000);
    });

    expect(result.current.isValid).toBe(false);
    expect(result.current.errors.minVisitCost).toBe('El costo mínimo no puede superar al costo máximo.');

    let applied = false;
    act(() => {
      applied = result.current.applyFilters();
    });

    expect(applied).toBe(false);
    expect(result.current.appliedFilters.minVisitCost).toBeUndefined();
  });

  it('aplica filtros exitosamente cuando la validación pasa', () => {
    const { result } = renderHook(() => useSearchFilters());

    act(() => {
      result.current.updateDraft('minVisitCost', 5000);
      result.current.updateDraft('maxVisitCost', 15000);
      result.current.updateDraft('hasDocument', true);
    });

    let applied = false;
    act(() => {
      applied = result.current.applyFilters();
    });

    expect(applied).toBe(true);
    expect(result.current.appliedFilters.minVisitCost).toBe(5000);
    expect(result.current.appliedFilters.maxVisitCost).toBe(15000);
    expect(result.current.appliedFilters.hasDocument).toBe(true);
  });

  it('resetFilters limpia los filtros secundarios preservando el tradeCode', () => {
    const { result } = renderHook(() =>
      useSearchFilters({
        tradeCode: 'ELECTRICISTA',
        minVisitCost: 10000,
        hasDocument: true,
      }),
    );

    act(() => {
      result.current.resetFilters();
    });

    expect(result.current.draftFilters.tradeCode).toBe('ELECTRICISTA');
    expect(result.current.draftFilters.minVisitCost).toBeUndefined();
    expect(result.current.draftFilters.hasDocument).toBeUndefined();
    expect(result.current.appliedFilters.tradeCode).toBe('ELECTRICISTA');
    expect(result.current.appliedFilters.minVisitCost).toBeUndefined();
    expect(result.current.appliedFilters.hasDocument).toBeUndefined();
    expect(result.current.errors).toEqual({});
  });

  it('setTradeCode actualiza el oficio y lo confirma en appliedFilters inmediatamente', () => {
    const { result } = renderHook(() => useSearchFilters());

    act(() => {
      result.current.setTradeCode('GASISTA');
    });

    expect(result.current.draftFilters.tradeCode).toBe('GASISTA');
    expect(result.current.appliedFilters.tradeCode).toBe('GASISTA');
  });
});
