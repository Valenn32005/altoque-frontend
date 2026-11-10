/** Tests del "Checkout de billetera virtual" (US 13): simulada, sin saldo ni recarga. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WalletCheckout } from './WalletCheckout';

function renderWallet(overrides: Partial<React.ComponentProps<typeof WalletCheckout>> = {}) {
  const onPay = vi.fn();
  const onBack = vi.fn();
  const utils = render(
    <WalletCheckout
      customerName="Cliente Prueba"
      amount={45000}
      isSubmitting={false}
      submitLabel="Pagar con billetera virtual"
      onPay={onPay}
      onBack={onBack}
      {...overrides}
    />,
  );
  return { onPay, onBack, ...utils };
}

describe('WalletCheckout', () => {
  it('muestra el título, la tarjeta "Tu billetera" con el nombre del cliente y "Cuenta de prueba"', () => {
    renderWallet();

    expect(screen.getByRole('heading', { name: 'Checkout de billetera virtual' })).toBeInTheDocument();
    expect(screen.getByText('Tu billetera')).toBeInTheDocument();
    expect(screen.getByTestId('wallet-customer-name')).toHaveTextContent('Cliente Prueba');
    expect(screen.getByText('Cuenta de prueba')).toBeInTheDocument();
  });

  it('muestra el resumen con el total del servicio y el total a pagar ahora', () => {
    renderWallet();

    expect(screen.getByTestId('wallet-service-total')).toHaveTextContent('45.000,00');
    expect(screen.getByTestId('wallet-pay-now')).toHaveTextContent('45.000,00');
  });

  it('"Pagar con billetera virtual" dispara el pago', async () => {
    const { onPay } = renderWallet();

    await userEvent.click(screen.getByRole('button', { name: 'Pagar con billetera virtual' }));

    expect(onPay).toHaveBeenCalledTimes(1);
  });

  it('"← Volver a los medios de pago" vuelve sin pagar', async () => {
    const { onPay, onBack } = renderWallet();

    await userEvent.click(screen.getByRole('button', { name: '← Volver a los medios de pago' }));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onPay).not.toHaveBeenCalled();
  });

  it('aclara que es una simulación y que no se descuenta ningún saldo', () => {
    renderWallet();
    expect(
      screen.getByText('Simulación de billetera virtual. No se descuenta ningún saldo.'),
    ).toBeInTheDocument();
  });

  it('no muestra saldo ni botones de recarga', () => {
    renderWallet();

    expect(screen.queryByText(/saldo disponible/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /recarg|\+\s*\$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/recarg/i)).not.toBeInTheDocument();
  });

  it('bloquea el botón principal mientras envía', () => {
    renderWallet({ isSubmitting: true, submitLabel: 'Procesando pago...' });
    expect(screen.getByRole('button', { name: /Procesando pago/ })).toBeDisabled();
  });

  it('no usa clases azules', () => {
    const { container } = renderWallet();
    expect(container.innerHTML).not.toMatch(/(?:bg|text|border|ring|from|to|accent)-(?:blue|brand-blue|cyan|teal|sky|indigo)/);
  });
});
