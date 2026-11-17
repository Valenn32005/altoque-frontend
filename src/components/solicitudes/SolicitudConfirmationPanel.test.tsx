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

    expect(screen.getByText('¿Necesitás ayuda con este servicio?')).toBeInTheDocument();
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

  describe('US 13: estado del pago y reclamo', () => {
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

    it('COMPLETED con pago PENDING_RELEASE consulta el pago y lo muestra como pagado, sin cuenta regresiva', async () => {
      mockedPaymentDetail.mockResolvedValueOnce(paymentDetail());
      renderPanel({ paymentId: 101 });

      expect(await screen.findByTestId('payment-status-badge')).toHaveTextContent('Pagado');
      expect(mockedPaymentDetail).toHaveBeenCalledWith(101);
      expect(screen.queryByTestId('release-window-remaining')).not.toBeInTheDocument();
    });

    it('en COMPLETED dentro del plazo "Iniciar reclamo" está habilitado y abre el reclamo', async () => {
      const { onOpenClaimModal } = renderPanel();

      expect(screen.getByText('Todavía podés iniciar un reclamo')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /iniciar reclamo/i }));
      expect(onOpenClaimModal).toHaveBeenCalledTimes(1);
    });

    it('en COMPLETED con el plazo vencido "Iniciar reclamo" queda deshabilitado', async () => {
      const { onOpenClaimModal } = renderPanel({ isDisputeExpired: true });

      const button = screen.getByRole('button', { name: /iniciar reclamo/i });
      expect(button).toBeDisabled();
      expect(screen.getByText('El plazo para reclamar terminó')).toBeInTheDocument();

      await userEvent.click(button);
      expect(onOpenClaimModal).not.toHaveBeenCalled();
    });

    it('en HIRED "Iniciar reclamo" sigue habilitado', async () => {
      const { onOpenClaimModal } = renderPanel({ status: 'HIRED' });

      await userEvent.click(screen.getByRole('button', { name: /iniciar reclamo/i }));
      expect(onOpenClaimModal).toHaveBeenCalledTimes(1);
    });

    it('sin paymentId (solicitud anterior a la US 13) no muestra pago ni consulta la API', () => {
      renderPanel({ paymentId: null });

      expect(screen.queryByTestId('solicitud-payment-card')).not.toBeInTheDocument();
      expect(mockedPaymentDetail).not.toHaveBeenCalled();
      expect(screen.getByText('Estado del trabajo')).toBeInTheDocument();
    });

    it('en HIRED con el pago RETAINED lo muestra como pagado', async () => {
      mockedPaymentDetail.mockResolvedValueOnce(
        paymentDetail({ status: 'RETAINED', serviceCompletedAt: null, releaseDueAt: null }),
      );
      renderPanel({ status: 'HIRED', paymentId: 101 });

      expect(await screen.findByTestId('payment-status-badge')).toHaveTextContent('Pagado');
      expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
    });

    it('con un reclamo abierto en el pago muestra "En reclamo"', async () => {
      mockedPaymentDetail.mockResolvedValueOnce(paymentDetail({ hasOpenDispute: true }));
      renderPanel({ paymentId: 101 });

      expect(await screen.findByTestId('dispute-banner')).toHaveTextContent('En reclamo');
    });
  });

  describe('copiar código al portapapeles', () => {
    const baseProps = {
      status: 'HIRED' as const,
      confirmationCode: '739124',
      claimInitiated: false,
      professionalName: 'Martín Sosa',
      onOpenClaimModal: vi.fn(),
    };

    function renderPanel(props = baseProps) {
      return render(
        <MemoryRouter>
          <SolicitudConfirmationPanel {...props} />
        </MemoryRouter>,
      );
    }

    it('copia el código y confirma con "Código copiado"', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      const user = userEvent.setup();
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
      renderPanel();

      await user.click(screen.getByRole('button', { name: 'Copiar código' }));

      expect(writeText).toHaveBeenCalledWith('739124');
      expect(await screen.findByRole('button', { name: 'Código copiado' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Ya lo podés pegar');
    });

    it('avisa cuando no se pudo copiar', async () => {
      const user = userEvent.setup();
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      });
      document.execCommand = vi.fn().mockReturnValue(false);
      renderPanel();

      await user.click(screen.getByRole('button', { name: 'Copiar código' }));

      expect(await screen.findByText(/No se pudo copiar/)).toBeInTheDocument();
    });

    it('no muestra el botón si hay un reclamo abierto o no hay código', () => {
      const { unmount } = renderPanel({ ...baseProps, claimInitiated: true });
      expect(screen.queryByTestId('copy-confirmation-code')).not.toBeInTheDocument();
      unmount();

      renderPanel({ ...baseProps, confirmationCode: null as unknown as string });
      expect(screen.queryByTestId('copy-confirmation-code')).not.toBeInTheDocument();
    });
  });
});
