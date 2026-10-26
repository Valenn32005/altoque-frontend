/**
 * Escenario seleccionable del mock en memoria de US-4A.
 * Se persiste en `sessionStorage` para conservarlo al navegar entre el
 * listado y el detalle, sin reiniciar la aplicación.
 */

export type ProfessionalSolicitudMockScenario =
  | 'multi-page'
  | 'empty'
  | 'out-of-range'
  | 'network-error'
  | 'forbidden'
  | 'coverage'
  | 'expired-session'
  | 'detail-not-found';

export const PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY =
  'al_toque_us4a_mock_scenario';

export const DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO: ProfessionalSolicitudMockScenario =
  'multi-page';

export interface ProfessionalSolicitudMockScenarioOption {
  readonly value: ProfessionalSolicitudMockScenario;
  readonly label: string;
}

export const PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS: readonly ProfessionalSolicitudMockScenarioOption[] =
  [
    { value: 'multi-page', label: 'Varias páginas' },
    { value: 'empty', label: 'Vacío' },
    { value: 'out-of-range', label: 'Página fuera de rango' },
    { value: 'network-error', label: 'Error de red' },
    { value: 'forbidden', label: '403' },
    { value: 'coverage', label: '409' },
    { value: 'expired-session', label: 'Sesión vencida' },
    { value: 'detail-not-found', label: 'Detalle no disponible' },
  ];

const SCENARIO_VALUES: readonly ProfessionalSolicitudMockScenario[] =
  PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS.map((option) => option.value);

function isProfessionalSolicitudMockScenario(
  value: unknown,
): value is ProfessionalSolicitudMockScenario {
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
    // En modo privado o con storage bloqueado, el mock usa el default.
    return null;
  }
}

/** Nunca lanza: si `sessionStorage` falla o el valor es inválido, devuelve el default. */
export function getProfessionalSolicitudMockScenario(): ProfessionalSolicitudMockScenario {
  const storage = getSessionStorage();
  if (storage === null) {
    return DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO;
  }

  try {
    const stored = storage.getItem(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY);
    return isProfessionalSolicitudMockScenario(stored)
      ? stored
      : DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO;
  } catch {
    return DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO;
  }
}

/** Nunca lanza. */
export function setProfessionalSolicitudMockScenario(
  scenario: ProfessionalSolicitudMockScenario,
): void {
  const storage = getSessionStorage();
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY, scenario);
  } catch {
    // El escenario es una ayuda de desarrollo; no debe romper la app.
  }
}

/** Nunca lanza. */
export function clearProfessionalSolicitudMockScenario(): void {
  const storage = getSessionStorage();
  if (storage === null) {
    return;
  }

  try {
    storage.removeItem(PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY);
  } catch {
    // El escenario es una ayuda de desarrollo; no debe romper la app.
  }
}
