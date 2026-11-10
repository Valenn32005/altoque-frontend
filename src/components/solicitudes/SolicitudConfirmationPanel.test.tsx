import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from '../../services/paymentService';
import type { ClientPaymentDetail } from '../../types/payment';
import { SolicitudConfirmationPanel } from './SolicitudConfirmationPanel';

vi.mock('../../services/paymentService', () => ({
  paymentService: { getClientPaymentDetail: vi.fn() },
}));

const mockedPaymentDetail = vi.mocked(paymentService.getClientPaymentDetail);

function paymentDetail(overrides: Partial<ClientPaymentDetail> = {}): ClientPaymentDetail {
  return {
    id: 101,
    serviceRequestId: 12,
    serviceRequestTitle: 'Instalación de aire acondicionado',
    quotationId: 12,
    professionalId: 3,
    professionalName: 'Martín Sosa',
    grossAmount: 15000,
    commissionAmount: 1500,
    netAmount: 13500,
    status: 'PENDING_RELEASE',
    paymentMethodCode: 'APRO',
    receiptNumber: 'AT-2026-000001',
    hasOpenDispute: false,
    retainedAt: '2026-11-08T13:00:00Z',
    serviceCompletedAt: '2026-11-09T13:00:00Z',
    releaseDueAt: '2026-11-11T13:00:00Z',
    creditedAt: null,
    ...overrides,
  };
}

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

  describe('US 13: ventana de 48 hs y reclamo', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date('2026-11-10T01:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function renderPanel(props: Partial<React.ComponentProps<typeof SolicitudConfirmationPanel>> = {}) {
      const onOpenClaimModal = vi.fn();
      render(
        <MemoryRouter>
          <SolicitudConfirmationPanel
            status="COMPLETED"
            confirmationCode="739124"
            claimInitiated={false}
            professionalName="Martín Sosa"
            onOpenClaimModal={onOpenClaimModal}
            {...props}
          />
        </MemoryRouter>,
      );
      return { onOpenClaimModal };
    }

    it('COMPLETED con pago PENDING_RELEASE consulta el pago y muestra la cuenta regresiva de la ventana', async () => {
      mockedPaymentDetail.mockResolvedValueOnce(paymentDetail());
      renderPanel({ paymentId: 101 });

      expect(await screen.findByTestId('release-window-remaining')).toHaveTextContent('Quedan 36 horas');
      expect(mockedPaymentDetail).toHaveBeenCalledWith(101);
      expect(screen.getByTestId('payment-status-badge')).toHaveTextContent('Pendiente de liberación');
    });

    it('en COMPLETED "Iniciar reclamo" queda deshabilitado con "Próximamente" y no abre el diálogo ni llama a la API', async () => {
      const { onOpenClaimModal } = renderPanel();

      const button = screen.getByRole('button', { name: /iniciar reclamo/i });
      expect(button).toBeDisabled();
      expect(screen.getByTestId('claim-coming-soon')).toHaveTextContent('Próximamente');
      expect(button).toHaveAccessibleDescription(/Próximamente/);

      await userEvent.click(button);
      expect(onOpenClaimModal).not.toHaveBeenCalled();
    });

    it('en HIRED "Iniciar reclamo" sigue habilitado y sin leyenda "Próximamente"', async () => {
      const { onOpenClaimModal } = renderPanel({ status: 'HIRED' });

      expect(screen.queryByTestId('claim-coming-soon')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /iniciar reclamo/i }));
      expect(onOpenClaimModal).toHaveBeenCalledTimes(1);
    });

    it('sin paymentId (solicitud anterior a la US 13) no muestra pago ni consulta la API', () => {
      renderPanel({ paymentId: null });

      expect(screen.queryByTestId('solicitud-payment-card')).not.toBeInTheDocument();
      expect(mockedPaymentDetail).not.toHaveBeenCalled();
      expect(screen.getByText('Estado del trabajo')).toBeInTheDocument();
    });

    it('en HIRED con el pago RETAINED muestra el estado sin ventana', async () => {
      mockedPaymentDetail.mockResolvedValueOnce(
        paymentDetail({ status: 'RETAINED', serviceCompletedAt: null, releaseDueAt: null }),
      );
      renderPanel({ status: 'HIRED', paymentId: 101 });

      expect(await screen.findByTestId('payment-status-badge')).toHaveTextContent('Retenido');
      expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
    });

    it('con un reclamo abierto en el pago muestra "En reclamo"', async () => {
      mockedPaymentDetail.mockResolvedValueOnce(paymentDetail({ hasOpenDispute: true }));
      renderPanel({ paymentId: 101 });

      expect(await screen.findByTestId('dispute-banner')).toHaveTextContent('En reclamo');
    });
  });
});

