/**
 * Tests del formulario de tarjeta del checkout (US 13): tarjeta visual, validaciones,
 * resultado según el número (APRO/OTHE/FUND) y seguridad de datos. Los datos de tarjeta son decorativos y
 * solo se usan valores obviamente falsos.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CardPaymentForm } from './CardPaymentForm';

const FAKE_NUMBER = '1111222233334444';
const FAKE_CVV = '123';

function renderForm(overrides: Partial<React.ComponentProps<typeof CardPaymentForm>> = {}) {
  const onSubmit = vi.fn();
  const utils = render(
    <CardPaymentForm
      isSubmitting={false}
      submitLabel="Pagar con tarjeta de prueba →"
      onSubmit={onSubmit}
      {...overrides}
    />,
  );
  return { onSubmit, ...utils };
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Número de tarjeta'), FAKE_NUMBER);
  await user.type(screen.getByLabelText('Vencimiento'), '1230');
  await user.type(screen.getByLabelText('Titular'), 'ana prueba');
  await user.type(screen.getByLabelText('CVV'), FAKE_CVV);
}

describe('CardPaymentForm', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-11-10T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra los cuatro campos con sus ayudas y sin autocompletado', () => {
    renderForm();

    const number = screen.getByLabelText('Número de tarjeta');
    expect(number).toHaveAttribute('placeholder', '1234 5678 9012 3456');
    expect(number).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText('Vencimiento')).toHaveAttribute('placeholder', 'MM/AA');
    expect(screen.getByLabelText('Titular')).toHaveAttribute(
      'placeholder',
      'Como figura en la tarjeta',
    );
    expect(screen.getByLabelText('CVV')).toHaveAttribute('placeholder', '123');
    for (const label of ['Número de tarjeta', 'Vencimiento', 'Titular', 'CVV']) {
      expect(screen.getByLabelText(label)).toHaveAttribute('autocomplete', 'off');
    }
  });

  it('la tarjeta visual refleja lo escrito y agrupa el número de a 4 dígitos', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    expect(screen.getByTestId('card-visual-number')).toHaveTextContent('•••• •••• •••• ••••');
    await fillValid(user);

    expect(screen.getByTestId('card-visual-number')).toHaveTextContent('1111 2222 3333 4444');
    expect(screen.getByTestId('card-visual-expiry')).toHaveTextContent('12/30');
    expect(screen.getByTestId('card-visual-name')).toHaveTextContent('ANA PRUEBA');
    // El CVV no se muestra en la tarjeta.
    expect(screen.getByTestId('card-visual-number').parentElement).not.toHaveTextContent(FAKE_CVV);
  });

  it('el número y el CVV aceptan solo dígitos y respetan su largo máximo', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    await user.type(screen.getByLabelText('Número de tarjeta'), '1111ab-2222 3333 4444 55');
    await user.type(screen.getByLabelText('CVV'), '12a345');

    expect(screen.getByLabelText('Número de tarjeta')).toHaveValue('1111 2222 3333 4444');
    expect(screen.getByLabelText('CVV')).toHaveValue('123');
  });

  it('al salir de un campo vacío muestra "Requerido" asociado con aria-describedby', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    const number = screen.getByLabelText('Número de tarjeta');
    await user.click(number);
    await user.tab();

    expect(number).toHaveAccessibleDescription('Requerido');
    expect(number).toHaveAttribute('aria-invalid', 'true');
  });

  it.each([
    ['Número de tarjeta', '1111', '16 dígitos'],
    ['Vencimiento', '123', 'Formato MM/AA'],
    ['Vencimiento', '1330', 'Mes inválido'],
    ['Vencimiento', '0120', 'Tarjeta vencida'],
    ['Titular', 'ab', 'Nombre muy corto'],
    ['CVV', '12', '3 dígitos'],
  ])('%s con "%s" muestra "%s" al salir del campo', async (label, value, message) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    const field = screen.getByLabelText(label);
    await user.type(field, value);
    await user.tab();

    expect(field).toHaveAccessibleDescription(message);
  });

  it('no avisa errores de un campo que todavía no se tocó', () => {
    renderForm();
    expect(screen.queryByText('Requerido')).not.toBeInTheDocument();
  });

  it('no muestra chips para simular el resultado', () => {
    renderForm();

    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByText('Simulá el resultado')).not.toBeInTheDocument();
  });

  it('indica con qué números de prueba se aprueba, se rechaza o falta saldo', () => {
    renderForm();
    const notice = screen.getByTestId('card-simulation-notice');
    expect(notice).toHaveTextContent(/3333.*aprueba/i);
    expect(notice).toHaveTextContent(/1111.*rechaza/i);
    expect(notice).toHaveTextContent(/2222.*fondos insuficientes/i);
  });

  it.each([
    ['3333333333333333', 'APRO'],
    ['1111111111111111', 'OTHE'],
    ['2222222222222222', 'FUND'],
    ['4111111111111234', 'APRO'],
  ])('con la tarjeta %s y datos válidos emite %s', async (number, code) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onSubmit } = renderForm();

    await user.type(screen.getByLabelText('Número de tarjeta'), number);
    await user.type(screen.getByLabelText('Vencimiento'), '1230');
    await user.type(screen.getByLabelText('Titular'), 'ana prueba');
    await user.type(screen.getByLabelText('CVV'), FAKE_CVV);
    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta de prueba →' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(code);
  });

  it('solo emite el código del método: ningún dato de tarjeta sale del formulario', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onSubmit } = renderForm();

    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta de prueba →' }));

    expect(onSubmit.mock.calls[0]).toEqual(['APRO']);
    const serialized = JSON.stringify(onSubmit.mock.calls);
    expect(serialized).not.toContain(FAKE_NUMBER);
    expect(serialized).not.toContain('ANA PRUEBA');
    expect(serialized).not.toContain('12/30');
  });

  it('con errores marca todos los campos, muestra los errores y no envía', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onSubmit } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta de prueba →' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText('Requerido')).toHaveLength(4);
    for (const label of ['Número de tarjeta', 'Vencimiento', 'Titular', 'CVV']) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true');
    }
  });

  it('el botón muestra la etiqueta recibida y se bloquea mientras envía', () => {
    renderForm({ isSubmitting: true, submitLabel: 'Procesando pago...' });

    const button = screen.getByRole('button', { name: /Procesando pago/ });
    expect(button).toBeDisabled();
  });

  it('no usa localStorage ni sessionStorage ni registra datos en consola', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    const { onSubmit } = renderForm();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta de prueba →' }));

    expect(onSubmit).toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    setItem.mockRestore();
    consoleSpies.forEach((spy) => spy.mockRestore());
  });

  it('descarta lo escrito al desmontarse', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = renderForm();
    await fillValid(user);
    unmount();

    render(
      <CardPaymentForm isSubmitting={false} submitLabel="Pagar" onSubmit={vi.fn()} />,
    );
    expect(screen.getByLabelText('Número de tarjeta')).toHaveValue('');
    expect(screen.getByLabelText('CVV')).toHaveValue('');
  });

  it('no usa clases azules', () => {
    const { container } = renderForm();
    expect(container.innerHTML).not.toMatch(/(?:bg|text|border|ring|from|to|accent)-(?:blue|brand-blue|cyan|teal|sky|indigo)/);
  });
});
