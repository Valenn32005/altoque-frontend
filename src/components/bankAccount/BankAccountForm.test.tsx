import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BankAccountForm, type BankAccountFormProps } from './BankAccountForm';

const CBU = '0170099220000067894512';

function renderForm(overrides: Partial<BankAccountFormProps> = {}) {
  const props: BankAccountFormProps = {
    isSubmitting: false,
    onSubmit: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<BankAccountForm {...props} />) };
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('textbox', { name: /^CBU/ }), CBU);
  await user.type(screen.getByLabelText(/Titular de la cuenta/), 'Carlos Gomez');
  await user.type(screen.getByLabelText(/CUIT del titular/), '20-24567845-3');
}

describe('BankAccountForm (US 13)', () => {
  it('parte con CBU elegido, campos vacíos y ayudas de formato', () => {
    renderForm();

    expect(screen.getByRole('radio', { name: 'CBU' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: /^CBU/ })).toHaveValue('');
    expect(screen.getByText('22 dígitos, sin espacios.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar cuenta bancaria' })).toBeInTheDocument();
  });

  it('con datos válidos envía el CUIT sin guiones y el titular recortado', async () => {
    const user = userEvent.setup();
    const { props } = renderForm();

    await user.type(screen.getByRole('textbox', { name: /^CBU/ }), CBU);
    await user.type(screen.getByLabelText(/Titular de la cuenta/), '  Carlos Gomez  ');
    await user.type(screen.getByLabelText(/CUIT del titular/), '20-24567845-3');
    await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));

    expect(props.onSubmit).toHaveBeenCalledWith({
      accountType: 'CBU',
      accountIdentifier: CBU,
      holderName: 'Carlos Gomez',
      holderCuit: '20245678453',
    });
  });

  it('bloquea el envío y muestra los errores por campo si los datos son inválidos', async () => {
    const user = userEvent.setup();
    const { props } = renderForm();

    await user.type(screen.getByRole('textbox', { name: /^CBU/ }), '123');
    await user.type(screen.getByLabelText(/Titular de la cuenta/), 'A');
    await user.type(screen.getByLabelText(/CUIT del titular/), '20345678453');
    await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));

    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('El CBU debe tener exactamente 22 dígitos.')).toBeInTheDocument();
    expect(screen.getByText('El titular debe tener entre 2 y 150 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('El CUIT ingresado no es válido.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^CBU/ })).toHaveAttribute('aria-invalid', 'true');
  });

  it('al enviar vacío pide cada dato', async () => {
    const user = userEvent.setup();
    const { props } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));

    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Ingresá el CUIT del titular.')).toBeInTheDocument();
  });

  it('valida un campo al salir de él (blur) sin esperar al envío', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/CUIT del titular/), '20345678453');
    await user.tab();

    expect(screen.getByText('El CUIT ingresado no es válido.')).toBeInTheDocument();
    expect(screen.queryByText('El CBU debe tener exactamente 22 dígitos.')).not.toBeInTheDocument();
  });

  it('al elegir alias cambia la etiqueta, la ayuda y la validación', async () => {
    const user = userEvent.setup();
    const { props } = renderForm();

    await user.click(screen.getByRole('radio', { name: 'Alias' }));
    expect(screen.getByRole('textbox', { name: /^Alias/ })).toBeInTheDocument();
    expect(screen.getByText(/Entre 6 y 20 caracteres/)).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: /^Alias/ }), 'abc');
    await user.type(screen.getByLabelText(/Titular de la cuenta/), 'Carlos Gomez');
    await user.type(screen.getByLabelText(/CUIT del titular/), '20245678453');
    await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));
    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('El alias debe tener entre 6 y 20 caracteres alfanuméricos, punto o guion.'),
    ).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: /^Alias/ }), 'def.ghi');
    await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));
    expect(props.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ accountType: 'ALIAS', accountIdentifier: 'abcdef.ghi' }),
    );
  });

  it('cambiar el tipo de cuenta limpia el identificador', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByRole('textbox', { name: /^CBU/ }), CBU);
    await user.click(screen.getByRole('radio', { name: 'Alias' }));

    expect(screen.getByRole('textbox', { name: /^Alias/ })).toHaveValue('');
  });

  it('muestra los errores por campo del backend y los quita al editar ese campo', async () => {
    const user = userEvent.setup();
    renderForm({
      serverFieldErrors: { holderCuit: 'El CUIT ingresado no es válido o no cumple el algoritmo.' },
    });

    expect(screen.getByText('El CUIT ingresado no es válido o no cumple el algoritmo.')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/CUIT del titular/), '2');

    expect(screen.queryByText('El CUIT ingresado no es válido o no cumple el algoritmo.')).not.toBeInTheDocument();
  });

  it('precarga tipo, identificador y titular al editar, pero NO el CUIT', () => {
    renderForm({
      initialValues: { accountType: 'ALIAS', accountIdentifier: 'mi.alias.01', holderName: 'Ana Pérez' },
    });

    expect(screen.getByRole('radio', { name: 'Alias' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: /^Alias/ })).toHaveValue('mi.alias.01');
    expect(screen.getByLabelText(/Titular de la cuenta/)).toHaveValue('Ana Pérez');
    expect(screen.getByLabelText(/CUIT del titular/)).toHaveValue('');
  });

  it('mientras guarda deshabilita todo y no reenvía', async () => {
    const user = userEvent.setup();
    const { props } = renderForm({ isSubmitting: true });

    expect(screen.getByRole('button', { name: 'Guardando...' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /^CBU/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Guardando...' }));

    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it('ofrece Cancelar solo si se pasa onCancel', async () => {
    const user = userEvent.setup();
    const { unmount } = renderForm();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
    unmount();

    const onCancel = vi.fn();
    renderForm({ onCancel });
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('no usa el verde de marca (pantalla de profesional) y envía solo con datos completos', async () => {
    const user = userEvent.setup();
    const { props, container } = renderForm();

    expect(container.innerHTML).not.toMatch(/brand-green/);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });
});
