import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  PAYMENT_ERROR_MESSAGES,
  type PaymentErrorCode,
  type PaymentUiError,
} from '../../types/payment';
import { AcceptAndPayDialog, type AcceptAndPayDialogProps } from './AcceptAndPayDialog';

function uiError(code: PaymentErrorCode, isNetworkError = false): PaymentUiError {
  return { code, message: PAYMENT_ERROR_MESSAGES[code], isNetworkError, fields: [] };
}

function renderDialog(overrides: Partial<AcceptAndPayDialogProps> = {}) {
  const props: AcceptAndPayDialogProps = {
    serviceTitle: 'Instalación de aire acondicionado',
    professionalName: 'Juan García',
    amount: 45000,
    remainingQuotations: 2,
    isSubmitting: false,
    error: null,
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
    onRefresh: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<AcceptAndPayDialog {...props} />) };
}

describe('AcceptAndPayDialog (US 13)', () => {
  it('muestra el resumen con el monto del servidor en formato es-AR', () => {
    renderDialog();

    expect(screen.getByTestId('accept-and-pay-service')).toHaveTextContent('Instalación de aire acondicionado');
    expect(screen.getByTestId('accept-and-pay-professional')).toHaveTextContent('Juan García');
    expect(screen.getByTestId('accept-and-pay-amount')).toHaveTextContent('$ 45.000,00');
    expect(screen.getByRole('dialog')).toHaveTextContent('Rechazadas');
    expect(screen.getByRole('dialog')).toHaveTextContent('(2)');
  });

  it('identifica la pasarela como entorno de pruebas', () => {
    renderDialog();

    expect(screen.getByTestId('test-environment-notice')).toHaveTextContent(
      'Entorno de pruebas — No se requieren datos reales de tarjeta',
    );
  });

  it('ofrece los 4 medios simulados con APRO preseleccionado y sin campos de tarjeta', () => {
    renderDialog();

    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => (radio as HTMLInputElement).value)).toEqual(['APRO', 'FUND', 'OTHE', 'WALLET']);
    expect(screen.getByRole('radio', { name: /Tarjeta aprobada/ })).toBeChecked();
    // Ningún campo de texto: no se capturan número, vencimiento ni código de seguridad.
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/número de tarjeta|vencimiento|código de seguridad|cvv/i)).not.toBeInTheDocument();
  });

  it('confirma con el medio elegido', async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();

    await user.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
    await user.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

    expect(props.onConfirm).toHaveBeenCalledWith('WALLET');
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('Cancelar cierra sin confirmar', async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('mientras envía deshabilita el pago, la cancelación y los medios, y muestra el progreso', () => {
    renderDialog({ isSubmitting: true });

    expect(screen.getByRole('button', { name: 'Procesando pago...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });

  it('Escape cancela, salvo mientras se procesa el pago', () => {
    const first = renderDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(first.props.onCancel).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = renderDialog({ isSubmitting: true });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(second.props.onCancel).not.toHaveBeenCalled();
  });

  it('es un diálogo modal accesible con foco inicial en el medio elegido', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName('Contratar y pagar');
    expect(dialog).toHaveAccessibleDescription(/fondos quedan retenidos/);
    expect(screen.getByRole('radio', { name: /Tarjeta aprobada/ })).toHaveFocus();
  });

  it('atrapa el foco con Tab y Shift+Tab dentro del diálogo', async () => {
    const user = userEvent.setup();
    renderDialog();

    const confirm = screen.getByRole('button', { name: 'Aceptar y pagar' });
    confirm.focus();
    await user.tab();
    expect(screen.getByRole('radio', { name: /Tarjeta aprobada/ })).toHaveFocus();

    await user.tab({ shift: true });
    expect(confirm).toHaveFocus();
  });

  it('devuelve el foco al elemento que abrió el diálogo al cerrarse', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { unmount } = renderDialog();
    unmount();

    expect(opener).toHaveFocus();
    opener.remove();
  });

  it('no usa colores de rol profesional (azul de marca) en una pantalla de cliente', () => {
    renderDialog({ error: uiError('PAYMENT_INSUFFICIENT_FUNDS') });

    expect(screen.getByRole('dialog').outerHTML).not.toMatch(/brand-blue|blue-\d00/);
  });

  describe('mensajes de error por código', () => {
    it.each<PaymentErrorCode>([
      'PAYMENT_INSUFFICIENT_FUNDS',
      'PAYMENT_DECLINED_BY_ISSUER',
      'PAYMENT_IN_PROGRESS',
      'PAYMENT_ALREADY_IN_PROGRESS',
      'IDEMPOTENCY_KEY_PAYLOAD_MISMATCH',
      'PAYMENT_ATTEMPT_EXPIRED',
      'PAYMENT_ATTEMPT_COMPENSATED',
      'QUOTATION_CONFLICT',
      'PAYMENT_PERSISTENCE_ERROR',
      'NETWORK_ERROR',
      'SERVER_ERROR',
      'VALIDATION_ERROR',
    ])('muestra el mensaje específico de %s en una alerta', (code) => {
      renderDialog({ error: uiError(code, code === 'NETWORK_ERROR') });

      expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_ERROR_MESSAGES[code]);
    });

    it('ante un rechazo 402 el diálogo sigue abierto y permite pagar de nuevo con otro medio', async () => {
      const user = userEvent.setup();
      const { props } = renderDialog({ error: uiError('PAYMENT_INSUFFICIENT_FUNDS') });

      await user.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      await user.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

      expect(props.onConfirm).toHaveBeenCalledWith('WALLET');
    });

    it('ofrece "Reintentar" cuando el reintento usa la misma clave (red o pago en proceso)', () => {
      const { unmount } = renderDialog({ error: uiError('NETWORK_ERROR', true) });
      expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
      unmount();

      renderDialog({ error: uiError('PAYMENT_IN_PROGRESS') });
      expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
    });

    it('en un conflicto de cotización ofrece actualizar y bloquea el pago', async () => {
      const user = userEvent.setup();
      const { props } = renderDialog({ error: uiError('QUOTATION_CONFLICT') });

      expect(screen.getByRole('button', { name: 'Aceptar y pagar' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Actualizar pantalla' }));

      expect(props.onRefresh).toHaveBeenCalledTimes(1);
    });
  });
});
