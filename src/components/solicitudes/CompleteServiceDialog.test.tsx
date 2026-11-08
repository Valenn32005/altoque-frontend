import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CompleteServiceDialog } from './CompleteServiceDialog';

function renderDialog(
  props: Partial<Parameters<typeof CompleteServiceDialog>[0]> = {},
) {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();

  render(
    <CompleteServiceDialog
      jobTitle="Cambio de bajada de agua"
      isSubmitting={false}
      apiError={null}
      onCancel={onCancel}
      onSubmit={onSubmit}
      {...props}
    />,
  );

  return { onSubmit, onCancel };
}

describe('CompleteServiceDialog (US 11)', () => {
  it('enfoca el código y muestra las etiquetas del contrato', () => {
    renderDialog();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/Código de confirmación/)).toHaveFocus();
    expect(
      screen.getByRole('button', { name: 'Marcar como finalizado' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  });

  it('exige el código antes de enviar', async () => {
    const { onSubmit } = renderDialog();

    await userEvent.click(
      screen.getByRole('button', { name: 'Marcar como finalizado' }),
    );

    expect(
      screen.getByText('El código de confirmación es obligatorio'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(['12345', '1234567', 'abc123', '12 3456'])(
    'rechaza el formato inválido %s',
    async (value) => {
      const { onSubmit } = renderDialog();

      fireEvent.change(screen.getByLabelText(/Código de confirmación/), {
        target: { value },
      });
      await userEvent.click(
        screen.getByRole('button', { name: 'Marcar como finalizado' }),
      );

      expect(
        screen.getByText('El código debe tener exactamente 6 dígitos'),
      ).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it('envía el código de 6 dígitos', async () => {
    const { onSubmit } = renderDialog();

    await userEvent.type(
      screen.getByLabelText(/Código de confirmación/),
      '482913',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Marcar como finalizado' }),
    );

    expect(onSubmit).toHaveBeenCalledWith('482913');
  });

  it('muestra el error del backend', () => {
    renderDialog({
      apiError: 'El código de confirmación es incorrecto.',
    });

    expect(
      screen.getByText('El código de confirmación es incorrecto.'),
    ).toBeInTheDocument();
  });

  it('deshabilita el formulario y avisa mientras hay una finalización en curso', () => {
    const { onCancel } = renderDialog({ isSubmitting: true });

    expect(screen.getByLabelText(/Código de confirmación/)).toBeDisabled();
    expect(screen.getByRole('button', { name: /Finalizando/ })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Hay una finalización en progreso',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('cierra con Escape', () => {
    const { onCancel } = renderDialog();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
