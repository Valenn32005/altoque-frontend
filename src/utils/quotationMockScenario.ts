/**
 * Escenario seleccionable del mock en memoria de cotizaciones (US-4B).
 * Usa una clave de `sessionStorage` independiente de la de US-4A para que
 * ambos flujos de mock puedan convivir en la misma pantalla.
 */

export type QuotationMockScenario =
  | 'success'
  | 'validation'
  | 'not-quotable'
  | 'duplicate'
  | 'not-found'
  | 'server-error'
  | 'network-error'
  | 'expired-session';

export const QUOTATION_MOCK_SCENARIO_KEY = 'al_toque_us4b_mock_scenario';

export const DEFAULT_QUOTATION_MOCK_SCENARIO: QuotationMockScenario = 'success';

export interface QuotationMockScenarioOption {
  readonly value: QuotationMockScenario;
  readonly label: string;
}

export const QUOTATION_MOCK_SCENARIO_OPTIONS: readonly QuotationMockScenarioOption[] =
  [
    { value: 'success', label: 'Envío exitoso' },
    { value: 'validation', label: '400 validación' },
    { value: 'not-quotable', label: '409 no cotizable' },
    { value: 'duplicate', label: '409 duplicado' },
    { value: 'not-found', label: '404' },
    { value: 'server-error', label: '500' },
    { value: 'network-error', label: 'Error de red' },
    { value: 'expired-session', label: 'Sesión vencida' },
  ];

const SCENARIO_VALUES: readonly QuotationMockScenario[] =
  QUOTATION_MOCK_SCENARIO_OPTIONS.map((option) => option.value);

function isQuotationMockScenario(value: unknown): value is QuotationMockScenario {
  return (
    typeof value === 'string' &&
    SCENARIO_VALUES.some((scenario) => scenario === value)
  );
}

function getSessionStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Nunca lanza: si `sessionStorage` falla o el valor es inválido, usa el default. */
export function getQuotationMockScenario(): QuotationMockScenario {
  const storage = getSessionStorage();
  if (storage === null) {
    return DEFAULT_QUOTATION_MOCK_SCENARIO;
  }

  try {
    const stored = storage.getItem(QUOTATION_MOCK_SCENARIO_KEY);
    return isQuotationMockScenario(stored)
      ? stored
      : DEFAULT_QUOTATION_MOCK_SCENARIO;
  } catch {
    return DEFAULT_QUOTATION_MOCK_SCENARIO;
  }
}

/** Nunca lanza. */
export function setQuotationMockScenario(scenario: QuotationMockScenario): void {
  const storage = getSessionStorage();
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(QUOTATION_MOCK_SCENARIO_KEY, scenario);
  } catch {
    // El escenario es una ayuda de desarrollo; no debe romper la app.
  }
}

/** Nunca lanza. */
export function clearQuotationMockScenario(): void {
  const storage = getSessionStorage();
  if (storage === null) {
    return;
  }

  try {
    storage.removeItem(QUOTATION_MOCK_SCENARIO_KEY);
  } catch {
    // El escenario es una ayuda de desarrollo; no debe romper la app.
  }
}
