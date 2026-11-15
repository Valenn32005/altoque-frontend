import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DatePeriodFilterModal } from './DatePeriodFilterModal';
import type { DatePeriodFilter } from '../../types/workHistory';

const initialFilter: DatePeriodFilter = {
  type: 'current_month',
  from: '2026-11-01',
  to: '2026-11-30',
  label: '1 nov – 30 nov 2026',
};

describe('DatePeriodFilterModal', () => {
  it('no renderiza nada cuando isOpen es false', () => {
    const { container } = render(
      <DatePeriodFilterModal
        isOpen={false}
        currentFilter={initialFilter}
        activeStatusTab="HIRED"
        onApply={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renderiza opciones y aplica selección de este mes', async () => {
    const handleApply = vi.fn();
    const handleClose = vi.fn();

    render(
      <DatePeriodFilterModal
        isOpen={true}
        currentFilter={initialFilter}
        activeStatusTab="COMPLETED"
        onApply={handleApply}
        onClose={handleClose}
      />,
    );

    expect(screen.getByText('¿Qué período querés consultar?')).toBeInTheDocument();
    expect(screen.getByText(/Completados/)).toBeInTheDocument();

    const applyButton = screen.getByRole('button', { name: /Aplicar período/i });
    fireEvent.click(applyButton);

    expect(handleApply).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'current_month' }),
    );
  });

  it('permite seleccionar rango personalizado y valida fechas', async () => {
    const handleApply = vi.fn();
    const user = userEvent.setup();

    render(
      <DatePeriodFilterModal
        isOpen={true}
        currentFilter={initialFilter}
        activeStatusTab="HIRED"
        onApply={handleApply}
        onClose={vi.fn()}
      />,
    );

    const customRadio = screen.getByLabelText(/Rango personalizado/i);
    await user.click(customRadio);

    const fromInput = screen.getByLabelText(/Desde/i);
    const toInput = screen.getByLabelText(/Hasta/i);

    // Ingresar rango invertido
    await user.clear(fromInput);
    await user.type(fromInput, '2026-11-30');
    await user.clear(toInput);
    await user.type(toInput, '2026-11-01');

    const applyButton = screen.getByRole('button', { name: /Aplicar período/i });
    await user.click(applyButton);

    expect(screen.getByText(/no puede ser posterior/i)).toBeInTheDocument();
    expect(handleApply).not.toHaveBeenCalled();

    // Corregir fecha
    await user.clear(fromInput);
    await user.type(fromInput, '2026-10-01');
    await user.clear(toInput);
    await user.type(toInput, '2026-10-31');

    await user.click(applyButton);

    expect(handleApply).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'custom_range',
        from: '2026-10-01',
        to: '2026-10-31',
      }),
    );
  });
});
