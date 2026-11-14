/**
 * Selector del escenario de cotizaciones del mock en memoria (US-4B).
 * Visible solo con `VITE_ENABLE_MOCK_API=true`.
 */
import type { ChangeEvent } from 'react';
import type { QuotationMockScenario } from '../../utils/quotationMockScenario';
import {
  QUOTATION_MOCK_SCENARIO_OPTIONS,
  setQuotationMockScenario,
} from '../../utils/quotationMockScenario';

export interface QuotationMockScenarioSelectorProps {
  readonly value: QuotationMockScenario;
  readonly onChange: (scenario: QuotationMockScenario) => void;
  readonly className?: string;
}

export function QuotationMockScenarioSelector({
  value,
  onChange,
  className = '',
}: QuotationMockScenarioSelectorProps) {
  if (import.meta.env.VITE_ENABLE_MOCK_API !== 'true') {
    return null;
  }

  const handleChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    const scenario = event.target.value as QuotationMockScenario;
    setQuotationMockScenario(scenario);
    onChange(scenario);
  };

  return (
    <div className={className}>
      <label
        htmlFor="quotation-mock-scenario-selector"
        className="mr-2 text-sm font-medium text-brand-muted"
      >
        Escenario de cotización
      </label>
      <select
        id="quotation-mock-scenario-selector"
        value={value}
        onChange={handleChange}
        className="rounded-lg border border-brand-line bg-white px-3 py-1.5 text-sm text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-blue"
      >
        {QUOTATION_MOCK_SCENARIO_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
