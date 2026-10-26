import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuotationMockScenarioSelector } from './QuotationMockScenarioSelector';
import {
  clearQuotationMockScenario,
  getQuotationMockScenario,
} from '../../utils/quotationMockScenario';

describe('QuotationMockScenarioSelector (US 4B)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    clearQuotationMockScenario();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    clearQuotationMockScenario();
  });

  it('persiste el escenario y notifica el cambio', () => {
    const onChange = vi.fn();

    render(<QuotationMockScenarioSelector value="success" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Escenario de cotización'), {
      target: { value: 'duplicate' },
    });

    expect(onChange).toHaveBeenCalledWith('duplicate');
    expect(getQuotationMockScenario()).toBe('duplicate');
  });

  it('no se renderiza con el mock apagado', () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');

    const { container } = render(
      <QuotationMockScenarioSelector value="success" onChange={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
