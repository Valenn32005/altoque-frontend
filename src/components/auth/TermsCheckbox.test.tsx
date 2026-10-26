import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { TermsCheckbox } from './TermsCheckbox';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('TermsCheckbox', () => {
  it('renderiza la casilla desmarcada por defecto con el texto esperado', () => {
    const handleChange = vi.fn();
    renderWithRouter(
      <TermsCheckbox checked={false} onChange={handleChange} />
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).not.toBeDisabled();
  });

  it('el enlace a Términos y Condiciones tiene target="_blank" y la ruta correcta', () => {
    renderWithRouter(
      <TermsCheckbox checked={false} onChange={vi.fn()} />
    );

    const link = screen.getByRole('link', { name: /Términos y Condiciones/i });
    expect(link).toHaveAttribute('href', TERMS_AND_CONDITIONS_PATH);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('dispara el callback onChange cuando el usuario marca la casilla', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    renderWithRouter(
      <TermsCheckbox checked={false} onChange={handleChange} />
    );

    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('renderiza el estado deshabilitado correctamente', () => {
    renderWithRouter(
      <TermsCheckbox checked={false} onChange={vi.fn()} disabled={true} />
    );

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeDisabled();
  });

  it('muestra mensaje de error accesible cuando se provee la prop error', () => {
    renderWithRouter(
      <TermsCheckbox
        checked={false}
        onChange={vi.fn()}
        error="Debés aceptar los términos para continuar"
      />
    );

    const errorAlert = screen.getByRole('alert');
    expect(errorAlert).toHaveTextContent('Debés aceptar los términos para continuar');

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('aria-invalid', 'true');
  });
});
