import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuotationFormDialog } from './QuotationFormDialog';

function renderDialog(
  props: Partial<Parameters<typeof QuotationFormDialog>[0]> = {},
) {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();

  render(
    <QuotationFormDialog
      requestTitle="Pérdida de agua en la cocina"
      isSubmitting={false}
      apiError={null}
      isRetryable={false}
      onCancel={onCancel}
      onSubmit={onSubmit}
      {...props}
    />,
  );

  return { onSubmit, onCancel };
}

describe('QuotationFormDialog (US 4B)', () => {
  it('enfoca el monto al abrir y muestra las etiquetas del contrato', () => {
    renderDialog();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/Costo estimado/)).toHaveFocus();
    expect(screen.getByLabelText(/Tiempo estimado/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nota para el cliente/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Confirmar envío' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  });

  it('valida los campos requeridos sin llamar a onSubmit', async () => {
    const { onSubmit } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(screen.getByText('El costo es requerido')).toBeInTheDocument();
    expect(
      screen.getByText('El tiempo estimado es requerido'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 'El costo debe ser mayor a cero'],
    ['-5', 'El costo debe ser mayor a cero'],
    ['150.999', 'El costo admite hasta 2 decimales'],
    ['15.000', 'El costo admite hasta 2 decimales'],
    ['abc', 'El costo debe ser un número válido'],
  ])('rechaza el monto %s', async (value, expectedMessage) => {
    const { onSubmit } = renderDialog();

    fireEvent.change(screen.getByLabelText(/Costo estimado/), {
      target: { value },
    });
    fireEvent.change(screen.getByLabelText(/Tiempo estimado/), {
      target: { value: '2' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(screen.getByText(expectedMessage)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 'El tiempo estimado debe ser mayor a cero'],
    ['-1', 'El tiempo estimado debe ser un número de horas (ej. 2 o 1,5)'],
    ['1.555', 'El tiempo estimado debe ser un número de horas (ej. 2 o 1,5)'],
  ])('rechaza las horas %s', async (value, expectedMessage) => {
    const { onSubmit } = renderDialog();

    fireEvent.change(screen.getByLabelText(/Costo estimado/), {
      target: { value: '15000' },
    });
    fireEvent.change(screen.getByLabelText(/Tiempo estimado/), {
      target: { value },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(screen.getByText(expectedMessage)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('envía el payload numérico con la nota recortada', async () => {
    const { onSubmit } = renderDialog();

    await userEvent.type(screen.getByLabelText(/Costo estimado/), '15000');
    await userEvent.type(screen.getByLabelText(/Tiempo estimado/), '2');
    await userEvent.type(
      screen.getByLabelText(/Nota para el cliente/),
      '  Materiales incluidos  ',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(onSubmit).toHaveBeenCalledWith({
      amount: 15000,
      estimatedMinutes: 120,
      note: 'Materiales incluidos',
    });
  });

  it('omite la nota cuando está vacía', async () => {
    const { onSubmit } = renderDialog();

    await userEvent.type(screen.getByLabelText(/Costo estimado/), '15000');
    await userEvent.type(screen.getByLabelText(/Tiempo estimado/), '2');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(onSubmit).toHaveBeenCalledWith({
      amount: 15000,
      estimatedMinutes: 120,
    });
  });

  it('muestra el contador de la nota', async () => {
    renderDialog();

    await userEvent.type(screen.getByLabelText(/Nota para el cliente/), 'Hola');

    expect(screen.getByText('4/2000')).toBeInTheDocument();
  });

  it('muestra el mensaje del backend y permite reintentar solo cuando aplica', async () => {
    const { onSubmit } = renderDialog({
      apiError: 'Ocurrió un error en el servidor.',
      isRetryable: true,
    });

    expect(
      screen.getByText('Ocurrió un error en el servidor.'),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/Costo estimado/), '15000');
    await userEvent.type(screen.getByLabelText(/Tiempo estimado/), '2');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onSubmit).toHaveBeenCalledWith({
      amount: 15000,
      estimatedMinutes: 120,
    });
  });

  it('no muestra Reintentar para errores no reintentables', () => {
    renderDialog({
      apiError: 'Esta solicitud ya no acepta cotizaciones.',
      isRetryable: false,
    });

    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
  });

  it('deshabilita el formulario y avisa mientras hay un envío en curso', () => {
    const { onCancel } = renderDialog({ isSubmitting: true });

    expect(screen.getByLabelText(/Costo estimado/)).toBeDisabled();
    expect(screen.getByLabelText(/Tiempo estimado/)).toBeDisabled();
    expect(screen.getByRole('button', { name: /Enviando/ })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Hay un envío en progreso',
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

describe('QuotationFormDialog — solicitud urgente (TPGDSI-129)', () => {
  it('no muestra el costo de visita en solicitudes normales ni lo envía', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog();

    expect(screen.queryByLabelText(/Costo de visita/)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/Costo estimado/), '15000');
    await user.type(screen.getByLabelText(/Tiempo estimado/), '1');
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(onSubmit).toHaveBeenCalledWith({ amount: 15000, estimatedMinutes: 60 });
  });

  it('muestra el campo prellenado con el costo del perfil y la nota aclaratoria', () => {
    renderDialog({ isUrgent: true, defaultVisitCost: 8000 });

    expect(screen.getByLabelText(/Costo de visita/)).toHaveValue('8000');
    expect(
      screen.getByText('Podés ajustar tu tarifa de visita para esta urgencia.'),
    ).toBeInTheDocument();
  });

  it('envía el costo de visita editado junto con la cotización', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ isUrgent: true, defaultVisitCost: 8000 });

    await user.type(screen.getByLabelText(/Costo estimado/), '15000');
    await user.clear(screen.getByLabelText(/Costo de visita/));
    await user.type(screen.getByLabelText(/Costo de visita/), '12500.50');
    await user.type(screen.getByLabelText(/Tiempo estimado/), '2');
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(onSubmit).toHaveBeenCalledWith({
      amount: 15000,
      estimatedMinutes: 120,
      visitCost: 12500.5,
    });
  });

  it('exige el costo de visita cuando el perfil no tiene uno', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ isUrgent: true, defaultVisitCost: null });

    await user.type(screen.getByLabelText(/Costo estimado/), '15000');
    await user.type(screen.getByLabelText(/Tiempo estimado/), '1');
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(screen.getByText('El costo de visita es requerido')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 'El costo de visita debe ser mayor a cero'],
    ['-5', 'El costo de visita debe ser mayor a cero'],
    ['abc', 'El costo de visita debe ser un número válido'],
    ['10.123', 'El costo de visita admite hasta 2 decimales'],
  ])('rechaza el valor "%s" sin enviar', async (value, message) => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ isUrgent: true, defaultVisitCost: null });

    await user.type(screen.getByLabelText(/Costo estimado/), '15000');
    await user.type(screen.getByLabelText(/Costo de visita/), value);
    await user.type(screen.getByLabelText(/Tiempo estimado/), '1');
    await user.click(screen.getByRole('button', { name: 'Confirmar envío' }));

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

