import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO,
  PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY,
  PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS,
  clearProfessionalSolicitudMockScenario,
  getProfessionalSolicitudMockScenario,
  setProfessionalSolicitudMockScenario,
} from './professionalSolicitudMockScenario';

describe('professionalSolicitudMockScenario', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it('expone las 8 opciones con sus etiquetas', () => {
    expect(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS).toHaveLength(8);
    expect(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS).toEqual([
      { value: 'multi-page', label: 'Varias páginas' },
      { value: 'empty', label: 'Vacío' },
      { value: 'out-of-range', label: 'Página fuera de rango' },
      { value: 'network-error', label: 'Error de red' },
      { value: 'forbidden', label: '403' },
      { value: 'coverage', label: '409' },
      { value: 'expired-session', label: 'Sesión vencida' },
      { value: 'detail-not-found', label: 'Detalle no disponible' },
    ]);
  });

  it('devuelve “multi-page” por defecto cuando no hay valor guardado', () => {
    expect(getProfessionalSolicitudMockScenario()).toBe(
      DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO,
    );
    expect(DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO).toBe('multi-page');
  });

  it('hace round-trip de set/get para cada escenario', () => {
    for (const option of PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS) {
      setProfessionalSolicitudMockScenario(option.value);
      expect(getProfessionalSolicitudMockScenario()).toBe(option.value);
      expect(
        window.sessionStorage.getItem(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY),
      ).toBe(option.value);
    }
  });

  it('clear elimina la clave y vuelve al default', () => {
    setProfessionalSolicitudMockScenario('empty');
    clearProfessionalSolicitudMockScenario();

    expect(
      window.sessionStorage.getItem(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY),
    ).toBeNull();
    expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');
  });

  it('devuelve el default cuando el valor guardado es desconocido', () => {
    window.sessionStorage.setItem(
      PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY,
      'escenario-inexistente',
    );

    expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');
  });

  it('devuelve el default y no lanza si getItem falla', () => {
    vi.spyOn(window.sessionStorage, 'getItem').mockImplementation(() => {
      throw new Error('storage bloqueado');
    });

    expect(() => getProfessionalSolicitudMockScenario()).not.toThrow();
    expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');
  });

  it('no lanza si setItem o removeItem fallan', () => {
    vi.spyOn(window.sessionStorage, 'setItem').mockImplementation(() => {
      throw new Error('storage bloqueado');
    });
    vi.spyOn(window.sessionStorage, 'removeItem').mockImplementation(() => {
      throw new Error('storage bloqueado');
    });

    expect(() => setProfessionalSolicitudMockScenario('empty')).not.toThrow();
    expect(() => clearProfessionalSolicitudMockScenario()).not.toThrow();
  });

  it('no lanza y usa el default si sessionStorage no está disponible', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('storage bloqueado');
    });

    expect(() => getProfessionalSolicitudMockScenario()).not.toThrow();
    expect(getProfessionalSolicitudMockScenario()).toBe('multi-page');
    expect(() => setProfessionalSolicitudMockScenario('coverage')).not.toThrow();
    expect(() => clearProfessionalSolicitudMockScenario()).not.toThrow();
  });
});
