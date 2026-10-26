import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearProfessionalSolicitudMockScenario,
  getProfessionalSolicitudMockScenario,
  PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS,
} from '../../utils/professionalSolicitudMockScenario';
import { MockScenarioSelector } from './MockScenarioSelector';

describe('MockScenarioSelector', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    clearProfessionalSolicitudMockScenario();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    clearProfessionalSolicitudMockScenario();
  });

  it('renderiza la etiqueta y las 8 opciones', () => {
    render(
      <MockScenarioSelector value="multi-page" onChange={vi.fn()} />,
    );

    const select = screen.getByLabelText('Escenario de desarrollo');

    expect(select.tagName).toBe('SELECT');
    expect(screen.getAllByRole('option')).toHaveLength(
      PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS.length,
    );
    expect(screen.getAllByRole('option')).toHaveLength(8);
    expect(select).toHaveValue('multi-page');
  });

  it('persiste el escenario y llama a onChange al cambiar', () => {
    const onChange = vi.fn();

    render(
      <MockScenarioSelector value="multi-page" onChange={onChange} />,
    );

    fireEvent.change(screen.getByLabelText('Escenario de desarrollo'), {
      target: { value: 'network-error' },
    });

    expect(getProfessionalSolicitudMockScenario()).toBe('network-error');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('network-error');
  });

  it('no renderiza el control cuando el mock está apagado', () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');

    render(<MockScenarioSelector value="multi-page" onChange={vi.fn()} />);

    expect(
      screen.queryByLabelText('Escenario de desarrollo'),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('aplica la clase recibida al contenedor', () => {
    const { container } = render(
      <MockScenarioSelector
        value="multi-page"
        onChange={vi.fn()}
        className="mt-4"
      />,
    );

    expect(container.firstElementChild).toHaveClass('mt-4');
  });
});
