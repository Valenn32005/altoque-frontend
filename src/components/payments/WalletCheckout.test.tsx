import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WalletCheckout } from './WalletCheckout';
import type { WalletResponse } from '../../types/wallet';

const fundedWallet: WalletResponse = { balance: 75000, currency: 'ARS' };

function renderWallet(overrides: Partial<React.ComponentProps<typeof WalletCheckout>> = {}) {
  const onPay = vi.fn();
  const onTopUp = vi.fn().mockResolvedValue(fundedWallet);
  const utils = render(
    <WalletCheckout
      customerName="Cliente Prueba"
      customerEmail="cliente@altoque.com"
      amount={45000}
      wallet={fundedWallet}
      walletStatus="success"
      walletError={null}
      onRetryWallet={vi.fn()}
      isTopUpLoading={false}
      topUpError={null}
      onCloseTopUpError={vi.fn()}
      isSubmitting={false}
      submitLabel="Pagar con billetera virtual"
      onPay={onPay}
      onTopUp={onTopUp}
      {...overrides}
    />,
  );
  return { onPay, onTopUp, ...utils };
}

describe('WalletCheckout', () => {
  it('muestra la billetera del cliente y el saldo remoto destacado', () => {
    renderWallet();
    expect(screen.getByRole('heading', { name: 'Checkout de billetera virtual' })).toBeInTheDocument();
    expect(screen.getByText('Tu billetera')).toBeInTheDocument();
    expect(screen.getByText('cliente@altoque.com')).toBeInTheDocument();
    expect(screen.getByText('Saldo disponible')).toBeInTheDocument();
    expect(screen.getByTestId('wallet-balance')).toHaveTextContent('75.000,00');
    expect(screen.getByTestId('wallet-balance')).toHaveClass('text-brand-green-dark');
  });

  it('la tarjeta de la billetera usa el degradé de marca (verde para cliente, azul para profesional)', () => {
    const green = renderWallet();
    expect(screen.getByTestId('wallet-card').className).toMatch(/from-brand-green to-brand-green-dark/);
    expect(screen.getByTestId('wallet-card').className).not.toContain('${');
    green.unmount();

    renderWallet({ accent: 'blue' });
    expect(screen.getByTestId('wallet-card').className).toMatch(/from-brand-blue to-brand-blue-dark/);
  });

  it('pone el saldo en rojo cuando no alcanza para el pago', () => {
    renderWallet({ wallet: { balance: 100, currency: 'ARS' } });
    expect(screen.getByTestId('wallet-balance')).toHaveClass('text-brand-red');
    expect(screen.getByTestId('wallet-balance')).not.toHaveClass('text-brand-green-dark');
  });

  it('usa "Cuenta AlToque" si falta el correo', () => {
    renderWallet({ customerEmail: null });
    expect(screen.getByText('Cuenta AlToque')).toBeInTheDocument();
  });

  it('muestra esqueleto y error con reintento durante la carga del saldo', async () => {
    const onRetryWallet = vi.fn();
    const { rerender } = renderWallet({ walletStatus: 'loading', wallet: null, onRetryWallet });
    expect(screen.getByRole('status', { name: /saldo/i })).toBeInTheDocument();

    rerender(
      <WalletCheckout
        customerName="Cliente Prueba" customerEmail={null} amount={45000} wallet={null}
        walletStatus="error" walletError="No pudimos cargar tu saldo." onRetryWallet={onRetryWallet}
        isTopUpLoading={false} topUpError={null}
        onCloseTopUpError={vi.fn()} isSubmitting={false} submitLabel="Pagar con billetera virtual"
        onPay={vi.fn()} onTopUp={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar tu saldo.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetryWallet).toHaveBeenCalledTimes(1);
  });

  it('ofrece recargas rápidas: la presionada muestra "Cargando..." y las tres se bloquean mientras se procesa', async () => {
    let finishTopUp: (value: WalletResponse) => void = () => undefined;
    const onTopUp = vi.fn().mockReturnValue(
      new Promise<WalletResponse>((resolve) => {
        finishTopUp = resolve;
      }),
    );
    const user = userEvent.setup();
    const { rerender } = renderWallet({ onTopUp });

    await user.click(screen.getByRole('button', { name: '+ $5.000' }));
    expect(onTopUp).toHaveBeenCalledWith(5000);

    // El padre informa la recarga en curso: solo el botón presionado dice "Cargando...".
    rerender(
      <WalletCheckout
        customerName="Cliente Prueba" customerEmail="cliente@altoque.com" amount={45000}
        wallet={fundedWallet} walletStatus="success" walletError={null} onRetryWallet={vi.fn()}
        isTopUpLoading topUpError={null} onCloseTopUpError={vi.fn()} isSubmitting={false}
        submitLabel="Pagar con billetera virtual" onPay={vi.fn()} onTopUp={onTopUp}
      />,
    );
    expect(screen.getByRole('button', { name: 'Cargando...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '+ $10.000' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '+ $20.000' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeDisabled();

    finishTopUp(fundedWallet);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Cargando...' })).not.toBeInTheDocument());
  });

  it('valida el monto libre (positivo, hasta 2 decimales) sin imponer límites propios', async () => {
    const user = userEvent.setup();
    const { onTopUp } = renderWallet();
    const amountField = screen.getByRole('textbox', { name: 'Otro monto' });

    await user.type(amountField, '0');
    expect(screen.getByText(/monto positivo con hasta dos decimales/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeDisabled();
    await user.clear(amountField);
    await user.type(amountField, '100.001');
    expect(screen.getByText(/monto positivo con hasta dos decimales/i)).toBeInTheDocument();
    expect(onTopUp).not.toHaveBeenCalled();

    // Los límites (mínimo y máximo) los valida el backend: el cliente no los repite.
    await user.clear(amountField);
    await user.type(amountField, '99');
    expect(screen.queryByText(/monto positivo/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeEnabled();
  });

  it.each([
    ['1500.25', 1500.25],
    ['100,10', 100.1],
    ['100.10', 100.1],
  ])('recarga el importe libre "%s" como %s', async (typed, expected) => {
    const user = userEvent.setup();
    const { onTopUp } = renderWallet();

    await user.type(screen.getByRole('textbox', { name: 'Otro monto' }), typed);
    await user.click(screen.getByRole('button', { name: 'Recargar' }));

    await waitFor(() => expect(onTopUp).toHaveBeenCalledWith(expected));
  });

  it('muestra el aviso de saldo insuficiente y deshabilita el pago', () => {
    renderWallet({ wallet: { balance: 100, currency: 'ARS' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      /No te alcanza el saldo para pagar \$\s?45\.000,00\. Podés recargar o elegir otro medio de pago\./,
    );
    expect(screen.getByRole('button', { name: 'Pagar con billetera virtual' })).toBeDisabled();
    expect(screen.queryByTestId('wallet-balance-after')).not.toBeInTheDocument();
  });

  it('resume saldo disponible, total y saldo posterior cuando alcanza', () => {
    renderWallet();
    expect(screen.getByTestId('wallet-service-total')).toHaveTextContent('45.000,00');
    expect(screen.getByTestId('wallet-pay-now')).toHaveTextContent('45.000,00');
    expect(screen.getByTestId('wallet-detail-balance')).toHaveTextContent('75.000,00');
    expect(screen.getByTestId('wallet-balance-after')).toHaveTextContent('30.000,00');
    expect(screen.getByText('Saldo en billetera')).toBeInTheDocument();
  });

  it('muestra un modal de error si falla la recarga', async () => {
    const onCloseTopUpError = vi.fn();
    renderWallet({
      onCloseTopUpError,
      topUpError: {
        code: 'WALLET_BALANCE_LIMIT_EXCEEDED', message: 'La recarga superaría el tope.',
        isNetworkError: false, fields: [],
      },
    });
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('La recarga superaría el tope.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onCloseTopUpError).toHaveBeenCalledTimes(1);
  });

  it('deshabilita el pago durante el envío y al cargar el saldo', () => {
    const { rerender } = renderWallet({ isSubmitting: true, submitLabel: 'Procesando pago...' });
    expect(screen.getByRole('button', { name: /Procesando pago/ })).toBeDisabled();
    rerender(
      <WalletCheckout
        customerName="Cliente" customerEmail={null} amount={45000} wallet={null} walletStatus="loading"
        walletError={null} onRetryWallet={vi.fn()} isTopUpLoading={false}
        topUpError={null} onCloseTopUpError={vi.fn()} isSubmitting={false}
        submitLabel="Pagar con billetera virtual" onPay={vi.fn()} onTopUp={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Pagar con billetera virtual' })).toBeDisabled();
  });

  it('paga y no ofrece un botón redundante para volver a los medios de pago', async () => {
    const { onPay } = renderWallet();
    await userEvent.click(screen.getByRole('button', { name: 'Pagar con billetera virtual' }));
    expect(onPay).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole('button', { name: /Volver a los medios de pago/ }),
    ).not.toBeInTheDocument();
  });

  it('no usa clases azules', () => {
    const { container } = renderWallet();
    expect(container.innerHTML).not.toMatch(/(?:bg|text|border|ring|from|to)-blue-/);
  });
});
