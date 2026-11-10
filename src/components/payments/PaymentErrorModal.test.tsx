/** Tests del modal de error del checkout (US 13). */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  PAYMENT_ERROR_MESSAGES,
  type PaymentErrorCode,
  type PaymentUiError,
} from '../../types/payment';
import { PaymentErrorModal } from './PaymentErrorModal';

function uiError(code: PaymentErrorCode): PaymentUiError {
  return { code, message: PAYMENT_ERROR_MESSAGES[code], isNetworkError: false, fields: [] };
}

function renderModal(code: PaymentErrorCode, withRefresh = true) {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  const utils = render(
    <>
      <button type="button">Botón de la página</button>
      <PaymentErrorModal
        error={uiError(code)}
        onClose={onClose}
        onRefresh={withRefresh ? onRefresh : undefined}
      />
    </>,
  );
  return { onClose, onRefresh, ...utils };
}

describe('PaymentErrorModal', () => {
  it.each([
    ['PAYMENT_INSUFFICIENT_FUNDS', 'Fondos insuficientes'],
    ['PAYMENT_DECLINED_BY_ISSUER', 'Pago rechazado'],
    ['PAYMENT_IN_PROGRESS', 'Pago en curso'],
    ['PAYMENT_ALREADY_IN_PROGRESS', 'Pago en curso'],
    ['QUOTATION_CONFLICT', 'La cotización ya no está disponible'],
    ['NETWORK_ERROR', 'Sin conexión'],
    ['SERVER_ERROR', 'No pudimos procesar el pago'],
  ] as const)('con %s muestra el título "%s" y el mensaje del error', (code, title) => {
    renderModal(code);

    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(dialog).toHaveTextContent(PAYMENT_ERROR_MESSAGES[code]);
  });

  it('nombra y describe el diálogo para los lectores de pantalla', () => {
    renderModal('PAYMENT_INSUFFICIENT_FUNDS');
    const dialog = screen.getByRole('alertdialog', { name: 'Fondos insuficientes' });
    expect(dialog).toHaveAccessibleDescription(PAYMENT_ERROR_MESSAGES.PAYMENT_INSUFFICIENT_FUNDS);
  });

  it('el foco inicial queda dentro del diálogo y "Cerrar" cierra', async () => {
    const { onClose } = renderModal('PAYMENT_DECLINED_BY_ISSUER');

    const close = screen.getByRole('button', { name: 'Cerrar' });
    expect(close).toHaveFocus();
    await userEvent.click(close);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape cierra el modal', async () => {
    const { onClose } = renderModal('PAYMENT_DECLINED_BY_ISSUER');
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('atrapa el foco con Tab y Shift+Tab', async () => {
    renderModal('QUOTATION_CONFLICT');
    const refresh = screen.getByRole('button', { name: 'Volver y actualizar' });
    const close = screen.getByRole('button', { name: 'Cerrar' });

    close.focus();
    await userEvent.tab();
    expect(refresh).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(refresh).toHaveFocus();
  });

  it('ante QUOTATION_CONFLICT ofrece "Volver y actualizar"', async () => {
    const { onRefresh } = renderModal('QUOTATION_CONFLICT');

    await userEvent.click(screen.getByRole('button', { name: 'Volver y actualizar' }));

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('con otros códigos no ofrece "Volver y actualizar"', () => {
    renderModal('PAYMENT_INSUFFICIENT_FUNDS');
    expect(screen.queryByRole('button', { name: 'Volver y actualizar' })).not.toBeInTheDocument();
  });

  it('al cerrarse devuelve el foco al elemento que lo tenía', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    const { unmount } = render(
      <PaymentErrorModal error={uiError('NETWORK_ERROR')} onClose={vi.fn()} />,
    );

    unmount();

    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
