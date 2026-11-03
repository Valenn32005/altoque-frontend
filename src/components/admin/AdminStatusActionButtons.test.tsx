import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminStatusActionButtons } from './AdminStatusActionButtons';

describe('AdminStatusActionButtons', () => {
  it('muestra la insignia inmutable y ninguna acción si el reporte no está pendiente', () => {
    const { rerender } = render(
      <AdminStatusActionButtons status="REVISADO" onChangeStatus={vi.fn()} />,
    );

    expect(screen.getByText('Revisado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Marcar como revisado/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Desestimar/i })).not.toBeInTheDocument();

    rerender(<AdminStatusActionButtons status="DESESTIMADO" onChangeStatus={vi.fn()} />);

    expect(screen.getByText('Desestimado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Marcar como revisado/i })).not.toBeInTheDocument();
  });

  it('permite marcar como revisado directamente llamando a onChangeStatus("REVISADO")', async () => {
    const user = userEvent.setup();
    const handleChangeStatus = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminStatusActionButtons status="PENDIENTE" onChangeStatus={handleChangeStatus} />,
    );

    const markBtn = screen.getByRole('button', { name: /Marcar como revisado/i });
    await user.click(markBtn);

    expect(handleChangeStatus).toHaveBeenCalledWith('REVISADO');
  });

  it('solicita confirmación antes de desestimar el reporte', async () => {
    const user = userEvent.setup();
    const handleChangeStatus = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminStatusActionButtons status="PENDIENTE" onChangeStatus={handleChangeStatus} />,
    );

    const dismissBtn = screen.getByRole('button', { name: /Desestimar/i });
    await user.click(dismissBtn);

    // Debe mostrar el diálogo de confirmación
    expect(
      screen.getByText(/¿Confirmás que deseás desestimar este reporte/),
    ).toBeInTheDocument();

    // Cancelar
    const cancelBtn = screen.getByRole('button', { name: /Cancelar/i });
    await user.click(cancelBtn);
    expect(handleChangeStatus).not.toHaveBeenCalled();

    // Volver a hacer clic y confirmar
    await user.click(screen.getByRole('button', { name: /Desestimar/i }));
    const confirmBtn = screen.getByRole('button', { name: /Confirmar/i });
    await user.click(confirmBtn);

    expect(handleChangeStatus).toHaveBeenCalledWith('DESESTIMADO');
  });

  it('bloquea los botones durante el procesamiento', () => {
    render(
      <AdminStatusActionButtons
        status="PENDIENTE"
        onChangeStatus={vi.fn()}
        isUpdating={true}
      />,
    );

    expect(screen.getByRole('button', { name: /Marcar como revisado/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Desestimar/i })).toBeDisabled();
  });

  it('muestra mensaje "El reporte ya fue procesado." y ejecuta recarga ante error 409', async () => {
    const user = userEvent.setup();
    const mockReload = vi.fn();
    const error409 = { status: 409, message: 'Conflict: INVALID_STATUS_TRANSITION' };
    const handleChangeStatus = vi.fn().mockRejectedValue(error409);

    render(
      <AdminStatusActionButtons
        status="PENDIENTE"
        onChangeStatus={handleChangeStatus}
        onReload={mockReload}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Marcar como revisado/i }));

    await waitFor(() => {
      expect(screen.getByText('El reporte ya fue procesado.')).toBeInTheDocument();
    });

    expect(mockReload).toHaveBeenCalledTimes(1);
  });
});
