import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CancelSolicitudDialog } from './CancelSolicitudDialog';
import { CANCEL_REASON_OPTIONS } from '../../types/solicitud';

const sampleTitle = 'Reparación de canilla';

function renderDialog(props: Partial<Parameters<typeof CancelSolicitudDialog>[0]> = {}) {
  const onConfirm = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn();

  render(
    <CancelSolicitudDialog
      requestTitle={sampleTitle}
      isSubmitting={false}
      apiError={null}
      onCancel={onCancel}
      onConfirm={onConfirm}
      {...props}
    />,
  );

  return { onConfirm, onCancel };
}

describe('CancelSolicitudDialog (US 18)', () => {
  it('muestra los 5 motivos predefinidos y no confirma sin selección', async () => {
    const { onConfirm } = renderDialog();

    for (const option of CANCEL_REASON_OPTIONS) {
      expect(screen.getByText(option.label)).toBeInTheDocument();
    }

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('requiere un motivo y confirma con el motivo seleccionado', async () => {
    const { onConfirm } = renderDialog();

    await userEvent.click(
      screen.getByRole('radio', { name: 'Encontré un profesional por otro medio' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

    expect(onConfirm).toHaveBeenCalledWith('FOUND_OTHER_PROFESSIONAL');
    expect(screen.getByText(sampleTitle)).toBeInTheDocument();
  });

  it('requiere y envía el detalle cuando se elige Otro', async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();
    await user.click(screen.getByRole('radio', { name: 'Otro motivo' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Contanos el motivo');
    await user.type(screen.getByLabelText('¿Cuál es el motivo?'), 'Ya no estoy en la zona');
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));
    expect(onConfirm).toHaveBeenCalledWith('OTHER', 'Ya no estoy en la zona');
  });

  it('cierra con Volver y avisa la irreversibilidad', async () => {
    const { onCancel } = renderDialog();

    expect(screen.getByText(/no se puede deshacer/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('muestra el error del backend y deshabilita los controles mientras envía', () => {
    renderDialog({
      isSubmitting: true,
      apiError: 'Ocurrió un error en el servidor.',
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Ocurrió un error en el servidor.');
    const radiosDisabled = screen
      .getAllByRole('radio')
      .every((radio) => (radio as HTMLInputElement).disabled);
    expect(radiosDisabled).toBe(true);
    expect(screen.getByRole('button', { name: /cancelando/i })).toBeInTheDocument();
  });
});
