import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { settlementService } from '../../services/settlementService';
import { SETTLEMENT_ERROR_MESSAGES, SettlementApiError } from '../../types/settlement';
import { DirectChargeSection } from './DirectChargeSection';

vi.mock('../../services/settlementService', () => ({
  settlementService: { registerDirectCharge: vi.fn() },
}));

const mockedRegister = vi.mocked(settlementService.registerDirectCharge);

function renderSection(overrides: Partial<React.ComponentProps<typeof DirectChargeSection>> = {}) {
  const onSaved = vi.fn();
  render(
    <DirectChargeSection
      serviceRequestId={45}
      netAmount={13500}
      directChargeAmount={null}
      totalCollectedAmount={13500}
      onSaved={onSaved}
      {...overrides}
    />,
  );
  return { onSaved };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('DirectChargeSection', () => {
  it('muestra lo cobrado por la plataforma, "Sin registrar" y el total que informa el backend', () => {
    renderSection();

    expect(screen.getByTestId('direct-charge-platform')).toHaveTextContent('$ 13.500,00');
    expect(screen.getByTestId('direct-charge-amount')).toHaveTextContent('Sin registrar');
    expect(screen.getByTestId('direct-charge-total')).toHaveTextContent('$ 13.500,00');
    expect(screen.getByRole('button', { name: 'Registrar monto cobrado' })).toBeInTheDocument();
  });

  it('con un monto ya registrado lo muestra, suma el total y ofrece editarlo', () => {
    renderSection({ directChargeAmount: 4500.5, totalCollectedAmount: 18000.5 });

    expect(screen.getByTestId('direct-charge-amount')).toHaveTextContent('$ 4.500,50');
    expect(screen.getByTestId('direct-charge-total')).toHaveTextContent('$ 18.000,50');
    expect(screen.getByRole('button', { name: 'Editar monto cobrado' })).toBeInTheDocument();
  });

  it('abre el formulario, muestra la suma total mientras se escribe y guarda el monto', async () => {
    const user = userEvent.setup();
    mockedRegister.mockResolvedValueOnce({
      serviceRequestId: 45,
      directChargeAmount: 4500.5,
      platformNetAmount: 13500,
      totalCollectedAmount: 18000.5,
      updatedAt: '2026-11-10T12:00:00Z',
    });
    const { onSaved } = renderSection();

    await user.click(screen.getByRole('button', { name: 'Registrar monto cobrado' }));
    await user.type(screen.getByLabelText(/Monto total que cobraste por fuera/), '4500,50');

    expect(screen.getByTestId('direct-charge-preview')).toHaveTextContent('$ 18.000,50');
    expect(screen.getByTestId('direct-charge-preview')).toHaveTextContent('$ 13.500,00 de la plataforma');

    await user.click(screen.getByRole('button', { name: 'Guardar monto' }));

    expect(mockedRegister).toHaveBeenCalledWith(45, 4500.5);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Guardar monto' })).not.toBeInTheDocument();
  });

  it('acepta 0 (no cobró nada por fuera)', async () => {
    const user = userEvent.setup();
    mockedRegister.mockResolvedValueOnce({
      serviceRequestId: 45,
      directChargeAmount: 0,
      platformNetAmount: 13500,
      totalCollectedAmount: 13500,
      updatedAt: '2026-11-10T12:00:00Z',
    });
    renderSection();

    await user.click(screen.getByRole('button', { name: 'Registrar monto cobrado' }));
    await user.type(screen.getByLabelText(/Monto total que cobraste por fuera/), '0');
    await user.click(screen.getByRole('button', { name: 'Guardar monto' }));

    expect(mockedRegister).toHaveBeenCalledWith(45, 0);
  });

  it.each([
    ['abc', ''],
    ['-5', '5'],
    ['10,123', '10,12'],
    ['1.2.3', '1,23'],
    ['12a,5b', '12,5'],
    ['4500.50', '4500,50'],
  ])('el campo solo acepta números con coma: escribir "%s" deja "%s"', async (typed, shown) => {
    const user = userEvent.setup();
    renderSection();

    await user.click(screen.getByRole('button', { name: 'Registrar monto cobrado' }));
    await user.type(screen.getByLabelText(/Monto total que cobraste por fuera/), typed);

    expect(screen.getByLabelText(/Monto total que cobraste por fuera/)).toHaveValue(shown);
  });

  it.each(['', ',', 'abc'])('no guarda con "%s" (sin número válido) y no llama al backend', async (typed) => {
    const user = userEvent.setup();
    renderSection();

    await user.click(screen.getByRole('button', { name: 'Registrar monto cobrado' }));
    if (typed !== '') {
      await user.type(screen.getByLabelText(/Monto total que cobraste por fuera/), typed);
    }
    await user.click(screen.getByRole('button', { name: 'Guardar monto' }));

    expect(screen.getByTestId('direct-charge-error')).toHaveTextContent(SETTLEMENT_ERROR_MESSAGES.INVALID_AMOUNT);
    expect(mockedRegister).not.toHaveBeenCalled();
  });

  it('con datos incompletos del listado nunca muestra "undefined": "Sin registrar", total = neto y campo vacío', async () => {
    const user = userEvent.setup();
    renderSection({ directChargeAmount: undefined, totalCollectedAmount: undefined });

    expect(screen.getByTestId('direct-charge-amount')).toHaveTextContent('Sin registrar');
    expect(screen.getByTestId('direct-charge-total')).toHaveTextContent('$ 13.500,00');
    expect(screen.getByRole('button', { name: 'Registrar monto cobrado' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Registrar monto cobrado' }));

    expect(screen.getByLabelText(/Monto total que cobraste por fuera/)).toHaveValue('');
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
  });

  it('muestra el error del servidor y mantiene el formulario abierto', async () => {
    const user = userEvent.setup();
    mockedRegister.mockRejectedValueOnce(
      new SettlementApiError(SETTLEMENT_ERROR_MESSAGES.SERVICE_NOT_FINISHED, 'SERVICE_NOT_FINISHED', 409),
    );
    const { onSaved } = renderSection();

    await user.click(screen.getByRole('button', { name: 'Registrar monto cobrado' }));
    await user.type(screen.getByLabelText(/Monto total que cobraste por fuera/), '100');
    await user.click(screen.getByRole('button', { name: 'Guardar monto' }));

    expect(await screen.findByTestId('direct-charge-error')).toHaveTextContent(
      SETTLEMENT_ERROR_MESSAGES.SERVICE_NOT_FINISHED,
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Guardar monto' })).toBeInTheDocument();
  });

  it('al editar precarga el monto actual y "Cancelar" cierra sin guardar', async () => {
    const user = userEvent.setup();
    renderSection({ directChargeAmount: 2500.25, totalCollectedAmount: 16000.25 });

    await user.click(screen.getByRole('button', { name: 'Editar monto cobrado' }));
    expect(screen.getByLabelText(/Monto total que cobraste por fuera/)).toHaveValue('2500,25');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('button', { name: 'Guardar monto' })).not.toBeInTheDocument();
    expect(mockedRegister).not.toHaveBeenCalled();
  });

  it('no usa el verde de marca: es una pantalla de profesional', () => {
    const { container } = render(
      <DirectChargeSection
        serviceRequestId={1}
        netAmount={1}
        directChargeAmount={null}
        totalCollectedAmount={1}
        onSaved={vi.fn()}
      />,
    );
    expect(container.innerHTML).not.toMatch(/brand-green|green-/);
  });
});
