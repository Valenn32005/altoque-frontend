import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import type { Trade } from '../../../types/auth';
import type { TradesCatalogStatus } from '../../../types/professionalRegistration';
import { TradeMultiSelect } from './TradeMultiSelect';

const TRADES: Trade[] = [
  { code: 'electricidad', name: 'Electricidad' },
  { code: 'plomeria', name: 'Plomería' },
  { code: 'gas', name: 'Gas' },
];

interface HarnessProps {
  status?: TradesCatalogStatus;
  error?: string | null;
  initialSelected?: string[];
  max?: number;
}

function Harness({ status = 'success', error = null, initialSelected = [] }: HarnessProps) {
  const [selectedCodes, setSelectedCodes] = useState(initialSelected);

  return (
    <TradeMultiSelect
      trades={TRADES}
      selectedCodes={selectedCodes}
      status={status}
      error={error}
      onToggle={(code) =>
        setSelectedCodes((current) =>
          current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
        )
      }
      onRetry={vi.fn()}
    />
  );
}

describe('TradeMultiSelect', () => {
  it('muestra las opciones del catálogo y los chips en orden de selección', () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Elegí tus oficios' }));
    fireEvent.click(screen.getByLabelText('Plomería'));
    fireEvent.click(screen.getByLabelText('Electricidad'));

    const chips = screen.getAllByText(/Plomería|Electricidad/).filter((el) => el.className === 'chip');
    expect(chips.map((chip) => chip.textContent)).toEqual(['Plomería', 'Electricidad']);
  });

  it('permite deseleccionar un oficio', () => {
    const { container } = render(<Harness initialSelected={['gas']} />);

    expect(container.querySelectorAll('.chip')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Gas/ }));
    fireEvent.click(screen.getByLabelText('Gas'));

    expect(container.querySelectorAll('.chip')).toHaveLength(0);
    expect(screen.getByText('Elegí tus oficios')).toBeInTheDocument();
  });

  it('deshabilita los oficios no seleccionados al llegar a 8', () => {
    const trades = Array.from({ length: 9 }, (_, index) => ({
      code: `oficio-${index}`,
      name: `Oficio ${index}`,
    }));
    const selected = trades.slice(0, 8).map((trade) => trade.code);

    render(
      <TradeMultiSelect
        trades={trades}
        selectedCodes={selected}
        status="success"
        error={null}
        onToggle={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Oficio 0/ }));
    expect(screen.getByLabelText('Oficio 8')).toBeDisabled();
    expect(screen.getByLabelText('Oficio 0')).not.toBeDisabled();
  });

  it('muestra estados de carga, error y vacío con reintento', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <TradeMultiSelect
        trades={[]}
        selectedCodes={[]}
        status="loading"
        error={null}
        onToggle={vi.fn()}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('button', { name: /Cargando oficios/ })).toBeDisabled();

    rerender(
      <TradeMultiSelect
        trades={[]}
        selectedCodes={[]}
        status="error"
        error="No pudimos cargar los oficios."
        onToggle={vi.fn()}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText('No pudimos cargar los oficios.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();

    rerender(
      <TradeMultiSelect
        trades={[]}
        selectedCodes={[]}
        status="empty"
        error={null}
        onToggle={vi.fn()}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText('No hay oficios disponibles.')).toBeInTheDocument();
  });

  it('no permite texto libre', () => {
    render(<Harness />);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
