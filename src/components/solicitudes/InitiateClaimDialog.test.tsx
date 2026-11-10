import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { InitiateClaimDialog } from './InitiateClaimDialog';

describe('InitiateClaimDialog (US 12)', () => {
  it('renderiza el diálogo con el nombre del profesional, contador de caracteres y advertencia', () => {
    render(
      <InitiateClaimDialog
        isOpen={true}
        professionalName="Martín Sosa"
        isSubmitting={false}
        errorMessage={null}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Iniciar reclamo' })).toBeInTheDocument();
    expect(screen.getByText(/Contanos qué pasó con el trabajo de/)).toBeInTheDocument();
    expect(screen.getByText('Martín Sosa')).toBeInTheDocument();
    expect(
      screen.getByText(/No compartas el código\. Mientras la disputa esté abierta/),
    ).toBeInTheDocument();
    expect(screen.getByText('0/500')).toBeInTheDocument();
  });

  it('permite escribir el motivo y despacha el submit al confirmar', async () => {
    const handleSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <InitiateClaimDialog
        isOpen={true}
        professionalName="Martín Sosa"
        isSubmitting={false}
        errorMessage={null}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />,
    );

    const textarea = screen.getByLabelText(/descripción del problema/i);
    await userEvent.type(textarea, 'El equipo pierde agua dentro del living.');
    expect(screen.getByText('40/500')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /enviar reclamo/i });
    await userEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith('El equipo pierde agua dentro del living.');
  });

  it('cierra el diálogo al pulsar Cancelar o el botón de cierre', async () => {
    const handleClose = vi.fn();
    render(
      <InitiateClaimDialog
        isOpen={true}
        professionalName="Martín Sosa"
        isSubmitting={false}
        errorMessage={null}
        onClose={handleClose}
        onSubmit={vi.fn()}
      />,
    );

    const cancelBtn = screen.getByRole('button', { name: /cancelar/i });
    await userEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);

    const closeBtn = screen.getByRole('button', { name: /cerrar modal/i });
    await userEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(2);
  });
});
