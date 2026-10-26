/**
 * Selector de escenario del mock en memoria (solo con mock activo).
 */
import type { ChangeEvent } from 'react';
import type { ProfessionalSolicitudMockScenario } from '../../utils/professionalSolicitudMockScenario';
import {
  PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS,
  setProfessionalSolicitudMockScenario,
} from '../../utils/professionalSolicitudMockScenario';

export interface MockScenarioSelectorProps {
  readonly value: ProfessionalSolicitudMockScenario;
  readonly onChange: (scenario: ProfessionalSolicitudMockScenario) => void;
  readonly className?: string;
}

export function MockScenarioSelector({
  value,
  onChange,
  className = '',
}: MockScenarioSelectorProps) {
  if (import.meta.env.VITE_ENABLE_MOCK_API !== 'true') {
    return null;
  }

  const handleChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    const scenario = event.target.value as ProfessionalSolicitudMockScenario;
    setProfessionalSolicitudMockScenario(scenario);
    onChange(scenario);
  };

  return (
    <div className={className}>
      <label
        htmlFor="mock-scenario-selector"
        className="mr-2 text-sm font-medium text-brand-muted"
      >
        Escenario de desarrollo
      </label>
      <select
        id="mock-scenario-selector"
        value={value}
        onChange={handleChange}
        className="rounded-md border border-brand-line bg-white px-3 py-1.5 text-sm text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-blue"
      >
        {PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
