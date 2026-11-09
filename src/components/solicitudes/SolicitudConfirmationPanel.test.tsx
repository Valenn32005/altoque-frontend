import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SolicitudConfirmationPanel } from './SolicitudConfirmationPanel';

describe('SolicitudConfirmationPanel (US 12)', () => {
  it('renderiza el código de 6 dígitos, badge de estado y sección de no conformidad cuando no hay reclamo', async () => {
    const handleOpenClaim = vi.fn();

    render(
      <SolicitudConfirmationPanel
        status="HIRED"
        confirmationCode="739124"
        claimInitiated={false}
        professionalName="Martín Sosa"
        onOpenClaimModal={handleOpenClaim}
      />,
    );

    expect(screen.getByText('Estado del trabajo')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Código de confirmación')).toBeInTheDocument();
    expect(screen.getByText('Solo vos podés verlo')).toBeInTheDocument();
    expect(screen.getByText('739124')).toBeInTheDocument();
    expect(screen.getByText('Código único de este servicio')).toBeInTheDocument();
    expect(
      screen.getByText(/Compartilo con el profesional solo cuando el trabajo esté terminado y estés conforme/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Al entregárselo, permitís que Martín Sosa marque este trabajo como realizado\./),
    ).toBeInTheDocument();

    expect(screen.getByText('¿No estás conforme?')).toBeInTheDocument();
    const claimButton = screen.getByRole('button', { name: /iniciar reclamo/i });
    expect(claimButton).toBeInTheDocument();

    await userEvent.click(claimButton);
    expect(handleOpenClaim).toHaveBeenCalledTimes(1);
  });

  it('US3: renderiza el estado En disputa, bloquea el código y muestra la sección Tu reclamo', async () => {
    const handleViewClaim = vi.fn();

    render(
      <SolicitudConfirmationPanel
        status="HIRED"
        confirmationCode="739124"
        claimInitiated={true}
        professionalName="Martín Sosa"
        onOpenClaimModal={vi.fn()}
        onViewClaim={handleViewClaim}
      />,
    );

    expect(screen.getByText('Estado del trabajo')).toBeInTheDocument();
    expect(screen.getByText('En disputa')).toBeInTheDocument();
    expect(screen.getByText('Confirmación no disponible')).toBeInTheDocument();
    expect(screen.getByText('Código de confirmación no disponible')).toBeInTheDocument();
    expect(screen.queryByTestId('confirmation-code-display')).not.toBeInTheDocument();

    expect(screen.getByText('Tu reclamo')).toBeInTheDocument();
    const viewClaimButton = screen.getByRole('button', { name: /ver reclamo/i });
    expect(viewClaimButton).toBeInTheDocument();

    await userEvent.click(viewClaimButton);
    expect(handleViewClaim).toHaveBeenCalledTimes(1);
  });
});
